import React, { useMemo } from 'react';
import { AbsoluteFill, Audio, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import * as THREE from 'three';
import config from '../src/timeline/demo.json';

function HexStation({ position, color, label, visible }) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    for (let i = 0; i < 6; i += 1) {
      const angle = Math.PI / 6 + i * Math.PI / 3;
      const x = Math.cos(angle) * 1.05;
      const y = Math.sin(angle) * 1.05;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: false });
  }, []);
  if (!visible) return null;
  return (
    <group position={position}>
      <mesh geometry={geometry} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, 0]}>
        <meshToonMaterial color={color} />
      </mesh>
    </group>
  );
}

function Character({ position }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.1, 0]}>
        <boxGeometry args={[0.75, 1.25, 0.55]} />
        <meshToonMaterial color="#ffb545" />
      </mesh>
      <mesh position={[0, 2.05, 0]}>
        <sphereGeometry args={[0.42, 16, 12]} />
        <meshToonMaterial color="#f8c7a4" />
      </mesh>
      <mesh position={[-0.28, 0.25, 0]} rotation={[0, 0, 0]}>
        <boxGeometry args={[0.18, 0.75, 0.18]} />
        <meshToonMaterial color="#3d3a70" />
      </mesh>
      <mesh position={[0.28, 0.25, 0]} rotation={[0, 0, 0]}>
        <boxGeometry args={[0.18, 0.75, 0.18]} />
        <meshToonMaterial color="#3d3a70" />
      </mesh>
    </group>
  );
}

function getPathPosition(time) {
  const route = config.characterPath?.length ? config.characterPath : config.stations.map((station, index) => ({
    at: config.shots[1].start + (config.shots.at(-2).end - config.shots[1].start) * index / (config.stations.length - 1),
    station: station.object
  }));
  const points = route.map(point => ({
    at: point.at,
    station: config.stations.find(item => item.object === point.station)
  })).filter(point => point.station);
  const found = points.findIndex((point, index) => index < points.length - 1 && time < points[index + 1].at);
  const segment = Math.min(points.length - 2, Math.max(0, found));
  const start = points[segment];
  const end = points[segment + 1];
  const progress = interpolate(time, [start.at, end.at], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return {
    x: interpolate(progress, [0, 1], [start.station.x, end.station.x]),
    z: interpolate(progress, [0, 1], [start.station.z, end.station.z])
  };
}

export function Journey3D() {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const shots = config.shots;
  const shot = shots.find(item => t >= item.start && t < item.end) || shots.at(-1);
  const shotProgress = interpolate(t, [shot.start, shot.end], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const pathPosition = getPathPosition(t);
  const characterX = pathPosition.x;
  const bob = Math.abs(Math.sin(t * 8)) * 0.12;
  const cameraPosition = shot.camera.start.map((value, index) =>
    interpolate(shotProgress, [0, 1], [value, shot.camera.end[index]])
  );
  if (shot.trackCharacter && t < shots.at(-1).start) {
    cameraPosition[0] = interpolate(cameraPosition[0], characterX, 0.65);
  }
  const visualEvents = config.sentences.flatMap(sentence =>
    sentence.words.flatMap(word => (word.cues || []).map(cue => ({ ...cue, at: word.start })))
  );
  const orbitCue = visualEvents.find(event => event.type === 'camera-orbit' && t >= event.at && t <= event.at + 1.5);
  if (orbitCue) {
    const elapsed = t - orbitCue.at;
    cameraPosition[0] += Math.sin(elapsed * Math.PI) * 0.42;
    cameraPosition[2] += Math.sin(elapsed * Math.PI * 0.5) * 0.24;
  }
  const finalOverview = t >= shots.at(-1).start;
  const finalScale = eventTime => spring({
    frame: frame - Math.round(eventTime * fps),
    fps,
    config: { damping: 12 }
  });
  const activeSentence = config.sentences.find(sentence => t >= sentence.start && t <= sentence.end);
  const activeCaption = activeSentence?.words.filter(word => word.start <= t).map(word => word.text).join(' ') || '';
  const objectEvents = visualEvents.filter(event => event.type === 'object-pop');

  return (
    <AbsoluteFill style={{ background: 'linear-gradient(#17142f, #102342)' }}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{
          position: finalOverview
            ? [0, interpolate(shotProgress, [0, 1], [8, 12]), interpolate(shotProgress, [0, 1], [18, 25])]
            : cameraPosition,
          fov: finalOverview ? 52 : 42
        }}
        orthographic={false}
      >
        <ambientLight intensity={1.4} />
        <directionalLight position={[4, 8, 6]} intensity={2.2} />
        {config.stations.map(station => (
          <HexStation
            key={station.object}
            position={[station.x, 0, station.z]}
            color={station.color}
            visible={true}
            label={station.label}
          />
        ))}
        <Character position={[
          finalOverview ? (config.stations[1].x + config.stations[2].x) / 2 : characterX,
          bob,
          finalOverview ? (config.stations[1].z + config.stations[2].z) / 2 + 0.65 : pathPosition.z + 0.65
        ]} />
        {objectEvents.map(event => {
          const station = config.stations.find(item => item.object === event.target);
          if (!station || t < event.at) return null;
          const scale = finalScale(event.at);
          if (station.object.includes('sphere') || station.object.includes('orb')) {
            return (
              <mesh key={event.target} position={[station.x, 1.65, station.z - 0.75]} scale={scale}>
                <icosahedronGeometry args={[0.55, 1]} />
                <meshToonMaterial color={station.color} />
              </mesh>
            );
          }
          return (
            <mesh key={event.target} position={[station.x, 1.45, station.z - 0.75]} scale={scale}>
              <boxGeometry args={station.object.includes('card') ? [1.1, 0.75, 0.18] : [0.7, 0.7, 0.7]} />
              <meshToonMaterial color={station.color} />
            </mesh>
          );
        })}
      </ThreeCanvas>
      <div style={{
        position: 'absolute',
        top: 120,
        left: 0,
        right: 0,
        color: '#ffd166',
        textAlign: 'center',
        fontFamily: 'sans-serif',
        fontSize: finalOverview ? 116 : 72,
        fontWeight: 900,
        WebkitTextStroke: '5px #161126',
        display: finalOverview ? 'block' : 'none'
      }}>
        PARABÉNS!
      </div>
      {finalOverview && (
        <div style={{
          position: 'absolute',
          top: 250,
          left: 0,
          right: 0,
          color: '#ffffff',
          textAlign: 'center',
          fontFamily: 'sans-serif',
          fontSize: 44,
          fontWeight: 900,
          WebkitTextStroke: '3px #161126'
        }}>JORNADA CONCLUÍDA</div>
      )}
      <div style={{
        position: 'absolute',
        bottom: 320,
        left: 36,
        right: 36,
        color: '#ffffff',
        textAlign: 'center',
        fontFamily: 'sans-serif',
        fontSize: 44,
        fontWeight: 900,
        WebkitTextStroke: '3px #161126'
      }}>
        {finalOverview ? config.stations.map(item => item.label).join('  •  ') : activeCaption}
      </div>
      <Audio src={staticFile('audio/demo-mix.wav')} volume={1} />
    </AbsoluteFill>
  );
}

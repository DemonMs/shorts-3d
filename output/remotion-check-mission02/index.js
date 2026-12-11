var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};

// src/timeline/demo.json
var demo_default;
var init_demo = __esm({
  "src/timeline/demo.json"() {
    demo_default = {
      title: "Crie Reels em 3D",
      width: 1080,
      height: 1920,
      fps: 30,
      duration: 36,
      visualPreset: "low-poly-game",
      captions: true,
      finalMessage: "JORNADA CONCLU\xCDDA",
      stations: [
        { x: -4.2, z: 0.5, color: "#ffb545", label: "1  IDEA", object: "idea-cube" },
        { x: -1.4, z: -0.8, color: "#4fd1c5", label: "2  SCRIPT", object: "script-sphere" },
        { x: 1.4, z: 0.2, color: "#9b72f5", label: "3  3D", object: "journey-orb" },
        { x: 4.2, z: -0.7, color: "#ff6b9d", label: "4  EXPORT", object: "export-card" }
      ],
      characterPath: [
        { at: 0, station: "idea-cube" },
        { at: 8, station: "idea-cube" },
        { at: 11.2, station: "script-sphere" },
        { at: 12.2, station: "journey-orb" },
        { at: 25.8, station: "export-card" }
      ],
      voice: {
        provider: "espeak",
        language: "pt-br",
        approved: false,
        temporary: true
      },
      sentences: [
        {
          id: "idea",
          text: "Comece com uma ideia.",
          speaker: "Narrador",
          start: 0.4,
          end: 4.5,
          audioFile: null,
          words: [
            { text: "Comece", start: 0.4, end: 1.1 },
            { text: "com", start: 1.1, end: 1.5 },
            { text: "uma", start: 1.5, end: 1.9 },
            { text: "ideia", start: 1.9, end: 2.8, cues: [{ type: "object-pop", target: "idea-cube" }] }
          ],
          scene: "idea"
        },
        {
          id: "journey",
          text: "Transforme o roteiro em movimento.",
          speaker: "Narrador",
          start: 9,
          end: 14.8,
          audioFile: null,
          words: [
            { text: "Transforme", start: 9, end: 10.1 },
            { text: "o", start: 10.1, end: 10.3 },
            { text: "roteiro", start: 10.3, end: 11.4, cues: [{ type: "object-pop", target: "script-sphere" }] },
            { text: "em", start: 11.4, end: 11.8 },
            { text: "movimento", start: 11.8, end: 13, cues: [{ type: "object-pop", target: "journey-orb" }, { type: "camera-orbit", target: "character" }] }
          ],
          scene: "journey"
        },
        {
          id: "result",
          text: "Exporte uma jornada visual conclu\xEDda.",
          speaker: "Narrador",
          start: 19,
          end: 24.7,
          audioFile: null,
          words: [
            { text: "Exporte", start: 19, end: 20 },
            { text: "uma", start: 20, end: 20.4 },
            { text: "jornada", start: 20.4, end: 21.3 },
            { text: "visual", start: 21.3, end: 22.2 },
            { text: "conclu\xEDda", start: 22.2, end: 23.5, cues: [{ type: "object-pop", target: "export-card" }] }
          ],
          scene: "result"
        }
      ],
      shots: [
        {
          id: "idea",
          start: 0,
          end: 8,
          caption: "CRIE UM REEL EM 3D",
          camera: { start: [-4.2, 5.5, 12], end: [-2.6, 5.2, 12.5] },
          cameraTarget: [-3.4, 1.1, 0],
          trackCharacter: true,
          characterPose: "idle",
          visibleObjects: ["idea-cube"],
          events: [],
          effects: [{ at: 1.9, type: "sparkle" }],
          audioCues: [{ sentence: "idea", word: "ideia", sound: "pop" }]
        },
        {
          id: "journey",
          start: 8,
          end: 18,
          caption: "TRANSFORME O ROTEIRO",
          camera: { start: [-1.6, 5.2, 16], end: [1.7, 6, 18] },
          cameraTarget: [0, 1.2, 0],
          trackCharacter: true,
          characterPose: "walk",
          visibleObjects: ["idea-cube", "script-sphere"],
          events: [],
          effects: [{ at: 13, type: "sparkle" }],
          audioCues: [{ at: 9, sound: "footstep" }, { at: 10, sound: "footstep" }, { sentence: "journey", word: "roteiro", sound: "pop" }, { sentence: "journey", word: "movimento", sound: "pop" }]
        },
        {
          id: "result",
          start: 18,
          end: 26,
          caption: "EXPORTE O RESULTADO",
          camera: { start: [1.7, 6, 18], end: [0, 8, 20] },
          cameraTarget: [0, 1.4, 0],
          trackCharacter: true,
          characterPose: "walk",
          visibleObjects: ["idea-cube", "script-sphere", "export-card"],
          events: [],
          effects: [{ at: 23, type: "sparkle" }],
          audioCues: [{ at: 19, sound: "footstep" }, { at: 21, sound: "footstep" }, { sentence: "result", word: "conclu\xEDda", sound: "pop" }]
        },
        {
          id: "overview",
          start: 26,
          end: 36,
          caption: "PARAB\xC9NS!",
          camera: { start: [0, 8, 18], end: [0, 12, 25] },
          cameraTarget: [0, 0.6, 0],
          characterPose: "celebrate",
          visibleObjects: ["idea-cube", "script-sphere", "export-card"],
          events: [{ at: 29, type: "victory-burst", target: "journey" }, { at: 30, type: "final-title", target: "PARAB\xC9NS!" }],
          effects: [{ at: 29, type: "confetti" }],
          audioCues: [{ at: 29, sound: "victory" }]
        }
      ]
    };
  }
});

// remotion/Journey3D.jsx
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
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
  return /* @__PURE__ */ React.createElement("group", { position }, /* @__PURE__ */ React.createElement("mesh", { geometry, rotation: [-Math.PI / 2, 0, 0], position: [0, 0.1, 0] }, /* @__PURE__ */ React.createElement("meshToonMaterial", { color })));
}
function Character({ position }) {
  return /* @__PURE__ */ React.createElement("group", { position }, /* @__PURE__ */ React.createElement("mesh", { position: [0, 1.1, 0] }, /* @__PURE__ */ React.createElement("boxGeometry", { args: [0.75, 1.25, 0.55] }), /* @__PURE__ */ React.createElement("meshToonMaterial", { color: "#ffb545" })), /* @__PURE__ */ React.createElement("mesh", { position: [0, 2.05, 0] }, /* @__PURE__ */ React.createElement("sphereGeometry", { args: [0.42, 16, 12] }), /* @__PURE__ */ React.createElement("meshToonMaterial", { color: "#f8c7a4" })), /* @__PURE__ */ React.createElement("mesh", { position: [-0.28, 0.25, 0], rotation: [0, 0, 0] }, /* @__PURE__ */ React.createElement("boxGeometry", { args: [0.18, 0.75, 0.18] }), /* @__PURE__ */ React.createElement("meshToonMaterial", { color: "#3d3a70" })), /* @__PURE__ */ React.createElement("mesh", { position: [0.28, 0.25, 0], rotation: [0, 0, 0] }, /* @__PURE__ */ React.createElement("boxGeometry", { args: [0.18, 0.75, 0.18] }), /* @__PURE__ */ React.createElement("meshToonMaterial", { color: "#3d3a70" })));
}
function getPathPosition(time) {
  const route = demo_default.characterPath?.length ? demo_default.characterPath : demo_default.stations.map((station, index) => ({
    at: demo_default.shots[1].start + (demo_default.shots.at(-2).end - demo_default.shots[1].start) * index / (demo_default.stations.length - 1),
    station: station.object
  }));
  const points = route.map((point) => ({
    at: point.at,
    station: demo_default.stations.find((item) => item.object === point.station)
  })).filter((point) => point.station);
  const found = points.findIndex((point, index) => index < points.length - 1 && time < points[index + 1].at);
  const segment = Math.min(points.length - 2, Math.max(0, found));
  const start = points[segment];
  const end = points[segment + 1];
  const progress = interpolate(time, [start.at, end.at], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return {
    x: interpolate(progress, [0, 1], [start.station.x, end.station.x]),
    z: interpolate(progress, [0, 1], [start.station.z, end.station.z])
  };
}
function Journey3D() {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const shots = demo_default.shots;
  const shot = shots.find((item) => t >= item.start && t < item.end) || shots.at(-1);
  const shotProgress = interpolate(t, [shot.start, shot.end], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const pathPosition = getPathPosition(t);
  const characterX = pathPosition.x;
  const bob = Math.abs(Math.sin(t * 8)) * 0.12;
  const cameraPosition = shot.camera.start.map(
    (value, index) => interpolate(shotProgress, [0, 1], [value, shot.camera.end[index]])
  );
  if (shot.trackCharacter && t < shots.at(-1).start) {
    cameraPosition[0] = interpolate(cameraPosition[0], characterX, 0.65);
  }
  const visualEvents = demo_default.sentences.flatMap(
    (sentence) => sentence.words.flatMap((word) => (word.cues || []).map((cue) => ({ ...cue, at: word.start })))
  );
  const orbitCue = visualEvents.find((event) => event.type === "camera-orbit" && t >= event.at && t <= event.at + 1.5);
  if (orbitCue) {
    const elapsed = t - orbitCue.at;
    cameraPosition[0] += Math.sin(elapsed * Math.PI) * 0.42;
    cameraPosition[2] += Math.sin(elapsed * Math.PI * 0.5) * 0.24;
  }
  const finalOverview = t >= shots.at(-1).start;
  const finalScale = (eventTime) => spring({
    frame: frame - Math.round(eventTime * fps),
    fps,
    config: { damping: 12 }
  });
  const activeSentence = demo_default.sentences.find((sentence) => t >= sentence.start && t <= sentence.end);
  const activeCaption = activeSentence?.words.filter((word) => word.start <= t).map((word) => word.text).join(" ") || "";
  const objectEvents = visualEvents.filter((event) => event.type === "object-pop");
  return /* @__PURE__ */ React.createElement(AbsoluteFill, { style: { background: "linear-gradient(#17142f, #102342)" } }, /* @__PURE__ */ React.createElement(
    ThreeCanvas,
    {
      width,
      height,
      camera: {
        position: finalOverview ? [0, interpolate(shotProgress, [0, 1], [8, 12]), interpolate(shotProgress, [0, 1], [18, 25])] : cameraPosition,
        fov: finalOverview ? 52 : 42
      },
      orthographic: false
    },
    /* @__PURE__ */ React.createElement("ambientLight", { intensity: 1.4 }),
    /* @__PURE__ */ React.createElement("directionalLight", { position: [4, 8, 6], intensity: 2.2 }),
    demo_default.stations.map((station) => /* @__PURE__ */ React.createElement(
      HexStation,
      {
        key: station.object,
        position: [station.x, 0, station.z],
        color: station.color,
        visible: true,
        label: station.label
      }
    )),
    /* @__PURE__ */ React.createElement(Character, { position: [
      finalOverview ? (demo_default.stations[1].x + demo_default.stations[2].x) / 2 : characterX,
      bob,
      finalOverview ? (demo_default.stations[1].z + demo_default.stations[2].z) / 2 + 0.65 : pathPosition.z + 0.65
    ] }),
    objectEvents.map((event) => {
      const station = demo_default.stations.find((item) => item.object === event.target);
      if (!station || t < event.at) return null;
      const scale = finalScale(event.at);
      if (station.object.includes("sphere") || station.object.includes("orb")) {
        return /* @__PURE__ */ React.createElement("mesh", { key: event.target, position: [station.x, 1.65, station.z - 0.75], scale }, /* @__PURE__ */ React.createElement("icosahedronGeometry", { args: [0.55, 1] }), /* @__PURE__ */ React.createElement("meshToonMaterial", { color: station.color }));
      }
      return /* @__PURE__ */ React.createElement("mesh", { key: event.target, position: [station.x, 1.45, station.z - 0.75], scale }, /* @__PURE__ */ React.createElement("boxGeometry", { args: station.object.includes("card") ? [1.1, 0.75, 0.18] : [0.7, 0.7, 0.7] }), /* @__PURE__ */ React.createElement("meshToonMaterial", { color: station.color }));
    })
  ), /* @__PURE__ */ React.createElement("div", { style: {
    position: "absolute",
    top: 120,
    left: 0,
    right: 0,
    color: "#ffd166",
    textAlign: "center",
    fontFamily: "sans-serif",
    fontSize: finalOverview ? 116 : 72,
    fontWeight: 900,
    WebkitTextStroke: "5px #161126",
    display: finalOverview ? "block" : "none"
  } }, "PARAB\xC9NS!"), finalOverview && /* @__PURE__ */ React.createElement("div", { style: {
    position: "absolute",
    top: 250,
    left: 0,
    right: 0,
    color: "#ffffff",
    textAlign: "center",
    fontFamily: "sans-serif",
    fontSize: 44,
    fontWeight: 900,
    WebkitTextStroke: "3px #161126"
  } }, "JORNADA CONCLU\xCDDA"), /* @__PURE__ */ React.createElement("div", { style: {
    position: "absolute",
    bottom: 320,
    left: 36,
    right: 36,
    color: "#ffffff",
    textAlign: "center",
    fontFamily: "sans-serif",
    fontSize: 44,
    fontWeight: 900,
    WebkitTextStroke: "3px #161126"
  } }, finalOverview ? demo_default.stations.map((item) => item.label).join("  \u2022  ") : activeCaption), /* @__PURE__ */ React.createElement(Audio, { src: staticFile("audio/demo-mix.wav"), volume: 1 }));
}
var init_Journey3D = __esm({
  "remotion/Journey3D.jsx"() {
    init_demo();
  }
});

// remotion/index.jsx
import React2 from "react";
import { registerRoot, Composition } from "remotion";
var require_index = __commonJS({
  "remotion/index.jsx"() {
    init_Journey3D();
    init_demo();
    function Root() {
      return /* @__PURE__ */ React2.createElement(
        Composition,
        {
          id: "Journey3D",
          component: Journey3D,
          durationInFrames: demo_default.duration * demo_default.fps,
          fps: demo_default.fps,
          width: demo_default.width,
          height: demo_default.height
        }
      );
    }
    registerRoot(Root);
  }
});
export default require_index();

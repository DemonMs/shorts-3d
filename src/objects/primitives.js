const THREE = require('three');

function materials(color, outline = '#171327') {
  return {
    body: new THREE.MeshToonMaterial({ color }),
    outline: new THREE.MeshBasicMaterial({ color: outline, side: THREE.BackSide })
  };
}

function outlined(mesh, scale = 1.035) {
  const edge = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({
    color: '#171327',
    side: THREE.BackSide
  }));
  edge.position.copy(mesh.position);
  edge.rotation.copy(mesh.rotation);
  edge.scale.copy(mesh.scale).multiplyScalar(scale);
  mesh.add(edge);
  return mesh;
}

function cube(color = '#ffb545', dimensions = [1, 1, 1]) {
  return outlined(new THREE.Mesh(new THREE.BoxGeometry(...dimensions), materials(color).body));
}

function sphere(color = '#9b72f5', radius = 0.5, segments = 10) {
  return outlined(new THREE.Mesh(
    new THREE.SphereGeometry(radius, segments, Math.max(6, segments - 2)),
    materials(color).body
  ));
}

function transparentSphere(color = '#4fd1c5', radius = 0.5, opacity = 0.35) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 12, 8),
    new THREE.MeshPhysicalMaterial({
      color,
      transparent: true,
      opacity,
      roughness: 0.18,
      metalness: 0.08,
      depthWrite: false
    })
  );
  return mesh;
}

function cylinder(color = '#4fd1c5', radius = 0.5, height = 1, segments = 8) {
  return outlined(new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, height, segments),
    materials(color).body
  ));
}

function cone(color = '#ff6b9d', radius = 0.5, height = 1, segments = 8) {
  return outlined(new THREE.Mesh(
    new THREE.ConeGeometry(radius, height, segments),
    materials(color).body
  ));
}

function tube(points, color = '#ffd166', radius = 0.06, segments = 32) {
  const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
  return new THREE.Mesh(
    new THREE.TubeGeometry(curve, segments, radius, 6, false),
    new THREE.MeshToonMaterial({ color })
  );
}

function hexagon(color = '#7867c7', radius = 1, depth = 0.22) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 6; i += 1) {
    const angle = Math.PI / 6 + i * Math.PI / 3;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const mesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }),
    new THREE.MeshToonMaterial({ color, flatShading: true })
  );
  mesh.rotation.x = -Math.PI / 2;
  return outlined(mesh);
}

function extrudedShape(points, color = '#4fd1c5', depth = 0.2) {
  const shape = new THREE.Shape();
  points.forEach(([x, y], index) => {
    if (index === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();
  return outlined(new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }),
    new THREE.MeshToonMaterial({ color, flatShading: true })
  ));
}

function customMesh(vertices, indices, color = '#ffb545') {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return outlined(new THREE.Mesh(geometry, new THREE.MeshToonMaterial({ color, flatShading: true })));
}

module.exports = { cube, sphere, transparentSphere, cylinder, cone, tube, hexagon, extrudedShape, customMesh };

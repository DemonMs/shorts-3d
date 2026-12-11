const THREE = require('three');
const { cube, sphere } = require('../objects/primitives');
const { walkPose } = require('../animation');

function createLowPolyCharacter() {
  const root = new THREE.Group();
  const torso = cube('#ffb545', [0.72, 1.15, 0.48]);
  torso.position.y = 1.35;
  root.add(torso);

  const head = sphere('#f8c7a4', 0.38, 8);
  head.position.y = 2.2;
  root.add(head);

  const leftArm = cube('#f8c7a4', [0.18, 0.75, 0.18]);
  const rightArm = cube('#f8c7a4', [0.18, 0.75, 0.18]);
  leftArm.position.set(-0.49, 1.45, 0);
  rightArm.position.set(0.49, 1.45, 0);
  root.add(leftArm, rightArm);

  const leftLeg = cube('#3d3a70', [0.2, 0.72, 0.2]);
  const rightLeg = cube('#3d3a70', [0.2, 0.72, 0.2]);
  leftLeg.position.set(-0.23, 0.36, 0);
  rightLeg.position.set(0.23, 0.36, 0);
  root.add(leftLeg, rightLeg);

  return {
    root,
    updateAt(time, pose = 'walk') {
      const animation = pose === 'walk' ? walkPose(time) : { bob: Math.sin(time * 2) * 0.025, leftLeg: 0, rightLeg: 0, leftArm: 0, rightArm: 0 };
      root.position.y = animation.bob;
      leftLeg.rotation.x = animation.leftLeg;
      rightLeg.rotation.x = animation.rightLeg;
      leftArm.rotation.x = animation.leftArm;
      rightArm.rotation.x = animation.rightArm;
      if (pose === 'celebrate') {
        leftArm.rotation.z = Math.sin(time * 6) * 0.15 - 1.25;
        rightArm.rotation.z = -Math.sin(time * 6) * 0.15 + 1.25;
      }
    }
  };
}

module.exports = { createLowPolyCharacter };

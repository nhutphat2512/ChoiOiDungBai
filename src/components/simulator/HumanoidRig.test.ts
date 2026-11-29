import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HIP_BASE_Y,
  HumanoidAction,
  computeGaitLegPose,
  computeLowestFootY,
  solveStandingPelvisY,
} from './HumanoidRig.ts';

test('standing poses plant lowest foot strictly at ground plane (y = 0)', () => {
  const standingActions: HumanoidAction[] = [
    'idle',
    'walk',
    'run',
    'sprint',
    'wave',
    'celebrate',
    'photo',
    'perform',
  ];

  for (const action of standingActions) {
    for (let t = 0; t <= Math.PI * 2; t += 0.35) {
      const pose = computeGaitLegPose(action, t);
      const pelvisY = solveStandingPelvisY(pose);
      const footY = computeLowestFootY(pelvisY, pose);
      assert.ok(
        Math.abs(footY) < 1e-6,
        `Expected footY ~= 0 for action=${action} at t=${t.toFixed(2)}, got ${footY}`
      );
      assert.ok(pelvisY > 0.5 && pelvisY <= HIP_BASE_Y + 1e-6);
    }
  }
});

test('idle pose maintains upright pelvis at HIP_BASE_Y with zero leg swing', () => {
  const pose = computeGaitLegPose('idle', 1.25);
  assert.equal(pose.leftThighX, 0);
  assert.equal(pose.leftCalfX, 0);
  assert.equal(pose.rightThighX, 0);
  assert.equal(pose.rightCalfX, 0);
  assert.ok(Math.abs(solveStandingPelvisY(pose) - HIP_BASE_Y) < 1e-9);
});

test('walk and sprint poses produce alternating symmetric thigh strides and non-negative knee flex', () => {
  const walkPose = computeGaitLegPose('walk', Math.PI / 2);
  const sprintPose = computeGaitLegPose('sprint', Math.PI / 2);

  assert.ok(walkPose.leftThighX > 0);
  assert.equal(walkPose.leftThighX, -walkPose.rightThighX);
  assert.ok(sprintPose.leftThighX > walkPose.leftThighX);
  assert.ok(walkPose.leftCalfX >= 0 && walkPose.rightCalfX >= 0);
  assert.ok(sprintPose.leftCalfX >= 0 && sprintPose.rightCalfX >= 0);
});

test('sit pose places thighs horizontal (-90 deg) and calves vertical (+90 deg)', () => {
  const pose = computeGaitLegPose('sit', 0);
  assert.ok(Math.abs(pose.leftThighX + Math.PI / 2) < 1e-9);
  assert.ok(Math.abs(pose.leftCalfX - Math.PI / 2) < 1e-9);
  assert.ok(Math.abs(pose.rightThighX + Math.PI / 2) < 1e-9);
  assert.ok(Math.abs(pose.rightCalfX - Math.PI / 2) < 1e-9);
});

import {createHandPlaqueBacking} from './HumanoidRig.ts';
test('composite hand uses a solid plaque with a grip below its original image area',()=>{
 const backing=createHandPlaqueBacking();backing.geometry.computeBoundingBox();const box=backing.geometry.boundingBox!;
 assert.ok(box.max.z-box.min.z>=.008,'real thickness');
 assert.ok(box.min.y<-.13,'handle extends below image panel');
 assert.ok(box.max.x-box.min.x<.26,'compact width');
 assert.ok(box.max.y>=.275,'support covers original images');
 backing.geometry.dispose();(backing.material as import('three').Material).dispose();
});

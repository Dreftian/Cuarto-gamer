import * as THREE from 'three';

/**
 * Proportional dimensions (meters) for a ~1.74m tall stylized-realistic adult avatar.
 */
export const AVATAR_METRICS = {
  totalHeight: 1.74,
  pelvisRadius: 0.072,
  hipOffsetX: 0.095,
  shoulderOffsetX: 0.182,
  upperArmLength: 0.295,
  forearmLength: 0.275,
  handLength: 0.088,
  thighLength: 0.39,
  calfLength: 0.415,
  ankleHeight: 0.076,
  headRadius: 0.092,
} as const;

const UP_VEC = new THREE.Vector3(0, 1, 0);
const FALLBACK_POLE = new THREE.Vector3(0, -1, 0);

/**
 * Analytic two-bone IK solver returning the elbow/knee joint position in the same
 * coordinate space as `shoulder` and `wrist`.
 */
export function solveTwoBoneIK(
  root: THREE.Vector3,
  target: THREE.Vector3,
  length1: number,
  length2: number,
  poleTarget: THREE.Vector3,
  outJoint = new THREE.Vector3(),
): THREE.Vector3 {
  const dir = target.clone().sub(root);
  const rawDist = dir.length();
  const minDist = Math.abs(length1 - length2) + 0.012;
  const maxDist = length1 + length2 - 0.004;
  const dist = THREE.MathUtils.clamp(rawDist, minDist, maxDist);

  if (rawDist < 1e-5) {
    dir.set(0, -1, 0);
  } else {
    dir.divideScalar(rawDist);
  }

  const cosAngle = THREE.MathUtils.clamp(
    (length1 * length1 + dist * dist - length2 * length2) / (2 * length1 * dist),
    -1,
    1,
  );
  const sinAngle = Math.sqrt(Math.max(0, 1 - cosAngle * cosAngle));

  const bendDir = poleTarget.clone().sub(root);
  bendDir.addScaledVector(dir, -bendDir.dot(dir));
  if (bendDir.lengthSq() < 1e-6) {
    bendDir.copy(FALLBACK_POLE);
    bendDir.addScaledVector(dir, -bendDir.dot(dir));
    if (bendDir.lengthSq() < 1e-6) {
      bendDir.set(1, 0, 0);
    }
  }
  bendDir.normalize();

  outJoint
    .copy(root)
    .addScaledVector(dir, length1 * cosAngle)
    .addScaledVector(bendDir, length1 * sinAngle);

  return outJoint;
}

const _yAxis = new THREE.Vector3();
const _xAxis = new THREE.Vector3();
const _zAxis = new THREE.Vector3();
const _basisMat = new THREE.Matrix4();

/**
 * Computes a quaternion orienting a limb whose local `-Y` axis points from `start`
 * to `end`, and whose local `+Z` axis faces `forwardHint`.
 */
export function computeLimbQuaternion(
  start: THREE.Vector3,
  end: THREE.Vector3,
  forwardHint: THREE.Vector3,
  outQuat = new THREE.Quaternion(),
): THREE.Quaternion {
  _yAxis.subVectors(start, end);
  if (_yAxis.lengthSq() < 1e-7) {
    _yAxis.copy(UP_VEC);
  } else {
    _yAxis.normalize();
  }

  _xAxis.crossVectors(_yAxis, forwardHint);
  if (_xAxis.lengthSq() < 1e-6) {
    _xAxis.set(1, 0, 0);
  } else {
    _xAxis.normalize();
  }

  _zAxis.crossVectors(_xAxis, _yAxis).normalize();
  _basisMat.makeBasis(_xAxis, _yAxis, _zAxis);
  return outQuat.setFromRotationMatrix(_basisMat);
}

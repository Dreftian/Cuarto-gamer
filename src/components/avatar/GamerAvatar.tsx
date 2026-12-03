import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useRoomStore } from '../../state/roomStore';
import {
  AVATAR_ANCHORS,
  ROOM_ZONES,
  type AvatarCameraView,
  type AvatarPose,
} from '../../types/room';
import {
  ArmSegment,
  AvatarHand,
  AvatarHead,
  AvatarHoodieTorso,
  AvatarSneaker,
  LegSegment,
} from './AvatarBodyParts';
import { AVATAR_METRICS, computeLimbQuaternion, solveTwoBoneIK } from './avatarMath';

export interface GamerAvatarProps {
  /** Optional override for avatar pose (defaults to roomStore.avatarPose). */
  pose?: AvatarPose;
  /** Optional override for camera view (defaults to roomStore.avatarCameraView). */
  cameraView?: AvatarCameraView;
}

/**
 * Helper component rendering a two-segment IK arm (upper arm, forearm, and hand)
 * given root, target, pole, and forward hints in the parent group's local space.
 */
function ArticulatedArm({
  side,
  shoulder,
  wristTarget,
  elbowPole,
  upperForward,
  forearmForward,
  handPitch = 0,
  handRoll = 0,
}: {
  side: 'left' | 'right';
  shoulder: THREE.Vector3;
  wristTarget: THREE.Vector3;
  elbowPole: THREE.Vector3;
  upperForward: THREE.Vector3;
  forearmForward: THREE.Vector3;
  handPitch?: number;
  handRoll?: number;
}) {
  const { elbow, upperQuat, forearmQuat } = useMemo(() => {
    const e = solveTwoBoneIK(
      shoulder,
      wristTarget,
      AVATAR_METRICS.upperArmLength,
      AVATAR_METRICS.forearmLength,
      elbowPole,
    );
    const uq = computeLimbQuaternion(shoulder, e, upperForward);
    const fq = computeLimbQuaternion(e, wristTarget, forearmForward);
    return { elbow: e, upperQuat: uq, forearmQuat: fq };
  }, [shoulder, wristTarget, elbowPole, upperForward, forearmForward]);

  return (
    <group>
      <group position={shoulder} quaternion={upperQuat}>
        <ArmSegment
          length={AVATAR_METRICS.upperArmLength}
          topRadius={0.052}
          bottomRadius={0.043}
        />
      </group>
      <group position={elbow} quaternion={forearmQuat}>
        <ArmSegment
          length={AVATAR_METRICS.forearmLength}
          topRadius={0.041}
          bottomRadius={0.032}
          isForearm
        />
        <group position={[0, -AVATAR_METRICS.forearmLength, 0]} rotation={[handPitch, 0, handRoll]}>
          <AvatarHand side={side} />
        </group>
      </group>
    </group>
  );
}

/**
 * Helper component rendering a thigh + calf + sneaker leg between hip, knee, and ankle.
 */
function ArticulatedLeg({
  hip,
  knee,
  ankle,
  thighForward,
  calfForward,
  footEuler,
}: {
  hip: THREE.Vector3;
  knee: THREE.Vector3;
  ankle: THREE.Vector3;
  thighForward: THREE.Vector3;
  calfForward: THREE.Vector3;
  footEuler: readonly [number, number, number];
}) {
  const { thighQuat, calfQuat, thighLen, calfLen } = useMemo(() => {
    return {
      thighQuat: computeLimbQuaternion(hip, knee, thighForward),
      calfQuat: computeLimbQuaternion(knee, ankle, calfForward),
      thighLen: hip.distanceTo(knee),
      calfLen: knee.distanceTo(ankle),
    };
  }, [hip, knee, ankle, thighForward, calfForward]);

  return (
    <group>
      <group position={hip} quaternion={thighQuat}>
        <LegSegment length={thighLen} topRadius={0.068} bottomRadius={0.054} />
      </group>
      <group position={knee} quaternion={calfQuat}>
        <LegSegment length={calfLen} topRadius={0.052} bottomRadius={0.039} isCalf />
      </group>
      <group position={ankle} rotation={footEuler}>
        <AvatarSneaker />
      </group>
    </group>
  );
}

/**
 * Seated pose aligned to AVATAR_ANCHORS.chair facing -X toward the gaming monitors.
 * Tracks chairSwivel damping so the avatar swivels cleanly with the chair.
 */
function SeatedAvatar({ showHead }: { showHead: boolean }) {
  const chairSwivel = useRoomStore((s) => s.chairSwivel);
  const swivelGroupRef = useRef<THREE.Group>(null);
  const torsoBreathRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);

  const currentAngle = useRef<number>(AVATAR_ANCHORS.chair.baseRotationY);

  const seatPelvisY = AVATAR_ANCHORS.chair.seatTopY + AVATAR_METRICS.pelvisRadius;

  // Precomputed seated limb coordinates in chair-local space derived from AVATAR_ANCHORS & ROOM_ZONES
  const poseCoords = useMemo(() => {
    const hipY = seatPelvisY - 0.007;
    const leftHip = new THREE.Vector3(AVATAR_METRICS.hipOffsetX, hipY, 0.02);
    const rightHip = new THREE.Vector3(-AVATAR_METRICS.hipOffsetX, hipY, 0.02);
    const leftKnee = new THREE.Vector3(0.118, seatPelvisY - 0.032, 0.4);
    const rightKnee = new THREE.Vector3(-0.118, seatPelvisY - 0.032, 0.4);
    const leftAnkle = new THREE.Vector3(0.125, AVATAR_METRICS.ankleHeight, 0.435);
    const rightAnkle = new THREE.Vector3(-0.125, AVATAR_METRICS.ankleHeight, 0.435);

    const thighFwd = new THREE.Vector3(0, 1, 0);
    const calfFwd = new THREE.Vector3(0, 0.08, 1).normalize();

    const leftShoulder = new THREE.Vector3(AVATAR_METRICS.shoulderOffsetX, seatPelvisY + 0.4, 0.015);
    const rightShoulder = new THREE.Vector3(-AVATAR_METRICS.shoulderOffsetX, seatPelvisY + 0.4, 0.015);

    // Transform desk keyboard/mouse world anchors into chair-local space, clamped to natural arm reach
    const chairOrigin = new THREE.Vector3(...AVATAR_ANCHORS.chair.origin);
    const invChairQuat = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 1, 0),
      -AVATAR_ANCHORS.chair.baseRotationY,
    );
    const deskTopY = ROOM_ZONES.deskFeaturePanel.min[1]; // 0.76
    const deskFrontEdgeX = ROOM_ZONES.desk.max[0]; // -1.36
    const deskFocusZ = AVATAR_ANCHORS.chair.eyeTarget[2]; // 1.72

    const toChairLocalClamped = (worldPt: THREE.Vector3, shoulder: THREE.Vector3) => {
      const local = worldPt.clone().sub(chairOrigin).applyQuaternion(invChairQuat);
      const offset = local.clone().sub(shoulder);
      const maxReach = AVATAR_METRICS.upperArmLength + AVATAR_METRICS.forearmLength - 0.028;
      if (offset.length() > maxReach) {
        offset.setLength(maxReach);
      }
      return shoulder.clone().add(offset);
    };

    const leftWrist = toChairLocalClamped(
      new THREE.Vector3(deskFrontEdgeX - 0.14, deskTopY + 0.046, deskFocusZ + 0.12),
      leftShoulder,
    );
    const rightWrist = toChairLocalClamped(
      new THREE.Vector3(deskFrontEdgeX - 0.13, deskTopY + 0.044, deskFocusZ - 0.28),
      rightShoulder,
    );

    const leftElbowPole = new THREE.Vector3(0.24, seatPelvisY + 0.14, 0.19);
    const rightElbowPole = new THREE.Vector3(-0.22, seatPelvisY + 0.14, 0.2);

    const armFwd = new THREE.Vector3(0, 1, 0.25).normalize();

    return {
      leftHip,
      rightHip,
      leftKnee,
      rightKnee,
      leftAnkle,
      rightAnkle,
      thighFwd,
      calfFwd,
      leftShoulder,
      rightShoulder,
      leftWrist,
      rightWrist,
      leftElbowPole,
      rightElbowPole,
      armFwd,
    };
  }, [seatPelvisY]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();

    // Match GamingChair.tsx swivel damping
    const targetRotY = chairSwivel
      ? AVATAR_ANCHORS.chair.baseRotationY + AVATAR_ANCHORS.chair.swivelDeltaY
      : AVATAR_ANCHORS.chair.baseRotationY;
    currentAngle.current = THREE.MathUtils.damp(currentAngle.current, targetRotY, 6.5, delta);
    if (swivelGroupRef.current) {
      swivelGroupRef.current.rotation.y = currentAngle.current;
    }

    // Subtle chest breathing
    if (torsoBreathRef.current) {
      const breath = Math.sin(t * 1.65);
      torsoBreathRef.current.scale.set(1 + breath * 0.008, 1, 1 + breath * 0.015);
      torsoBreathRef.current.rotation.x = -0.055 + breath * 0.008;
    }

    // Gentle head glance between main ultrawide monitor, vertical Discord screen & mini display
    if (headRef.current && showHead) {
      const glanceYaw = Math.sin(t * 0.55) * 0.14 + Math.sin(t * 0.23) * 0.08;
      const glancePitch = 0.04 + Math.sin(t * 0.42 + 0.8) * 0.05;
      headRef.current.rotation.y = glanceYaw;
      headRef.current.rotation.x = glancePitch;
    }
  });

  return (
    <group name="gamer-avatar-seated" position={AVATAR_ANCHORS.chair.origin}>
      <group ref={swivelGroupRef} rotation={[0, AVATAR_ANCHORS.chair.baseRotationY, 0]}>
        {/* Pelvis & Torso seated cleanly on AVATAR_ANCHORS.chair.seatTopY */}
        <group position={[0, seatPelvisY, 0.01]}>
          <group ref={torsoBreathRef} rotation={[-0.055, 0, 0]}>
            <AvatarHoodieTorso showHead={showHead} />

            {/* Articulated Head (hidden in 1st-person camera) */}
            <group ref={headRef} position={[0, 0.582, 0.005]}>
              <AvatarHead visible={showHead} />
            </group>
          </group>
        </group>

        {/* Left & Right Arms poised over keyboard and mouse */}
        <ArticulatedArm
          side="left"
          shoulder={poseCoords.leftShoulder}
          wristTarget={poseCoords.leftWrist}
          elbowPole={poseCoords.leftElbowPole}
          upperForward={poseCoords.armFwd}
          forearmForward={poseCoords.armFwd}
          handPitch={0.36}
          handRoll={0.08}
        />
        <ArticulatedArm
          side="right"
          shoulder={poseCoords.rightShoulder}
          wristTarget={poseCoords.rightWrist}
          elbowPole={poseCoords.rightElbowPole}
          upperForward={poseCoords.armFwd}
          forearmForward={poseCoords.armFwd}
          handPitch={0.36}
          handRoll={-0.06}
        />

        {/* Legs bent ~90° with sneakers flat on floor outside 5-star caster base */}
        <ArticulatedLeg
          hip={poseCoords.leftHip}
          knee={poseCoords.leftKnee}
          ankle={poseCoords.leftAnkle}
          thighForward={poseCoords.thighFwd}
          calfForward={poseCoords.calfFwd}
          footEuler={[0, 0.08, 0]}
        />
        <ArticulatedLeg
          hip={poseCoords.rightHip}
          knee={poseCoords.rightKnee}
          ankle={poseCoords.rightAnkle}
          thighForward={poseCoords.thighFwd}
          calfForward={poseCoords.calfFwd}
          footEuler={[0, -0.08, 0]}
        />
      </group>
    </group>
  );
}

/**
 * Lying pose aligned to AVATAR_ANCHORS.bed on top of the dark duvet and throw blanket,
 * head propped cleanly on the pillows and legs extended along +X with zero clipping.
 */
function LyingAvatar({ showHead }: { showHead: boolean }) {
  const chestBreathRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);

  const bedHipY = AVATAR_ANCHORS.bed.hipPosition[1];
  const bedZ = AVATAR_ANCHORS.bed.hipPosition[2];
  const pelvisY = bedHipY + 0.052;
  const feetDeltaZ = Math.hypot(
    AVATAR_ANCHORS.bed.feetPosition[0] - AVATAR_ANCHORS.bed.hipPosition[0],
    AVATAR_ANCHORS.bed.feetPosition[2] - AVATAR_ANCHORS.bed.hipPosition[2],
  );

  // Local coordinates relative to AVATAR_ANCHORS.bed.hipPosition rotated by facingRotationY
  // (at facingRotationY = 0: local +Z -> world +Z toward foot of bed; local +X -> world +X toward right wall)
  const poseCoords = useMemo(() => {
    const leftHip = new THREE.Vector3(AVATAR_METRICS.hipOffsetX, pelvisY, 0.02);
    const rightHip = new THREE.Vector3(-AVATAR_METRICS.hipOffsetX, pelvisY, 0.02);

    const leftKnee = new THREE.Vector3(0.11, pelvisY + 0.01, feetDeltaZ * 0.65);
    const rightKnee = new THREE.Vector3(-0.11, pelvisY + 0.01, feetDeltaZ * 0.65);

    const ankleZ = Math.min(feetDeltaZ + 0.15, 0.78);
    const leftAnkle = new THREE.Vector3(0.125, pelvisY + 0.003, ankleZ);
    const rightAnkle = new THREE.Vector3(-0.125, pelvisY + 0.003, ankleZ);

    const legUpFwd = new THREE.Vector3(0, 1, 0);

    const leftShoulder = new THREE.Vector3(AVATAR_METRICS.shoulderOffsetX, pelvisY + 0.056, -0.365);
    const rightShoulder = new THREE.Vector3(-AVATAR_METRICS.shoulderOffsetX, pelvisY + 0.056, -0.365);

    const leftWrist = new THREE.Vector3(0.245, pelvisY - 0.016, 0.14);
    const rightWrist = new THREE.Vector3(-0.245, pelvisY - 0.016, 0.14);

    const leftElbowPole = new THREE.Vector3(0.26, pelvisY - 0.024, -0.1);
    const rightElbowPole = new THREE.Vector3(-0.26, pelvisY - 0.024, -0.1);
    const armFwd = new THREE.Vector3(0, 1, 0);

    return {
      leftHip,
      rightHip,
      leftKnee,
      rightKnee,
      leftAnkle,
      rightAnkle,
      legUpFwd,
      leftShoulder,
      rightShoulder,
      leftWrist,
      rightWrist,
      leftElbowPole,
      rightElbowPole,
      armFwd,
    };
  }, [pelvisY, feetDeltaZ]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    if (chestBreathRef.current) {
      const breath = Math.sin(t * 1.35);
      chestBreathRef.current.scale.set(1 + breath * 0.008, 1, 1 + breath * 0.02);
    }

    if (headRef.current && showHead) {
      // Gentle relaxed gaze straight ahead toward the 85" OLED TV at +Z (Z=+2.65)
      headRef.current.rotation.y = Math.sin(t * 0.35) * 0.05;
      headRef.current.rotation.x = 0.36 + Math.sin(t * 0.28 + 0.5) * 0.04;
    }
  });

  return (
    <group
      name="gamer-avatar-lying"
      position={[AVATAR_ANCHORS.bed.hipPosition[0], 0, bedZ]}
      rotation={[0, AVATAR_ANCHORS.bed.facingRotationY, 0]}
    >
      {/* Pelvis & Torso reclined smoothly onto the pillows */}
      <group position={[0, pelvisY, 0.01]} rotation={[-Math.PI / 2 + 0.14, 0, 0]}>
        <group ref={chestBreathRef}>
          <AvatarHoodieTorso showHead={showHead} />

          {/* Head resting on white pillows (world X ≈ -1.60, Y ≈ 0.615) */}
          <group ref={headRef} position={[0, 0.565, 0.045]}>
            <AvatarHead visible={showHead} />
          </group>
        </group>
      </group>

      {/* Relaxed arms resting on duvet beside hips */}
      <ArticulatedArm
        side="left"
        shoulder={poseCoords.leftShoulder}
        wristTarget={poseCoords.leftWrist}
        elbowPole={poseCoords.leftElbowPole}
        upperForward={poseCoords.armFwd}
        forearmForward={poseCoords.armFwd}
        handPitch={0.05}
        handRoll={0.25}
      />
      <ArticulatedArm
        side="right"
        shoulder={poseCoords.rightShoulder}
        wristTarget={poseCoords.rightWrist}
        elbowPole={poseCoords.rightElbowPole}
        upperForward={poseCoords.armFwd}
        forearmForward={poseCoords.armFwd}
        handPitch={0.05}
        handRoll={-0.25}
      />

      {/* Legs & sneakers resting cleanly on top of duvet & throw blanket */}
      <ArticulatedLeg
        hip={poseCoords.leftHip}
        knee={poseCoords.leftKnee}
        ankle={poseCoords.leftAnkle}
        thighForward={poseCoords.legUpFwd}
        calfForward={poseCoords.legUpFwd}
        footEuler={[-Math.PI / 2 + 0.18, 0, -0.14]}
      />
      <ArticulatedLeg
        hip={poseCoords.rightHip}
        knee={poseCoords.rightKnee}
        ankle={poseCoords.rightAnkle}
        thighForward={poseCoords.legUpFwd}
        calfForward={poseCoords.legUpFwd}
        footEuler={[-Math.PI / 2 + 0.18, 0, 0.14]}
      />
    </group>
  );
}

/**
 * Relaxed sofa pose aligned to AVATAR_ANCHORS.sofa facing +Z toward the 80" OLED TV
 * and PlayStation/Nintendo console collection.
 */
function SofaAvatar({ showHead }: { showHead: boolean }) {
  const torsoBreathRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);

  const seatPelvisY = AVATAR_ANCHORS.sofa.seatTopY + AVATAR_METRICS.pelvisRadius;

  const poseCoords = useMemo(() => {
    const hipY = seatPelvisY - 0.008;
    const leftHip = new THREE.Vector3(0.1, hipY, -0.03);
    const rightHip = new THREE.Vector3(-0.1, hipY, -0.03);
    const leftKnee = new THREE.Vector3(0.135, seatPelvisY - 0.035, 0.36);
    const rightKnee = new THREE.Vector3(-0.135, seatPelvisY - 0.035, 0.36);
    const leftAnkle = new THREE.Vector3(0.145, AVATAR_METRICS.ankleHeight, 0.42);
    const rightAnkle = new THREE.Vector3(-0.145, AVATAR_METRICS.ankleHeight, 0.42);

    const thighFwd = new THREE.Vector3(0, 1, 0);
    const calfFwd = new THREE.Vector3(0, 0.1, 1).normalize();

    const leftShoulder = new THREE.Vector3(AVATAR_METRICS.shoulderOffsetX, seatPelvisY + 0.395, -0.085);
    const rightShoulder = new THREE.Vector3(-AVATAR_METRICS.shoulderOffsetX, seatPelvisY + 0.395, -0.085);

    // Hands resting naturally on lap / upper thighs
    const leftWrist = new THREE.Vector3(0.205, seatPelvisY + 0.07, 0.23);
    const rightWrist = new THREE.Vector3(-0.205, seatPelvisY + 0.07, 0.23);

    const leftElbowPole = new THREE.Vector3(0.28, seatPelvisY + 0.14, 0.02);
    const rightElbowPole = new THREE.Vector3(-0.28, seatPelvisY + 0.14, 0.02);

    const armFwd = new THREE.Vector3(0, 1, 0.3).normalize();

    return {
      leftHip,
      rightHip,
      leftKnee,
      rightKnee,
      leftAnkle,
      rightAnkle,
      thighFwd,
      calfFwd,
      leftShoulder,
      rightShoulder,
      leftWrist,
      rightWrist,
      leftElbowPole,
      rightElbowPole,
      armFwd,
    };
  }, [seatPelvisY]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    if (torsoBreathRef.current) {
      const breath = Math.sin(t * 1.45);
      torsoBreathRef.current.scale.set(1 + breath * 0.008, 1, 1 + breath * 0.016);
      torsoBreathRef.current.rotation.x = -0.1 + breath * 0.007;
    }

    if (headRef.current && showHead) {
      headRef.current.rotation.y = Math.sin(t * 0.32) * 0.07;
      headRef.current.rotation.x = 0.02 + Math.sin(t * 0.26 + 0.4) * 0.03;
    }
  });

  return (
    <group
      name="gamer-avatar-sofa"
      position={AVATAR_ANCHORS.sofa.origin}
      rotation={[0, AVATAR_ANCHORS.sofa.facingRotationY, 0]}
    >
      {/* Pelvis & Torso seated comfortably back on loveseat cushion */}
      <group position={[0, seatPelvisY, -0.05]}>
        <group ref={torsoBreathRef} rotation={[-0.1, 0, 0]}>
          <AvatarHoodieTorso showHead={showHead} />

          {/* Articulated Head (hidden in 1st-person camera) */}
          <group ref={headRef} position={[0, 0.575, 0.01]}>
            <AvatarHead visible={showHead} />
          </group>
        </group>
      </group>

      {/* Relaxed arms resting near lap */}
      <ArticulatedArm
        side="left"
        shoulder={poseCoords.leftShoulder}
        wristTarget={poseCoords.leftWrist}
        elbowPole={poseCoords.leftElbowPole}
        upperForward={poseCoords.armFwd}
        forearmForward={poseCoords.armFwd}
        handPitch={0.18}
        handRoll={0.35}
      />
      <ArticulatedArm
        side="right"
        shoulder={poseCoords.rightShoulder}
        wristTarget={poseCoords.rightWrist}
        elbowPole={poseCoords.rightElbowPole}
        upperForward={poseCoords.armFwd}
        forearmForward={poseCoords.armFwd}
        handPitch={0.18}
        handRoll={-0.35}
      />

      {/* Legs resting in front of loveseat with sneakers flat on rug/floor */}
      <ArticulatedLeg
        hip={poseCoords.leftHip}
        knee={poseCoords.leftKnee}
        ankle={poseCoords.leftAnkle}
        thighForward={poseCoords.thighFwd}
        calfForward={poseCoords.calfFwd}
        footEuler={[0, 0.12, 0]}
      />
      <ArticulatedLeg
        hip={poseCoords.rightHip}
        knee={poseCoords.rightKnee}
        ankle={poseCoords.rightAnkle}
        thighForward={poseCoords.thighFwd}
        calfForward={poseCoords.calfFwd}
        footEuler={[0, -0.12, 0]}
      />
    </group>
  );
}

/**
 * Articulated 3D gamer avatar supporting seated (chair), sofa (loveseat), and lying
 * (bed) poses, with head/neck hidden in first-person camera mode.
 */
export function GamerAvatar({ pose: poseProp, cameraView: viewProp }: GamerAvatarProps) {
  const storePose = useRoomStore((s) => s.avatarPose);
  const storeView = useRoomStore((s) => s.avatarCameraView);

  const pose = poseProp ?? storePose;
  const cameraView = viewProp ?? storeView;

  if (pose === 'none') {
    return null;
  }

  const showHead = cameraView !== 'first-person';

  if (pose === 'seated') {
    return <SeatedAvatar showHead={showHead} />;
  }

  if (pose === 'sofa') {
    return <SofaAvatar showHead={showHead} />;
  }

  return <LyingAvatar showHead={showHead} />;
}

export default GamerAvatar;

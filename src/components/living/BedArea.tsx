import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import { useRoomStore } from '../../state/roomStore';
import { AVATAR_ANCHORS, ROOM_ZONES } from '../../types/room';
import { useLivingInteraction } from './useLivingInteraction';

export interface BedAreaProps {
  castShadow?: boolean;
  receiveShadow?: boolean;
}

/**
 * Generates a softly draped undulating sheet/blanket surface oriented with
 * width along X, length along Z (foot overhang toward +Z), and non-negative top ripples.
 */
function createDrapedBlanketGeometry(
  widthX: number,
  lengthZ: number,
  flatHalfX: number,
  flatHalfZ: number,
  hangSideX: number,
  hangFootZ: number,
  foldAmp: number,
  seed: number,
): THREE.BufferGeometry {
  const segX = 18;
  const segZ = 22;
  const geom = new THREE.PlaneGeometry(widthX, lengthZ, segX, segZ);
  geom.rotateX(-Math.PI / 2);

  const pos = geom.attributes.position;
  const halfX = widthX / 2;
  const halfZ = lengthZ / 2;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);

    const nx = x / halfX;
    const nz = z / halfZ;

    // Multi-frequency organic fabric folds shifted strictly >= 0
    const wave1 = Math.sin(nz * 5.2 + nx * 3.4 + seed) * foldAmp;
    const wave2 = Math.cos(nx * 9.0 - nz * 2.8 + seed * 1.7) * (foldAmp * 0.5);
    const wave3 = Math.sin((nz + nx) * 7.2 + seed * 0.5) * (foldAmp * 0.3);
    const ripple = Math.max(0, wave1 + wave2 + wave3 + foldAmp * 1.55);

    // Drape down over left/right mattress sides (±X) and foot (+Z)
    const overX = Math.max(0, (Math.abs(x) - flatHalfX) / Math.max(0.02, halfX - flatHalfX));
    const overZ = Math.max(0, (z - flatHalfZ) / Math.max(0.02, halfZ - flatHalfZ));

    const dropX = Math.pow(Math.min(1, overX), 1.45) * hangSideX;
    const dropZ = Math.pow(Math.min(1, overZ), 1.45) * hangFootZ;

    pos.setY(i, ripple - Math.max(dropX, dropZ));
  }

  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates a realistic plump sleeping pillow geometry with central dimple/crease.
 */
function createSculptedPillowGeometry(widthX: number, thicknessY: number, lengthZ: number): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(0.5, 18, 14);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);

    const edgePinch = Math.max(0.18, 1 - (px * px * 1.4 + pz * pz * 1.4));
    const centerCrease = 1 - 0.14 * Math.exp(-(px * px * 14 + pz * pz * 8));

    pos.setX(i, px * widthX);
    pos.setY(i, py * thicknessY * edgePinch * centerCrease);
    pos.setZ(i, pz * lengthZ);
  }

  geom.computeVertexNormals();
  return geom;
}

/**
 * Upholstered charcoal-grey double platform bed on the Back Wall Right
 * (`ROOM_ZONES.bed` X:[0.48, 2.02], Z:[-2.62, -0.62]), headboard against Z=-2.62,
 * foot pointing +Z into the room, aligned below AVATAR_ANCHORS.bed.
 */
export function BedArea({ castShadow = true, receiveShadow = true }: BedAreaProps) {
  const bedBacklight = useRoomStore((s) => s.bedBacklight);
  const avatarPose = useRoomStore((s) => s.avatarPose);
  const { isHovered, isSelected, handlers } = useLivingInteraction({ itemId: 'bed' });

  const bounds = ROOM_ZONES.bed;
  const bedCenterX = AVATAR_ANCHORS.bed.hipPosition[0]; // 1.25
  const bedMinZ = bounds.min[2]; // -2.62
  const bedMaxZ = bounds.max[2]; // -0.62
  const bedWidthX = bounds.size[0]; // 1.54
  const bedLengthZ = bounds.size[2]; // 2.00
  const mattressWidthX = bedWidthX - 0.14; // 1.40

  // Mattress top Y = 0.39, duvet top Y = 0.402..0.420, throw top Y = 0.424..0.439
  // so AVATAR_ANCHORS.bed (hip/feet Y = 0.44, head Y = 0.48) rests on top with zero clipping.
  const duvetGeom = useMemo(
    () =>
      createDrapedBlanketGeometry(
        bedWidthX - 0.04,
        1.32,
        mattressWidthX / 2 - 0.01,
        0.61,
        0.15,
        0.15,
        0.006,
        1.2,
      ),
    [bedWidthX, mattressWidthX],
  );

  const throwGeom = useMemo(
    () =>
      createDrapedBlanketGeometry(
        bedWidthX - 0.02,
        0.66,
        mattressWidthX / 2,
        0.26,
        0.18,
        0.2,
        0.008,
        4.7,
      ),
    [bedWidthX, mattressWidthX],
  );

  const mainPillowGeom = useMemo(() => createSculptedPillowGeometry(0.58, 0.14, 0.34), []);
  const accentPillowGeom = useMemo(() => createSculptedPillowGeometry(0.42, 0.11, 0.25), []);

  useEffect(() => {
    return () => {
      duvetGeom.dispose();
      throwGeom.dispose();
      mainPillowGeom.dispose();
      accentPillowGeom.dispose();
    };
  }, [duvetGeom, throwGeom, mainPillowGeom, accentPillowGeom]);

  const highlightEmissive = isHovered || isSelected ? '#4c1d95' : '#000000';
  const highlightIntensity = isSelected ? 0.14 : isHovered ? 0.08 : 0;

  // When lying down, nudge the small black accent pillow neatly aside so avatar head clears it
  const accentPillowX = avatarPose === 'lying' ? bedCenterX - 0.42 : bedCenterX;
  const accentPillowPos: [number, number, number] = [
    accentPillowX,
    0.455,
    avatarPose === 'lying' ? bedMinZ + 0.44 : bedMinZ + 0.52,
  ];

  const pillowOffsetX = bedWidthX * 0.225; // ~0.346
  const cushionOffsetX = bedWidthX / 4 - 0.01;
  const fringeZ = bedMinZ + 1.65 + 0.325; // foot edge of throw blanket (~-0.645)

  return (
    <group name="bed-area" {...handlers}>
      {/* Subtle purple headboard cove glow controlled by bedBacklight */}
      <mesh position={[bedCenterX, 0.6, bedMinZ + 0.008]}>
        <boxGeometry args={[bedWidthX - 0.06, 0.72, 0.012]} />
        <meshStandardMaterial
          color={bedBacklight ? '#9333ea' : '#18181b'}
          emissive={bedBacklight ? '#8b5cf6' : '#000000'}
          emissiveIntensity={bedBacklight ? 1.35 : 0}
          roughness={0.5}
        />
      </mesh>
      {bedBacklight && (
        <pointLight
          position={[bedCenterX, 1.04, bedMinZ + 0.1]}
          color="#a855f7"
          intensity={0.95}
          distance={2.5}
          decay={2}
        />
      )}

      {/* 4 Low dark recessed platform feet (no castShadow for GPU perf) */}
      {[
        [bedCenterX - bedWidthX / 2 + 0.08, 0.02, bedMinZ + 0.08],
        [bedCenterX + bedWidthX / 2 - 0.08, 0.02, bedMinZ + 0.08],
        [bedCenterX - bedWidthX / 2 + 0.08, 0.02, bedMaxZ - 0.08],
        [bedCenterX + bedWidthX / 2 - 0.08, 0.02, bedMaxZ - 0.08],
      ].map(([x, y, z], idx) => (
        <mesh key={idx} position={[x, y, z]} receiveShadow={receiveShadow}>
          <cylinderGeometry args={[0.03, 0.025, 0.04, 10]} />
          <meshStandardMaterial color="#111216" roughness={0.6} metalness={0.3} />
        </mesh>
      ))}

      {/* Upholstered charcoal-grey platform frame */}
      <RoundedBox
        args={[bedWidthX, 0.22, bedLengthZ - 0.02]}
        radius={0.035}
        smoothness={2}
        position={[bedCenterX, 0.15, bedMinZ + bedLengthZ / 2]}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      >
        <meshStandardMaterial
          color="#343740"
          roughness={0.88}
          metalness={0.04}
          emissive={highlightEmissive}
          emissiveIntensity={highlightIntensity}
        />
      </RoundedBox>

      {/* Upholstered padded headboard base against Back Wall (Z=-2.62) */}
      <RoundedBox
        args={[bedWidthX, 0.72, 0.13]}
        radius={0.035}
        smoothness={2}
        position={[bedCenterX, 0.58, bedMinZ + 0.075]}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      >
        <meshStandardMaterial
          color="#32353e"
          roughness={0.9}
          metalness={0.03}
          emissive={highlightEmissive}
          emissiveIntensity={highlightIntensity}
        />
      </RoundedBox>

      {/* Twin plush headboard cushion panels with center seam */}
      {[-cushionOffsetX, cushionOffsetX].map((xOffset, idx) => (
        <RoundedBox
          key={idx}
          args={[bedWidthX / 2 - 0.04, 0.58, 0.055]}
          radius={0.024}
          smoothness={2}
          position={[bedCenterX + xOffset, 0.59, bedMinZ + 0.128]}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        >
          <meshStandardMaterial color="#3c404b" roughness={0.86} metalness={0.03} />
        </RoundedBox>
      ))}

      {/* Mattress with crisp light-grey / off-white fitted sheet (top at Y = 0.39) */}
      <RoundedBox
        args={[mattressWidthX, 0.19, 1.76]}
        radius={0.04}
        smoothness={2}
        position={[bedCenterX, 0.295, bedMinZ + 1.01]}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      >
        <meshStandardMaterial color="#d8dce3" roughness={0.84} metalness={0.02} />
      </RoundedBox>

      {/* Two sculpted plump white pillows leaning gently against headboard (-Z) */}
      {[-pillowOffsetX, pillowOffsetX].map((xOffset, idx) => (
        <mesh
          key={idx}
          geometry={mainPillowGeom}
          position={[bedCenterX + xOffset, 0.455, bedMinZ + 0.34]}
          rotation={[0.32, idx === 0 ? -0.06 : 0.06, 0]}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        >
          <meshStandardMaterial color="#f1f3f7" roughness={0.82} metalness={0.02} />
        </mesh>
      ))}

      {/* Dark charcoal accent pillow */}
      <mesh
        geometry={accentPillowGeom}
        position={accentPillowPos}
        rotation={[0.54, avatarPose === 'lying' ? -0.25 : 0.04, 0]}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      >
        <meshStandardMaterial color="#1a1c22" roughness={0.84} metalness={0.05} />
      </mesh>

      {/* Folded light-grey top sheet cuff where the duvet folds back */}
      <RoundedBox
        args={[bedWidthX - 0.12, 0.05, 0.14]}
        radius={0.022}
        smoothness={2}
        position={[bedCenterX, 0.388, bedMinZ + 0.64]}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      >
        <meshStandardMaterial color="#d2d7df" roughness={0.84} />
      </RoundedBox>

      {/* Dark charcoal-grey duvet/comforter sculpted mesh (top Y = 0.402..0.420) */}
      <mesh
        geometry={duvetGeom}
        position={[bedCenterX, 0.402, bedMinZ + 1.28]}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      >
        <meshStandardMaterial
          color="#2c2f37"
          roughness={0.86}
          metalness={0.04}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Rich black satin/velvet throw blanket draped across the foot of the bed (top Y = 0.424..0.439) */}
      <mesh
        geometry={throwGeom}
        position={[bedCenterX, 0.424, bedMinZ + 1.65]}
        rotation={[0, -0.03, 0]}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      >
        <meshPhysicalMaterial
          color="#0e1015"
          roughness={0.34}
          metalness={0.08}
          sheen={0.85}
          sheenRoughness={0.3}
          sheenColor="#4a5163"
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Subtle fringed tassel edge trim along the foot drape (no castShadow for perf) */}
      {Array.from({ length: 12 }).map((_, idx) => {
        const tx = bedCenterX - 0.6 + idx * 0.11;
        return (
          <mesh
            key={idx}
            position={[tx, 0.245, fringeZ]}
            rotation={[0.08, 0, ((idx % 3) - 1) * 0.05]}
          >
            <cylinderGeometry args={[0.003, 0.002, 0.046, 5]} />
            <meshStandardMaterial color="#111318" roughness={0.7} />
          </mesh>
        );
      })}
    </group>
  );
}

export default BedArea;

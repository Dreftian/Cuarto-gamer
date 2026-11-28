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
 * Generates a softly draped undulating sheet/blanket surface over a rectangular footprint
 * with non-negative top ripples (never dips into underlying geometry) and smooth edge draping.
 */
function createDrapedBlanketGeometry(
  lengthX: number,
  widthZ: number,
  flatHalfX: number,
  flatHalfZ: number,
  hangSideZ: number,
  hangFootX: number,
  foldAmp: number,
  seed: number,
): THREE.BufferGeometry {
  const segX = 36;
  const segZ = 44;
  const geom = new THREE.PlaneGeometry(lengthX, widthZ, segX, segZ);
  geom.rotateX(-Math.PI / 2);

  const pos = geom.attributes.position;
  const halfX = lengthX / 2;
  const halfZ = widthZ / 2;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);

    const nx = x / halfX;
    const nz = z / halfZ;

    // Multi-frequency organic fabric folds shifted strictly >= 0
    const wave1 = Math.sin(nx * 5.2 + nz * 3.4 + seed) * foldAmp;
    const wave2 = Math.cos(nz * 9.0 - nx * 2.8 + seed * 1.7) * (foldAmp * 0.5);
    const wave3 = Math.sin((nx + nz) * 7.2 + seed * 0.5) * (foldAmp * 0.3);
    const ripple = Math.max(0, wave1 + wave2 + wave3 + foldAmp * 1.55);

    const overZ = Math.max(0, (Math.abs(z) - flatHalfZ) / Math.max(0.02, halfZ - flatHalfZ));
    const overX = Math.max(0, (x - flatHalfX) / Math.max(0.02, halfX - flatHalfX));

    const dropZ = Math.pow(Math.min(1, overZ), 1.45) * hangSideZ;
    const dropX = Math.pow(Math.min(1, overX), 1.45) * hangFootX;

    pos.setY(i, ripple - Math.max(dropZ, dropX));
  }

  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates a realistic plump sleeping pillow geometry with central dimple/crease and pinched seams.
 */
function createSculptedPillowGeometry(widthX: number, thicknessY: number, lengthZ: number): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(0.5, 28, 20);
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
 * Upholstered charcoal-grey platform bed aligned with ROOM_ZONES.bed (1.55m wide)
 * and AVATAR_ANCHORS.bed so a lying avatar rests naturally on top with zero clipping.
 */
export function BedArea({ castShadow = true, receiveShadow = true }: BedAreaProps) {
  const bedBacklight = useRoomStore((s) => s.bedBacklight);
  const avatarPose = useRoomStore((s) => s.avatarPose);
  const { isHovered, isSelected, handlers } = useLivingInteraction({ itemId: 'bed' });

  const bounds = ROOM_ZONES.bed;
  const bedCenterZ = AVATAR_ANCHORS.bed.hipPosition[2]; // -1.675
  const bedMinX = bounds.min[0]; // -2.08
  const bedMaxX = bounds.max[0]; // -0.10
  const bedWidthZ = bounds.size[2]; // 1.55
  const bedLengthX = bounds.size[0]; // 1.98
  const mattressWidthZ = bedWidthZ - 0.14; // 1.41

  // Mattress top at Y = 0.39, duvet top at Y = 0.402..0.420, throw top at Y = 0.424..0.439
  // so AVATAR_ANCHORS.bed (hip/feet Y = 0.44, head Y = 0.48) rests naturally on top with zero clipping.
  const duvetGeom = useMemo(
    () =>
      createDrapedBlanketGeometry(
        1.32,
        bedWidthZ - 0.04,
        0.61,
        mattressWidthZ / 2 - 0.01,
        0.15,
        0.15,
        0.006,
        1.2,
      ),
    [bedWidthZ, mattressWidthZ],
  );

  const throwGeom = useMemo(
    () =>
      createDrapedBlanketGeometry(
        0.66,
        bedWidthZ - 0.02,
        0.26,
        mattressWidthZ / 2,
        0.18,
        0.2,
        0.008,
        4.7,
      ),
    [bedWidthZ, mattressWidthZ],
  );

  const mainPillowGeom = useMemo(() => createSculptedPillowGeometry(0.34, 0.14, 0.6), []);
  const accentPillowGeom = useMemo(() => createSculptedPillowGeometry(0.25, 0.11, 0.42), []);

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

  // When lying down, nudge the small black accent pillow neatly aside so the avatar's head rests cleanly
  const accentPillowZ = avatarPose === 'lying' ? bedCenterZ - 0.44 : bedCenterZ;
  const accentPillowPos: [number, number, number] = [
    avatarPose === 'lying' ? -1.62 : -1.56,
    0.455,
    accentPillowZ,
  ];

  const pillowOffsetZ = bedWidthZ * 0.225; // ~0.35
  const cushionOffsetZ = bedWidthZ / 4 - 0.01;
  const fringeZ = bedCenterZ + (bedWidthZ - 0.02) / 2;

  return (
    <group name="bed-area" {...handlers}>
      {/* Subtle purple headboard cove glow controlled by bedBacklight */}
      <mesh position={[bedMinX + 0.008, 0.6, bedCenterZ]}>
        <boxGeometry args={[0.012, 0.72, bedWidthZ - 0.06]} />
        <meshStandardMaterial
          color={bedBacklight ? '#9333ea' : '#18181b'}
          emissive={bedBacklight ? '#8b5cf6' : '#000000'}
          emissiveIntensity={bedBacklight ? 1.35 : 0}
          roughness={0.5}
        />
      </mesh>
      {bedBacklight && (
        <pointLight
          position={[bedMinX + 0.07, 1.04, bedCenterZ]}
          color="#a855f7"
          intensity={0.95}
          distance={2.5}
          decay={2}
        />
      )}

      {/* 4 Low dark recessed platform feet */}
      {[
        [bedMinX + 0.08, 0.02, bedCenterZ - bedWidthZ / 2 + 0.08],
        [bedMinX + 0.08, 0.02, bedCenterZ + bedWidthZ / 2 - 0.08],
        [bedMaxX - 0.08, 0.02, bedCenterZ - bedWidthZ / 2 + 0.08],
        [bedMaxX - 0.08, 0.02, bedCenterZ + bedWidthZ / 2 - 0.08],
      ].map(([x, y, z], idx) => (
        <mesh key={idx} position={[x, y, z]} castShadow={castShadow} receiveShadow={receiveShadow}>
          <cylinderGeometry args={[0.03, 0.025, 0.04, 12]} />
          <meshStandardMaterial color="#111216" roughness={0.6} metalness={0.3} />
        </mesh>
      ))}

      {/* Upholstered charcoal-grey platform frame */}
      <RoundedBox
        args={[bedLengthX - 0.02, 0.22, bedWidthZ]}
        radius={0.035}
        smoothness={4}
        position={[bedMinX + bedLengthX / 2, 0.15, bedCenterZ]}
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

      {/* Upholstered padded headboard base */}
      <RoundedBox
        args={[0.13, 0.72, bedWidthZ]}
        radius={0.035}
        smoothness={4}
        position={[bedMinX + 0.075, 0.58, bedCenterZ]}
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
      {[-cushionOffsetZ, cushionOffsetZ].map((zOffset, idx) => (
        <RoundedBox
          key={idx}
          args={[0.055, 0.58, bedWidthZ / 2 - 0.04]}
          radius={0.024}
          smoothness={4}
          position={[bedMinX + 0.128, 0.59, bedCenterZ + zOffset]}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        >
          <meshStandardMaterial color="#3c404b" roughness={0.86} metalness={0.03} />
        </RoundedBox>
      ))}

      {/* Mattress with crisp light-grey / off-white fitted sheet (top at Y = 0.39) */}
      <RoundedBox
        args={[1.74, 0.19, mattressWidthZ]}
        radius={0.04}
        smoothness={4}
        position={[bedMinX + 1.0, 0.295, bedCenterZ]}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      >
        <meshStandardMaterial color="#d8dce3" roughness={0.84} metalness={0.02} />
      </RoundedBox>

      {/* Two sculpted plump white pillows leaning gently against headboard */}
      {[-pillowOffsetZ, pillowOffsetZ].map((zOffset, idx) => (
        <mesh
          key={idx}
          geometry={mainPillowGeom}
          position={[-1.74, 0.455, bedCenterZ + zOffset]}
          rotation={[0, idx === 0 ? 0.06 : -0.06, -0.32]}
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
        rotation={[0, avatarPose === 'lying' ? 0.25 : 0.04, -0.54]}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      >
        <meshStandardMaterial color="#1a1c22" roughness={0.84} metalness={0.05} />
      </mesh>

      {/* Folded light-grey top sheet cuff where the duvet folds back */}
      <RoundedBox
        args={[0.14, 0.05, bedWidthZ - 0.12]}
        radius={0.022}
        smoothness={3}
        position={[-1.44, 0.388, bedCenterZ]}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      >
        <meshStandardMaterial color="#d2d7df" roughness={0.84} />
      </RoundedBox>

      {/* Dark charcoal-grey duvet/comforter sculpted mesh (top Y = 0.402..0.420) */}
      <mesh
        geometry={duvetGeom}
        position={[-0.8, 0.402, bedCenterZ]}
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
        position={[-0.44, 0.424, bedCenterZ]}
        rotation={[0, -0.04, 0]}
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

      {/* Subtle fringed tassel edge trim along the front-facing side drape of the throw blanket */}
      {Array.from({ length: 14 }).map((_, idx) => {
        const tx = -0.72 + idx * 0.042;
        return (
          <mesh
            key={idx}
            position={[tx, 0.255, fringeZ]}
            rotation={[0.08, 0, ((idx % 3) - 1) * 0.05]}
          >
            <cylinderGeometry args={[0.003, 0.002, 0.048, 5]} />
            <meshStandardMaterial color="#111318" roughness={0.7} />
          </mesh>
        );
      })}
    </group>
  );
}

export default BedArea;

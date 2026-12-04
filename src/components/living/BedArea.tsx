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

    const wave1 = Math.sin(nz * 5.2 + nx * 3.4 + seed) * foldAmp;
    const wave2 = Math.cos(nx * 9.0 - nz * 2.8 + seed * 1.7) * (foldAmp * 0.5);
    const wave3 = Math.sin((nz + nx) * 7.2 + seed * 0.5) * (foldAmp * 0.3);
    const ripple = Math.max(0, wave1 + wave2 + wave3 + foldAmp * 1.55);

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
 * True King-Size Bed (2.00m × 2.10m) at `ROOM_ZONES.bed` (X:[0.45, 2.45], Z:[-2.62, -0.52]),
 * featuring wide plush headboard, 4 plump white pillows + 2 charcoal/gris plata accent pillows,
 * and layered gris rata / gris plata / blanco / negro bedding aligned below `AVATAR_ANCHORS.bed`.
 */
export function BedArea({ castShadow = true, receiveShadow = true }: BedAreaProps) {
  const bedBacklight = useRoomStore((s) => s.bedBacklight);
  const avatarPose = useRoomStore((s) => s.avatarPose);
  const { isHovered, isSelected, handlers } = useLivingInteraction({ itemId: 'bed' });

  const bounds = ROOM_ZONES.bed;
  const bedCenterX = AVATAR_ANCHORS.bed.hipPosition[0]; // 1.45
  const bedMinZ = bounds.min[2]; // -2.62
  const bedMaxZ = bounds.max[2]; // -0.52
  const bedWidthX = bounds.size[0]; // 2.00
  const bedLengthZ = bounds.size[2]; // 2.10
  const mattressWidthX = bedWidthX - 0.14; // 1.86
  const mattressLengthZ = bedLengthZ - 0.24; // 1.86

  // Mattress top Y = 0.39, duvet top Y = 0.402..0.420, throw top Y = 0.424..0.439
  // strictly below AVATAR_ANCHORS.bed (hip/feet Y = 0.44, head Y = 0.48)
  const duvetGeom = useMemo(
    () =>
      createDrapedBlanketGeometry(
        bedWidthX - 0.04,
        1.42,
        mattressWidthX / 2 - 0.01,
        0.66,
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
        0.68,
        mattressWidthX / 2,
        0.27,
        0.18,
        0.2,
        0.008,
        4.7,
      ),
    [bedWidthX, mattressWidthX],
  );

  const mainPillowGeom = useMemo(() => createSculptedPillowGeometry(0.72, 0.135, 0.34), []);
  const accentPillowGeom = useMemo(() => createSculptedPillowGeometry(0.44, 0.105, 0.24), []);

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

  const pillowOffsetX = bedWidthX * 0.23; // ~0.46
  const accentOffsetX = avatarPose === 'lying' ? 0.68 : 0.32;
  const cushionOffsetX = bedWidthX / 4 - 0.01;
  const throwCenterZ = bedMinZ + 1.72; // -0.90
  const fringeZ = throwCenterZ + 0.335; // -0.565 (inside -0.52)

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
          intensity={1.0}
          distance={2.7}
          decay={2}
        />
      )}

      {/* 4 Low dark recessed platform feet */}
      {[
        [bedCenterX - bedWidthX / 2 + 0.09, 0.02, bedMinZ + 0.09],
        [bedCenterX + bedWidthX / 2 - 0.09, 0.02, bedMinZ + 0.09],
        [bedCenterX - bedWidthX / 2 + 0.09, 0.02, bedMaxZ - 0.09],
        [bedCenterX + bedWidthX / 2 - 0.09, 0.02, bedMaxZ - 0.09],
      ].map(([x, y, z], idx) => (
        <mesh key={idx} position={[x, y, z]} receiveShadow={receiveShadow}>
          <cylinderGeometry args={[0.032, 0.026, 0.04, 10]} />
          <meshStandardMaterial color="#111216" roughness={0.6} metalness={0.3} />
        </mesh>
      ))}

      {/* Upholstered gris rata King platform frame */}
      <RoundedBox
        args={[bedWidthX, 0.22, bedLengthZ - 0.02]}
        radius={0.035}
        smoothness={2}
        position={[bedCenterX, 0.15, bedMinZ + bedLengthZ / 2]}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      >
        <meshStandardMaterial
          color="#50545d"
          roughness={0.86}
          metalness={0.04}
          emissive={highlightEmissive}
          emissiveIntensity={highlightIntensity}
        />
      </RoundedBox>

      {/* Upholstered padded King headboard base against Back Wall (Z=-2.62) */}
      <RoundedBox
        args={[bedWidthX, 0.74, 0.13]}
        radius={0.035}
        smoothness={2}
        position={[bedCenterX, 0.59, bedMinZ + 0.075]}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      >
        <meshStandardMaterial
          color="#4c5059"
          roughness={0.88}
          metalness={0.03}
          emissive={highlightEmissive}
          emissiveIntensity={highlightIntensity}
        />
      </RoundedBox>

      {/* Twin plush gris rata headboard cushion panels */}
      {[-cushionOffsetX, cushionOffsetX].map((xOffset, idx) => (
        <RoundedBox
          key={idx}
          args={[bedWidthX / 2 - 0.04, 0.6, 0.055]}
          radius={0.024}
          smoothness={2}
          position={[bedCenterX + xOffset, 0.6, bedMinZ + 0.128]}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        >
          <meshStandardMaterial color="#5a5e66" roughness={0.85} metalness={0.04} />
        </RoundedBox>
      ))}

      {/* King mattress with crisp blanco / gris plata fitted sheet (top at Y = 0.39) */}
      <RoundedBox
        args={[mattressWidthX, 0.19, mattressLengthZ]}
        radius={0.04}
        smoothness={2}
        position={[bedCenterX, 0.295, bedMinZ + 1.06]}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      >
        <meshStandardMaterial color="#e2e6ed" roughness={0.82} metalness={0.02} />
      </RoundedBox>

      {/* 4 Plump white pillows (2 rear + 2 slightly lower front) against King headboard */}
      {[-pillowOffsetX, pillowOffsetX].map((xOffset, idx) => (
        <group key={idx}>
          <mesh
            geometry={mainPillowGeom}
            position={[bedCenterX + xOffset, 0.46, bedMinZ + 0.28]}
            rotation={[0.38, idx === 0 ? -0.05 : 0.05, 0]}
            castShadow={castShadow}
            receiveShadow={receiveShadow}
          >
            <meshStandardMaterial color="#f4f6fa" roughness={0.8} metalness={0.02} />
          </mesh>
          <mesh
            geometry={mainPillowGeom}
            position={[bedCenterX + xOffset, 0.435, bedMinZ + 0.41]}
            rotation={[0.18, idx === 0 ? 0.04 : -0.04, 0]}
            castShadow={castShadow}
            receiveShadow={receiveShadow}
          >
            <meshStandardMaterial color="#eef1f6" roughness={0.82} metalness={0.02} />
          </mesh>
        </group>
      ))}

      {/* 2 Charcoal & gris plata accent pillows */}
      {[
        { x: bedCenterX - accentOffsetX, color: '#181a20', rotY: -0.08 },
        { x: bedCenterX + accentOffsetX, color: '#6b707a', rotY: 0.08 },
      ].map((p, idx) => (
        <mesh
          key={idx}
          geometry={accentPillowGeom}
          position={[p.x, 0.45, avatarPose === 'lying' ? bedMinZ + 0.46 : bedMinZ + 0.54]}
          rotation={[0.52, p.rotY, 0]}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        >
          <meshStandardMaterial color={p.color} roughness={0.84} metalness={0.05} />
        </mesh>
      ))}

      {/* Folded gris plata top sheet cuff where the duvet folds back */}
      <RoundedBox
        args={[bedWidthX - 0.12, 0.05, 0.14]}
        radius={0.022}
        smoothness={2}
        position={[bedCenterX, 0.388, bedMinZ + 0.65]}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      >
        <meshStandardMaterial color="#b8bec9" roughness={0.82} />
      </RoundedBox>

      {/* Gris rata duvet/comforter sculpted mesh (top Y = 0.402..0.420) */}
      <mesh
        geometry={duvetGeom}
        position={[bedCenterX, 0.402, bedMinZ + 1.33]}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      >
        <meshStandardMaterial
          color="#535760"
          roughness={0.85}
          metalness={0.04}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Rich negro satin/velvet throw blanket with gris plata sheen (top Y = 0.424..0.439) */}
      <mesh
        geometry={throwGeom}
        position={[bedCenterX, 0.424, throwCenterZ]}
        rotation={[0, -0.025, 0]}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      >
        <meshPhysicalMaterial
          color="#101217"
          roughness={0.34}
          metalness={0.08}
          sheen={0.85}
          sheenRoughness={0.3}
          sheenColor="#b8bec9"
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Subtle fringed tassel edge trim along the foot drape */}
      {Array.from({ length: 14 }).map((_, idx) => {
        const tx = bedCenterX - 0.78 + idx * 0.12;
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

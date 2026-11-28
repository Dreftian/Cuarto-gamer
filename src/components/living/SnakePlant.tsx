import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { ROOM_ZONES } from '../../types/room';
import { useLivingInteraction } from './useLivingInteraction';

export interface SnakePlantProps {
  castShadow?: boolean;
  receiveShadow?: boolean;
}

interface LeafSpec {
  x: number;
  z: number;
  rotY: number;
  tiltX: number;
  twistZ: number;
  height: number;
  width: number;
}

const LEAF_SPECS: readonly LeafSpec[] = [
  { x: 0.0, z: 0.0, rotY: 0.2, tiltX: 0.04, twistZ: 0.02, height: 0.76, width: 0.068 },
  { x: -0.025, z: -0.02, rotY: 1.1, tiltX: 0.09, twistZ: -0.04, height: 0.72, width: 0.064 },
  { x: 0.03, z: 0.015, rotY: 2.3, tiltX: 0.11, twistZ: 0.05, height: 0.7, width: 0.062 },
  { x: -0.02, z: 0.03, rotY: 3.4, tiltX: 0.08, twistZ: -0.03, height: 0.67, width: 0.06 },
  { x: 0.025, z: -0.03, rotY: 4.5, tiltX: 0.13, twistZ: 0.04, height: 0.64, width: 0.058 },
  { x: -0.055, z: 0.01, rotY: 5.4, tiltX: 0.17, twistZ: -0.05, height: 0.61, width: 0.056 },
  { x: 0.055, z: -0.01, rotY: 0.75, tiltX: 0.18, twistZ: 0.03, height: 0.59, width: 0.056 },
  { x: 0.01, z: 0.06, rotY: 1.85, tiltX: 0.19, twistZ: -0.04, height: 0.55, width: 0.054 },
  { x: -0.015, z: -0.06, rotY: 2.95, tiltX: 0.16, twistZ: 0.04, height: 0.57, width: 0.054 },
  { x: -0.05, z: -0.045, rotY: 3.9, tiltX: 0.22, twistZ: -0.03, height: 0.5, width: 0.05 },
  { x: 0.05, z: 0.045, rotY: 4.95, tiltX: 0.21, twistZ: 0.05, height: 0.49, width: 0.05 },
  { x: 0.06, z: -0.04, rotY: 5.85, tiltX: 0.24, twistZ: -0.04, height: 0.44, width: 0.046 },
  { x: -0.06, z: 0.04, rotY: 1.45, tiltX: 0.23, twistZ: 0.03, height: 0.43, width: 0.046 },
];

/**
 * Generates a variegated Sansevieria (snake plant) leaf texture with dark-green tiger bands
 * and crisp yellow-green edge borders.
 */
function createSnakeLeafTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to create 2D context for SnakePlant');
  }

  ctx.fillStyle = '#1b4222';
  ctx.fillRect(0, 0, w, h);

  for (let y = 0; y < h; y += 18) {
    ctx.fillStyle = y % 36 === 0 ? 'rgba(84, 134, 78, 0.65)' : 'rgba(56, 102, 54, 0.55)';
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 16) {
      const wave = Math.sin(x * 0.14 + y * 0.05) * 4;
      ctx.lineTo(x, y + wave);
    }
    ctx.lineTo(w, y + 9);
    for (let x = w; x >= 0; x -= 16) {
      const wave = Math.sin(x * 0.14 + y * 0.05 + 1.2) * 4;
      ctx.lineTo(x, y + 9 + wave);
    }
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(18, 42, 22, 0.35)';
  ctx.lineWidth = 2;
  for (let x = 14; x < w - 14; x += 10) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  const leftBorder = ctx.createLinearGradient(0, 0, 14, 0);
  leftBorder.addColorStop(0, '#c0ca4a');
  leftBorder.addColorStop(0.55, '#9ab244');
  leftBorder.addColorStop(1, 'rgba(154, 178, 68, 0)');
  ctx.fillStyle = leftBorder;
  ctx.fillRect(0, 0, 14, h);

  const rightBorder = ctx.createLinearGradient(w - 14, 0, w, 0);
  rightBorder.addColorStop(0, 'rgba(154, 178, 68, 0)');
  rightBorder.addColorStop(0.45, '#9ab244');
  rightBorder.addColorStop(1, '#c0ca4a');
  ctx.fillStyle = rightBorder;
  ctx.fillRect(w - 14, 0, 14, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a single upright tapered sword-shaped leaf mesh with gentle concave V-channel curvature.
 */
function createSnakeLeafGeometry(): THREE.BufferGeometry {
  const segW = 4;
  const segH = 14;
  const geom = new THREE.PlaneGeometry(1, 1, segW, segH);
  geom.translate(0, 0.5, 0);

  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);

    const widthProfile = Math.sin(Math.pow(y, 0.65) * Math.PI * 0.92 + 0.22);
    const tipTaper = y > 0.72 ? 1 - Math.pow((y - 0.72) / 0.28, 1.35) : 1;
    const finalX = x * widthProfile * tipTaper;

    const bowZ = Math.sin(y * Math.PI * 0.85) * 0.045;
    const channelZ = Math.abs(x) * 0.055 * (1 - y * 0.6);

    pos.setX(i, finalX);
    pos.setZ(i, bowZ + channelZ);
  }

  geom.computeVertexNormals();
  return geom;
}

/**
 * Light grey/beige matte cylindrical ceramic pot on a 4-legged natural light-wood stand
 * with cross-braces, dark potting soil, and upright variegated Sansevieria leaves (frame_004 & frame_038).
 */
export function SnakePlant({ castShadow = true, receiveShadow = true }: SnakePlantProps) {
  const { isHovered, isSelected, handlers } = useLivingInteraction({ itemId: 'snake-plant' });
  const bounds = ROOM_ZONES.snakePlant;

  const leafTexture = useMemo(() => createSnakeLeafTexture(), []);
  const leafGeometry = useMemo(() => createSnakeLeafGeometry(), []);

  useEffect(() => {
    return () => {
      leafTexture.dispose();
      leafGeometry.dispose();
    };
  }, [leafTexture, leafGeometry]);

  const highlightEmissive = isHovered || isSelected ? '#14532d' : '#000000';
  const highlightIntensity = isSelected ? 0.18 : isHovered ? 0.1 : 0;

  return (
    <group
      name="snake-plant"
      position={[bounds.center[0], 0, bounds.center[2]]}
      {...handlers}
    >
      {/* 4-legged natural light-wood plant stand with X cross-braces */}
      {[Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4].map((angle, idx) => {
        const radius = 0.148;
        return (
          <mesh
            key={idx}
            position={[Math.cos(angle) * radius, 0.155, Math.sin(angle) * radius]}
            rotation={[0, -angle, 0]}
            castShadow={castShadow}
            receiveShadow={receiveShadow}
          >
            <boxGeometry args={[0.022, 0.31, 0.022]} />
            <meshStandardMaterial color="#b89166" roughness={0.68} />
          </mesh>
        );
      })}
      {/* Cross-brace bars cradling the pot base */}
      {[Math.PI / 4, -Math.PI / 4].map((rotY, idx) => (
        <mesh
          key={idx}
          position={[0, 0.125 + idx * 0.008, 0]}
          rotation={[0, rotY, 0]}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        >
          <boxGeometry args={[0.31, 0.018, 0.02]} />
          <meshStandardMaterial color="#b0875c" roughness={0.68} />
        </mesh>
      ))}

      {/* Light grey/beige matte cylindrical ceramic pot */}
      <mesh position={[0, 0.295, 0]} castShadow={castShadow} receiveShadow={receiveShadow}>
        <cylinderGeometry args={[0.135, 0.132, 0.31, 28]} />
        <meshStandardMaterial
          color="#cbc8c2"
          roughness={0.72}
          metalness={0.04}
          emissive={highlightEmissive}
          emissiveIntensity={highlightIntensity}
        />
      </mesh>

      {/* Subtle ceramic rim lip */}
      <mesh position={[0, 0.445, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow={castShadow}>
        <torusGeometry args={[0.129, 0.007, 10, 28]} />
        <meshStandardMaterial color="#d2cfc9" roughness={0.68} />
      </mesh>

      {/* Rich dark potting soil disc */}
      <mesh position={[0, 0.41, 0]} receiveShadow={receiveShadow}>
        <cylinderGeometry args={[0.124, 0.124, 0.02, 24]} />
        <meshStandardMaterial color="#18120e" roughness={0.95} />
      </mesh>

      {/* Dense rosette of upright variegated Sansevieria sword leaves */}
      <group position={[0, 0.4, 0]}>
        {LEAF_SPECS.map((leaf, idx) => (
          <group
            key={idx}
            position={[leaf.x, 0, leaf.z]}
            rotation={[leaf.tiltX, leaf.rotY, leaf.twistZ]}
          >
            <mesh
              geometry={leafGeometry}
              scale={[leaf.width, leaf.height, 1]}
              castShadow={castShadow}
              receiveShadow={receiveShadow}
            >
              <meshStandardMaterial
                map={leafTexture}
                roughness={0.46}
                metalness={0.04}
                side={THREE.DoubleSide}
                emissive={highlightEmissive}
                emissiveIntensity={highlightIntensity * 0.6}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

export default SnakePlant;

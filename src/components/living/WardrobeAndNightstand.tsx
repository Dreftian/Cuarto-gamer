import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import { ROOM_ZONES } from '../../types/room';
import { useLivingInteraction } from './useLivingInteraction';

export interface WardrobeAndNightstandProps {
  castShadow?: boolean;
  receiveShadow?: boolean;
}

interface CubbyItemSpec {
  cubbyIndex: number; // 0 (bottom) to 6 (top)
  type: 'luggage' | 'shoes' | 'folded-stack' | 'tray' | 'bottles';
  colors: readonly string[];
}

// Stocked cubbies: negro suitcase at bottom, shoes, gris rata/plata/blanco folded clothes & decor
const CUBBY_ITEMS: readonly CubbyItemSpec[] = [
  { cubbyIndex: 0, type: 'luggage', colors: ['#4e525a', '#14161b'] },
  { cubbyIndex: 1, type: 'shoes', colors: ['#14161b', '#5a5e66'] },
  { cubbyIndex: 2, type: 'shoes', colors: ['#111318', '#b8bec9'] },
  { cubbyIndex: 3, type: 'folded-stack', colors: ['#181a20', '#5a5e66', '#b8bec9', '#f1f3f6', '#2a2e36'] },
  { cubbyIndex: 4, type: 'tray', colors: ['#52565e', '#181a20'] },
  { cubbyIndex: 5, type: 'folded-stack', colors: ['#b8bec9', '#5a5e66', '#f4f5f8'] },
  { cubbyIndex: 6, type: 'bottles', colors: ['#f4f5f8', '#b8bec9', '#181a20'] },
];

const TWIG_SPECS: readonly {
  pos: readonly [number, number, number];
  rot: readonly [number, number, number];
  height: number;
  rBot: number;
  rTop: number;
}[] = [
  { pos: [0, 0.25, 0], rot: [0.06, 0, -0.05], height: 0.26, rBot: 0.0045, rTop: 0.0018 },
  { pos: [-0.02, 0.26, -0.015], rot: [-0.26, 0.3, -0.18], height: 0.28, rBot: 0.0042, rTop: 0.0014 },
  { pos: [0.02, 0.25, 0.015], rot: [0.22, -0.2, 0.28], height: 0.25, rBot: 0.0038, rTop: 0.0014 },
  { pos: [0.01, 0.27, -0.02], rot: [-0.18, 0, 0.32], height: 0.26, rBot: 0.0038, rTop: 0.0012 },
  { pos: [-0.015, 0.24, 0.02], rot: [0.3, 0.1, -0.22], height: 0.23, rBot: 0.0035, rTop: 0.0012 },
  { pos: [0.028, 0.32, -0.006], rot: [-0.12, 0, 0.48], height: 0.14, rBot: 0.0022, rTop: 0.0009 },
  { pos: [-0.032, 0.33, 0.012], rot: [0.18, 0, -0.44], height: 0.13, rBot: 0.0022, rTop: 0.0009 },
  { pos: [0.008, 0.34, 0.035], rot: [0.38, 0.1, 0.14], height: 0.12, rBot: 0.002, rTop: 0.0008 },
];

/**
 * Back-wall white sliding-door wardrobe (`ROOM_ZONES.wardrobe`, facing +Z into the room,
 * 2 sliding doors on left and 7 open cubbies on right edge) + white 1-drawer nightstand
 * (`ROOM_ZONES.nightstand`, facing +Z) with dark twig vase and stacked books.
 */
export function WardrobeAndNightstand({
  castShadow = true,
  receiveShadow = true,
}: WardrobeAndNightstandProps) {
  const wardrobeHit = useLivingInteraction({ itemId: 'wardrobe' });
  const nightstandHit = useLivingInteraction({ itemId: 'bed' });

  const wBounds = ROOM_ZONES.wardrobe;
  const nBounds = ROOM_ZONES.nightstand;

  // Ribbed cylindrical-tapered dark vase
  const vaseGeometry = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.044, 0.0),
      new THREE.Vector2(0.048, 0.025),
      new THREE.Vector2(0.045, 0.05),
      new THREE.Vector2(0.048, 0.075),
      new THREE.Vector2(0.044, 0.1),
      new THREE.Vector2(0.038, 0.125),
      new THREE.Vector2(0.03, 0.155),
      new THREE.Vector2(0.024, 0.185),
      new THREE.Vector2(0.028, 0.198),
      new THREE.Vector2(0.021, 0.198),
    ];
    return new THREE.LatheGeometry(pts, 16);
  }, []);

  useEffect(() => {
    return () => {
      vaseGeometry.dispose();
    };
  }, [vaseGeometry]);

  // Wardrobe along Back Wall (Z: -2.63..-2.07), facing +Z
  const wMinX = wBounds.min[0]; // -1.60
  const wMaxX = wBounds.max[0]; // -0.28
  const wWidthX = wBounds.size[0]; // 1.32
  const wHeight = wBounds.size[1]; // 2.42
  const wMinZ = wBounds.min[2]; // -2.63
  const wMaxZ = wBounds.max[2]; // -2.07
  const wDepthZ = wBounds.size[2]; // 0.56

  const cubbyWidthX = 0.32; // Right column X: -0.60..-0.28
  const doorBayWidthX = wWidthX - cubbyWidthX; // Left bay X: -1.60..-0.60 (1.00m)
  const cubbyCenterX = wMaxX - cubbyWidthX / 2; // -0.44
  const doorBayCenterX = wMinX + doorBayWidthX / 2; // -1.10
  const dividerX = wMaxX - cubbyWidthX; // -0.60

  const plinthH = 0.05;
  const boardT = 0.024;
  const innerBottomY = plinthH + boardT;
  const innerTopY = wHeight - boardT;
  const luggageHeight = 0.52;
  const upperCubbyStepY = (innerTopY - (innerBottomY + luggageHeight)) / 6;

  const shelfYLevels = useMemo(() => {
    const levels: number[] = [innerBottomY, innerBottomY + luggageHeight];
    for (let i = 1; i < 6; i++) {
      levels.push(innerBottomY + luggageHeight + i * upperCubbyStepY);
    }
    return levels;
  }, [innerBottomY, luggageHeight, upperCubbyStepY]);

  const wardrobeEmissive = wardrobeHit.isHovered || wardrobeHit.isSelected ? '#312e81' : '#000000';
  const wardrobeEmissiveInt = wardrobeHit.isSelected ? 0.12 : wardrobeHit.isHovered ? 0.07 : 0;

  return (
    <group name="wardrobe-and-nightstand">
      {/* ==================== WARDROBE (Back Wall, facing +Z) ==================== */}
      <group name="wardrobe" {...wardrobeHit.handlers}>
        {/* Recessed plinth */}
        <mesh
          position={[wBounds.center[0], plinthH / 2, wBounds.center[2] - 0.015]}
          receiveShadow={receiveShadow}
        >
          <boxGeometry args={[wWidthX - 0.01, plinthH, wDepthZ - 0.04]} />
          <meshStandardMaterial color="#d8dce3" roughness={0.65} />
        </mesh>

        {/* Back panel against Z=-2.63 */}
        <mesh
          position={[wBounds.center[0], wHeight / 2, wMinZ + 0.012]}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        >
          <boxGeometry args={[wWidthX, wHeight, 0.024]} />
          <meshStandardMaterial color="#e6e8ee" roughness={0.55} />
        </mesh>

        {/* Top & Bottom carcass boards */}
        <mesh
          position={[wBounds.center[0], wHeight - boardT / 2, wBounds.center[2]]}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        >
          <boxGeometry args={[wWidthX, boardT, wDepthZ]} />
          <meshStandardMaterial
            color="#f1f2f5"
            roughness={0.48}
            emissive={wardrobeEmissive}
            emissiveIntensity={wardrobeEmissiveInt}
          />
        </mesh>
        <mesh
          position={[wBounds.center[0], plinthH + boardT / 2, wBounds.center[2]]}
          receiveShadow={receiveShadow}
        >
          <boxGeometry args={[wWidthX, boardT, wDepthZ]} />
          <meshStandardMaterial color="#f1f2f5" roughness={0.48} />
        </mesh>

        {/* Left outer wall, center divider, and right outer wall */}
        {[wMinX + boardT / 2, dividerX, wMaxX - boardT / 2].map((xPos, i) => (
          <mesh
            key={i}
            position={[xPos, (wHeight + plinthH) / 2, wBounds.center[2]]}
            castShadow={castShadow}
            receiveShadow={receiveShadow}
          >
            <boxGeometry args={[boardT, wHeight - plinthH, wDepthZ]} />
            <meshStandardMaterial
              color="#eff1f4"
              roughness={0.48}
              emissive={wardrobeEmissive}
              emissiveIntensity={wardrobeEmissiveInt}
            />
          </mesh>
        ))}

        {/* Top & bottom aluminum sliding track channels */}
        {[wHeight - boardT - 0.008, plinthH + boardT + 0.008].map((trackY, idx) => (
          <mesh key={idx} position={[doorBayCenterX, trackY, wMaxZ - 0.032]}>
            <boxGeometry args={[doorBayWidthX - boardT, 0.014, 0.056]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.55} />
          </mesh>
        ))}

        {/* Two sliding doors on left bay (-X side, facing +Z) */}
        <mesh
          position={[doorBayCenterX - doorBayWidthX * 0.245, (wHeight + plinthH) / 2, wMaxZ - 0.018]}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        >
          <boxGeometry args={[doorBayWidthX * 0.505, wHeight - plinthH - boardT * 2 - 0.012, 0.024]} />
          <meshStandardMaterial
            color="#f4f5f8"
            roughness={0.44}
            emissive={wardrobeEmissive}
            emissiveIntensity={wardrobeEmissiveInt}
          />
        </mesh>
        <mesh
          position={[doorBayCenterX + doorBayWidthX * 0.245, (wHeight + plinthH) / 2, wMaxZ - 0.044]}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        >
          <boxGeometry args={[doorBayWidthX * 0.505, wHeight - plinthH - boardT * 2 - 0.012, 0.024]} />
          <meshStandardMaterial
            color="#eceef2"
            roughness={0.46}
            emissive={wardrobeEmissive}
            emissiveIntensity={wardrobeEmissiveInt}
          />
        </mesh>

        {/* Brushed silver vertical edge trim strips */}
        {[
          [doorBayCenterX - doorBayWidthX * 0.49, wMaxZ - 0.005],
          [doorBayCenterX, wMaxZ - 0.005],
          [doorBayCenterX + doorBayWidthX * 0.49, wMaxZ - 0.031],
        ].map(([xPos, zPos], idx) => (
          <mesh key={idx} position={[xPos, (wHeight + plinthH) / 2, zPos]}>
            <boxGeometry args={[0.012, wHeight - plinthH - boardT * 2, 0.006]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.6} />
          </mesh>
        ))}

        {/* 6 Horizontal open cubby shelf dividers -> 7 stocked cubbies on right edge */}
        {shelfYLevels.slice(1).map((shelfY, idx) => (
          <mesh
            key={idx}
            position={[cubbyCenterX, shelfY, wBounds.center[2]]}
            receiveShadow={receiveShadow}
          >
            <boxGeometry args={[cubbyWidthX - boardT, 0.02, wDepthZ - 0.03]} />
            <meshStandardMaterial color="#ebedf2" roughness={0.5} />
          </mesh>
        ))}

        {/* Stocked 7 cubbies (no castShadow on small items for GPU perf) */}
        {CUBBY_ITEMS.map((item) => {
          const baseY = shelfYLevels[item.cubbyIndex] + 0.01;
          const zCenter = wBounds.center[2] + 0.03;

          if (item.type === 'luggage') {
            return (
              <group key={item.cubbyIndex} position={[cubbyCenterX, baseY, zCenter + 0.02]}>
                <RoundedBox
                  args={[0.2, 0.42, 0.24]}
                  radius={0.02}
                  smoothness={1}
                  position={[0, 0.22, 0]}
                  receiveShadow={receiveShadow}
                >
                  <meshStandardMaterial color={item.colors[0]} roughness={0.45} metalness={0.15} />
                </RoundedBox>
                <mesh position={[0, 0.45, 0]}>
                  <boxGeometry args={[0.1, 0.04, 0.02]} />
                  <meshStandardMaterial color={item.colors[1]} roughness={0.4} metalness={0.5} />
                </mesh>
              </group>
            );
          }

          if (item.type === 'shoes') {
            return (
              <group key={item.cubbyIndex} position={[cubbyCenterX, baseY, zCenter + 0.03]}>
                {item.colors.map((col, idx) => (
                  <group key={idx} position={[idx === 0 ? -0.06 : 0.06, 0.028, 0]}>
                    <RoundedBox args={[0.088, 0.056, 0.22]} radius={0.016} smoothness={1}>
                      <meshStandardMaterial color={col} roughness={0.7} />
                    </RoundedBox>
                    <mesh position={[0, -0.022, 0]}>
                      <boxGeometry args={[0.09, 0.014, 0.224]} />
                      <meshStandardMaterial color="#d4d8df" roughness={0.6} />
                    </mesh>
                  </group>
                ))}
              </group>
            );
          }

          if (item.type === 'folded-stack') {
            return (
              <group key={item.cubbyIndex} position={[cubbyCenterX, baseY, zCenter + 0.01]}>
                {item.colors.map((col, idx) => (
                  <RoundedBox
                    key={idx}
                    args={[0.22, 0.032, 0.26]}
                    radius={0.008}
                    smoothness={1}
                    position={[0, 0.016 + idx * 0.034, 0.02]}
                    rotation={[0, (idx - 1) * 0.025, 0]}
                  >
                    <meshStandardMaterial color={col} roughness={0.85} />
                  </RoundedBox>
                ))}
              </group>
            );
          }

          if (item.type === 'tray') {
            return (
              <group key={item.cubbyIndex} position={[cubbyCenterX, baseY, zCenter + 0.03]}>
                <RoundedBox args={[0.21, 0.045, 0.26]} radius={0.006} smoothness={1} position={[0, 0.022, 0]}>
                  <meshStandardMaterial color={item.colors[0]} roughness={0.7} />
                </RoundedBox>
                <RoundedBox args={[0.17, 0.026, 0.21]} radius={0.006} smoothness={1} position={[0, 0.056, 0.01]}>
                  <meshStandardMaterial color={item.colors[1]} roughness={0.8} />
                </RoundedBox>
              </group>
            );
          }

          // Top cubby books & small objects
          return (
            <group key={item.cubbyIndex} position={[cubbyCenterX, baseY, zCenter + 0.04]}>
              <mesh position={[-0.06, 0.075, 0.02]}>
                <cylinderGeometry args={[0.03, 0.03, 0.15, 12]} />
                <meshStandardMaterial color={item.colors[0]} roughness={0.4} />
              </mesh>
              <mesh position={[0.02, 0.06, 0.04]}>
                <cylinderGeometry args={[0.026, 0.026, 0.12, 12]} />
                <meshStandardMaterial color={item.colors[1]} roughness={0.4} />
              </mesh>
              <RoundedBox args={[0.1, 0.11, 0.14]} radius={0.006} smoothness={1} position={[0.04, 0.055, -0.05]}>
                <meshStandardMaterial color={item.colors[2]} roughness={0.65} />
              </RoundedBox>
            </group>
          );
        })}
      </group>

      {/* ==================== NIGHTSTAND (Back Wall Center-Left, 1 drawer, facing +Z) ==================== */}
      <group name="nightstand" {...nightstandHit.handlers}>
        {/* 4 slim white corner legs with open floor clearance */}
        {[
          [nBounds.min[0] + 0.035, 0.135, nBounds.min[2] + 0.035],
          [nBounds.max[0] - 0.035, 0.135, nBounds.min[2] + 0.035],
          [nBounds.min[0] + 0.035, 0.135, nBounds.max[2] - 0.035],
          [nBounds.max[0] - 0.035, 0.135, nBounds.max[2] - 0.035],
        ].map(([lx, ly, lz], idx) => (
          <mesh key={idx} position={[lx, ly, lz]} castShadow={castShadow} receiveShadow={receiveShadow}>
            <boxGeometry args={[0.028, 0.27, 0.028]} />
            <meshStandardMaterial color="#eceef2" roughness={0.48} />
          </mesh>
        ))}

        {/* Single-drawer matte-white cabinet body (Y: 0.27..0.52) */}
        <RoundedBox
          args={[nBounds.size[0], 0.25, nBounds.size[2] - 0.02]}
          radius={0.008}
          smoothness={1}
          position={[nBounds.center[0], 0.395, nBounds.center[2] - 0.01]}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        >
          <meshStandardMaterial color="#f1f2f5" roughness={0.45} metalness={0.03} />
        </RoundedBox>

        {/* 1 Horizontal drawer front on +Z face with gris plata bar handle */}
        <group position={[nBounds.center[0], 0.395, nBounds.max[2] - 0.008]}>
          <RoundedBox
            args={[nBounds.size[0] - 0.028, 0.21, 0.02]}
            radius={0.005}
            smoothness={1}
            receiveShadow={receiveShadow}
          >
            <meshStandardMaterial color="#f6f7fa" roughness={0.42} />
          </RoundedBox>
          {/* Gris plata horizontal handle bar */}
          <mesh position={[0, 0.05, 0.014]}>
            <boxGeometry args={[0.18, 0.01, 0.01]} />
            <meshStandardMaterial color="#b8bec9" roughness={0.32} metalness={0.72} />
          </mesh>
          {/* Dark recessed finger-pull shadow gap along top of drawer */}
          <mesh position={[0, 0.108, -0.004]}>
            <boxGeometry args={[nBounds.size[0] - 0.024, 0.012, 0.014]} />
            <meshStandardMaterial color="#1f2229" roughness={0.8} />
          </mesh>
        </group>

        {/* Ribbed dark matte vase with dried twigs (left/back side of wider 0.64m nightstand top) */}
        <group position={[nBounds.center[0] - 0.17, 0.52, nBounds.center[2] - 0.08]}>
          <mesh geometry={vaseGeometry} castShadow={castShadow} receiveShadow={receiveShadow}>
            <meshStandardMaterial color="#181a1f" roughness={0.54} metalness={0.1} />
          </mesh>
          {TWIG_SPECS.map((twig, idx) => (
            <mesh key={idx} position={twig.pos} rotation={twig.rot}>
              <cylinderGeometry args={[twig.rTop, twig.rBot, twig.height, 5]} />
              <meshStandardMaterial color="#2b211c" roughness={0.9} />
            </mesh>
          ))}
        </group>

        {/* Stacked hardcover books in center of nightstand top */}
        <group position={[nBounds.center[0] + 0.02, 0.52, nBounds.center[2] + 0.04]} rotation={[0, -0.08, 0]}>
          <RoundedBox args={[0.19, 0.022, 0.14]} radius={0.003} smoothness={1} position={[0, 0.011, 0]}>
            <meshStandardMaterial color="#e8eaef" roughness={0.62} />
          </RoundedBox>
          <RoundedBox args={[0.16, 0.018, 0.12]} radius={0.003} smoothness={1} position={[-0.008, 0.031, 0.005]} rotation={[0, 0.08, 0]}>
            <meshStandardMaterial color="#5a5e66" roughness={0.62} />
          </RoundedBox>
        </group>

        {/* Minimalist digital bedside clock + mini warm accent lamp on right side */}
        <group position={[nBounds.center[0] + 0.2, 0.52, nBounds.center[2] - 0.02]}>
          {/* Digital bedside clock */}
          <group position={[-0.02, 0.024, 0.08]} rotation={[0, -0.22, 0]}>
            <RoundedBox args={[0.1, 0.044, 0.034]} radius={0.004} smoothness={1}>
              <meshStandardMaterial color="#16181e" roughness={0.45} />
            </RoundedBox>
            <mesh position={[0, 0.002, 0.018]}>
              <boxGeometry args={[0.072, 0.018, 0.002]} />
              <meshStandardMaterial color="#7dd3fc" emissive="#38bdf8" emissiveIntensity={1.25} />
            </mesh>
          </group>

          {/* Mini warm minimalist bedside lamp */}
          <group position={[0.03, 0, -0.04]}>
            <mesh position={[0, 0.01, 0]}>
              <cylinderGeometry args={[0.038, 0.042, 0.02, 12]} />
              <meshStandardMaterial color="#181a20" roughness={0.4} metalness={0.4} />
            </mesh>
            <mesh position={[0, 0.068, 0]}>
              <cylinderGeometry args={[0.032, 0.032, 0.095, 14]} />
              <meshStandardMaterial color="#fde68a" emissive="#f59e0b" emissiveIntensity={1.55} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.12, 0]}>
              <cylinderGeometry args={[0.036, 0.036, 0.012, 12]} />
              <meshStandardMaterial color="#b8bec9" roughness={0.35} metalness={0.6} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}

export default WardrobeAndNightstand;

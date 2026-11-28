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

// Matched directly to Cuarto.mp4 frame_013.png (bottom to top)
const CUBBY_ITEMS: readonly CubbyItemSpec[] = [
  { cubbyIndex: 0, type: 'luggage', colors: ['#581c24', '#181a20'] },
  { cubbyIndex: 1, type: 'shoes', colors: ['#181a20', '#272a34'] },
  { cubbyIndex: 2, type: 'shoes', colors: ['#111318', '#1f232c'] },
  { cubbyIndex: 3, type: 'folded-stack', colors: ['#1e293b', '#991b1b', '#334155', '#cbd5e1', '#1e222b'] },
  { cubbyIndex: 4, type: 'tray', colors: ['#262932', '#991b1b'] },
  { cubbyIndex: 5, type: 'folded-stack', colors: ['#eab308', '#ca8a04', '#d8dce3'] },
  { cubbyIndex: 6, type: 'bottles', colors: ['#f1f5f9', '#38bdf8', '#1e293b'] },
];

const TWIG_SPECS: readonly {
  pos: readonly [number, number, number];
  rot: readonly [number, number, number];
  height: number;
  rBot: number;
  rTop: number;
}[] = [
  // Primary stems
  { pos: [0, 0.25, 0], rot: [0.06, 0, -0.05], height: 0.26, rBot: 0.0045, rTop: 0.0018 },
  { pos: [-0.02, 0.26, -0.015], rot: [-0.26, 0.3, -0.18], height: 0.28, rBot: 0.0042, rTop: 0.0014 },
  { pos: [0.02, 0.25, 0.015], rot: [0.22, -0.2, 0.28], height: 0.25, rBot: 0.0038, rTop: 0.0014 },
  { pos: [0.01, 0.27, -0.02], rot: [-0.18, 0, 0.32], height: 0.26, rBot: 0.0038, rTop: 0.0012 },
  { pos: [-0.015, 0.24, 0.02], rot: [0.3, 0.1, -0.22], height: 0.23, rBot: 0.0035, rTop: 0.0012 },
  // Forked secondary sub-twigs
  { pos: [0.028, 0.32, -0.006], rot: [-0.12, 0, 0.48], height: 0.14, rBot: 0.0022, rTop: 0.0009 },
  { pos: [-0.032, 0.33, 0.012], rot: [0.18, 0, -0.44], height: 0.13, rBot: 0.0022, rTop: 0.0009 },
  { pos: [0.008, 0.34, 0.035], rot: [0.38, 0.1, 0.14], height: 0.12, rBot: 0.002, rTop: 0.0008 },
  { pos: [-0.012, 0.35, -0.038], rot: [-0.4, -0.1, -0.1], height: 0.12, rBot: 0.002, rTop: 0.0008 },
];

/**
 * Tall white sliding-door wardrobe with 7 open vertical storage cubbies on its bed-facing side,
 * paired with a white 4-legged 2-drawer nightstand holding a dark twig vase and book/coaster.
 */
export function WardrobeAndNightstand({
  castShadow = true,
  receiveShadow = true,
}: WardrobeAndNightstandProps) {
  const wardrobeHit = useLivingInteraction({ itemId: 'wardrobe' });
  const nightstandHit = useLivingInteraction({ itemId: 'bed' });

  const wBounds = ROOM_ZONES.wardrobe;
  const nBounds = ROOM_ZONES.nightstand;

  // Cylindrical-tapered dark vase matching frame_011.png
  const vaseGeometry = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.042, 0.0),
      new THREE.Vector2(0.046, 0.04),
      new THREE.Vector2(0.044, 0.11),
      new THREE.Vector2(0.03, 0.155),
      new THREE.Vector2(0.024, 0.185),
      new THREE.Vector2(0.027, 0.195),
      new THREE.Vector2(0.021, 0.195),
    ];
    return new THREE.LatheGeometry(pts, 24);
  }, []);

  useEffect(() => {
    return () => {
      vaseGeometry.dispose();
    };
  }, [vaseGeometry]);

  const wMinX = wBounds.min[0]; // -2.08
  const wMaxX = wBounds.max[0]; // -1.42
  const wDepth = wBounds.size[0]; // 0.66
  const wHeight = wBounds.size[1]; // 2.42
  const wMinZ = wBounds.min[2]; // -0.58
  const wMaxZ = wBounds.max[2]; // 0.64

  const cubbyWidth = 0.35; // Z: -0.58 to -0.23
  const doorBayWidth = wBounds.size[2] - cubbyWidth; // 0.87
  const cubbyCenterZ = wMinZ + cubbyWidth / 2;
  const doorBayCenterZ = wMinZ + cubbyWidth + doorBayWidth / 2;
  const dividerZ = wMinZ + cubbyWidth;

  const plinthH = 0.05;
  const boardT = 0.024;
  const innerBottomY = plinthH + boardT;
  const innerTopY = wHeight - boardT;

  // Bottom cubby (luggage) is taller (~0.52m), remaining 6 cubbies share the rest evenly
  const luggageHeight = 0.52;
  const upperCubbyStepY = (innerTopY - (innerBottomY + luggageHeight)) / 6;
  const shelfYLevels = useMemo(() => {
    const levels: number[] = [innerBottomY];
    levels.push(innerBottomY + luggageHeight);
    for (let i = 1; i < 6; i++) {
      levels.push(innerBottomY + luggageHeight + i * upperCubbyStepY);
    }
    return levels;
  }, [innerBottomY, luggageHeight, upperCubbyStepY]);

  const wardrobeEmissive = wardrobeHit.isHovered || wardrobeHit.isSelected ? '#312e81' : '#000000';
  const wardrobeEmissiveInt = wardrobeHit.isSelected ? 0.12 : wardrobeHit.isHovered ? 0.07 : 0;

  return (
    <group name="wardrobe-and-nightstand">
      {/* ==================== WARDROBE ==================== */}
      <group name="wardrobe" {...wardrobeHit.handlers}>
        {/* Recessed plinth */}
        <mesh
          position={[wBounds.center[0] - 0.015, plinthH / 2, wBounds.center[2]]}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        >
          <boxGeometry args={[wDepth - 0.04, plinthH, wBounds.size[2] - 0.01]} />
          <meshStandardMaterial color="#d8dce3" roughness={0.65} />
        </mesh>

        {/* Back panel */}
        <mesh
          position={[wMinX + 0.012, wHeight / 2, wBounds.center[2]]}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        >
          <boxGeometry args={[0.024, wHeight, wBounds.size[2]]} />
          <meshStandardMaterial color="#e6e8ee" roughness={0.55} />
        </mesh>

        {/* Top & Bottom carcass boards */}
        <mesh
          position={[wBounds.center[0], wHeight - boardT / 2, wBounds.center[2]]}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        >
          <boxGeometry args={[wDepth, boardT, wBounds.size[2]]} />
          <meshStandardMaterial
            color="#f1f2f5"
            roughness={0.48}
            emissive={wardrobeEmissive}
            emissiveIntensity={wardrobeEmissiveInt}
          />
        </mesh>
        <mesh
          position={[wBounds.center[0], plinthH + boardT / 2, wBounds.center[2]]}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        >
          <boxGeometry args={[wDepth, boardT, wBounds.size[2]]} />
          <meshStandardMaterial color="#f1f2f5" roughness={0.48} />
        </mesh>

        {/* Outer side walls + center divider */}
        {[wMaxZ - boardT / 2, dividerZ, wMinZ + boardT / 2].map((zPos, i) => (
          <mesh
            key={i}
            position={[wBounds.center[0], (wHeight + plinthH) / 2, zPos]}
            castShadow={castShadow}
            receiveShadow={receiveShadow}
          >
            <boxGeometry args={[wDepth, wHeight - plinthH, boardT]} />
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
          <mesh key={idx} position={[wMaxX - 0.032, trackY, doorBayCenterZ]}>
            <boxGeometry args={[0.056, 0.014, doorBayWidth - boardT]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.55} />
          </mesh>
        ))}

        {/* Two sliding doors on +Z bay (slightly staggered in X) */}
        <mesh
          position={[wMaxX - 0.018, (wHeight + plinthH) / 2, doorBayCenterZ + doorBayWidth * 0.245]}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        >
          <boxGeometry args={[0.024, wHeight - plinthH - boardT * 2 - 0.012, doorBayWidth * 0.505]} />
          <meshStandardMaterial
            color="#f4f5f8"
            roughness={0.44}
            emissive={wardrobeEmissive}
            emissiveIntensity={wardrobeEmissiveInt}
          />
        </mesh>
        <mesh
          position={[wMaxX - 0.044, (wHeight + plinthH) / 2, doorBayCenterZ - doorBayWidth * 0.245]}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        >
          <boxGeometry args={[0.024, wHeight - plinthH - boardT * 2 - 0.012, doorBayWidth * 0.505]} />
          <meshStandardMaterial
            color="#eceef2"
            roughness={0.46}
            emissive={wardrobeEmissive}
            emissiveIntensity={wardrobeEmissiveInt}
          />
        </mesh>

        {/* Brushed silver vertical edge trim & recessed handle strips */}
        {[
          [wMaxX - 0.005, doorBayCenterZ + doorBayWidth * 0.49],
          [wMaxX - 0.005, doorBayCenterZ],
          [wMaxX - 0.031, doorBayCenterZ - doorBayWidth * 0.49],
        ].map(([xPos, zPos], idx) => (
          <mesh key={idx} position={[xPos, (wHeight + plinthH) / 2, zPos]}>
            <boxGeometry args={[0.006, wHeight - plinthH - boardT * 2, 0.012]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.6} />
          </mesh>
        ))}

        {/* 6 Horizontal open cubby shelf dividers -> 7 stocked cubbies */}
        {shelfYLevels.slice(1).map((shelfY, idx) => (
          <mesh
            key={idx}
            position={[wBounds.center[0], shelfY, cubbyCenterZ]}
            castShadow={castShadow}
            receiveShadow={receiveShadow}
          >
            <boxGeometry args={[wDepth - 0.03, 0.02, cubbyWidth - boardT]} />
            <meshStandardMaterial color="#ebedf2" roughness={0.5} />
          </mesh>
        ))}

        {/* Stocked 7 cubbies matching frame_013.png */}
        {CUBBY_ITEMS.map((item) => {
          const baseY = shelfYLevels[item.cubbyIndex] + 0.01;
          const xCenter = wBounds.center[0] + 0.03;

          if (item.type === 'luggage') {
            return (
              <group key={item.cubbyIndex} position={[xCenter + 0.02, baseY, cubbyCenterZ]}>
                <RoundedBox
                  args={[0.24, 0.42, 0.2]}
                  radius={0.02}
                  smoothness={3}
                  position={[0, 0.22, 0]}
                  castShadow={castShadow}
                  receiveShadow={receiveShadow}
                >
                  <meshStandardMaterial color={item.colors[0]} roughness={0.45} metalness={0.15} />
                </RoundedBox>
                {/* Retractable handle bar */}
                <mesh position={[0, 0.45, 0]} castShadow={castShadow}>
                  <boxGeometry args={[0.02, 0.04, 0.1]} />
                  <meshStandardMaterial color={item.colors[1]} roughness={0.4} metalness={0.5} />
                </mesh>
              </group>
            );
          }

          if (item.type === 'shoes') {
            return (
              <group key={item.cubbyIndex} position={[xCenter + 0.03, baseY, cubbyCenterZ]}>
                {item.colors.map((col, idx) => (
                  <group key={idx} position={[0, 0.028, idx === 0 ? -0.065 : 0.065]}>
                    <RoundedBox args={[0.22, 0.056, 0.092]} radius={0.018} smoothness={3} castShadow={castShadow}>
                      <meshStandardMaterial color={col} roughness={0.7} />
                    </RoundedBox>
                    <mesh position={[0, -0.022, 0]}>
                      <boxGeometry args={[0.225, 0.014, 0.094]} />
                      <meshStandardMaterial color="#d4d8df" roughness={0.6} />
                    </mesh>
                  </group>
                ))}
              </group>
            );
          }

          if (item.type === 'folded-stack') {
            return (
              <group key={item.cubbyIndex} position={[xCenter + 0.01, baseY, cubbyCenterZ]}>
                {item.colors.map((col, idx) => (
                  <RoundedBox
                    key={idx}
                    args={[0.26, 0.032, 0.24]}
                    radius={0.01}
                    smoothness={3}
                    position={[0.02, 0.016 + idx * 0.034, 0]}
                    rotation={[0, (idx - 1) * 0.025, 0]}
                    castShadow={castShadow}
                    receiveShadow={receiveShadow}
                  >
                    <meshStandardMaterial color={col} roughness={0.85} />
                  </RoundedBox>
                ))}
              </group>
            );
          }

          if (item.type === 'tray') {
            return (
              <group key={item.cubbyIndex} position={[xCenter + 0.03, baseY, cubbyCenterZ]}>
                <RoundedBox args={[0.26, 0.045, 0.23]} radius={0.008} smoothness={2} position={[0, 0.022, 0]} castShadow={castShadow}>
                  <meshStandardMaterial color={item.colors[0]} roughness={0.7} />
                </RoundedBox>
                <RoundedBox args={[0.21, 0.026, 0.18]} radius={0.008} smoothness={2} position={[0.01, 0.056, 0]} castShadow={castShadow}>
                  <meshStandardMaterial color={item.colors[1]} roughness={0.8} />
                </RoundedBox>
              </group>
            );
          }

          // Top cubby bottles / accessories
          return (
            <group key={item.cubbyIndex} position={[xCenter + 0.04, baseY, cubbyCenterZ]}>
              <mesh position={[0.02, 0.075, -0.06]} castShadow={castShadow}>
                <cylinderGeometry args={[0.034, 0.034, 0.15, 16]} />
                <meshStandardMaterial color={item.colors[0]} roughness={0.4} />
              </mesh>
              <mesh position={[0.04, 0.06, 0.03]} castShadow={castShadow}>
                <cylinderGeometry args={[0.028, 0.028, 0.12, 16]} />
                <meshStandardMaterial color={item.colors[1]} roughness={0.4} />
              </mesh>
              <RoundedBox args={[0.14, 0.11, 0.11]} radius={0.008} smoothness={2} position={[-0.05, 0.055, 0.04]} castShadow={castShadow}>
                <meshStandardMaterial color={item.colors[2]} roughness={0.65} />
              </RoundedBox>
            </group>
          );
        })}
      </group>

      {/* ==================== NIGHTSTAND (4-legged white 2-drawer) ==================== */}
      <group name="nightstand" {...nightstandHit.handlers}>
        {/* 4 slim white corner legs creating open floor gap as in frame_011.png */}
        {[
          [nBounds.min[0] + 0.035, 0.055, nBounds.min[2] + 0.035],
          [nBounds.min[0] + 0.035, 0.055, nBounds.max[2] - 0.035],
          [nBounds.max[0] - 0.035, 0.055, nBounds.min[2] + 0.035],
          [nBounds.max[0] - 0.035, 0.055, nBounds.max[2] - 0.035],
        ].map(([lx, ly, lz], idx) => (
          <mesh key={idx} position={[lx, ly, lz]} castShadow={castShadow} receiveShadow={receiveShadow}>
            <boxGeometry args={[0.028, 0.11, 0.028]} />
            <meshStandardMaterial color="#eceef2" roughness={0.48} />
          </mesh>
        ))}

        {/* Main matte-white 2-drawer carcass (Y: 0.11 .. 0.52) */}
        <RoundedBox
          args={[nBounds.size[0] - 0.02, 0.41, nBounds.size[2]]}
          radius={0.008}
          smoothness={2}
          position={[nBounds.center[0] - 0.01, 0.315, nBounds.center[2]]}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        >
          <meshStandardMaterial color="#f1f2f5" roughness={0.45} metalness={0.03} />
        </RoundedBox>

        {/* Two horizontal handleless drawer fronts on +X face */}
        {[0.215, 0.41].map((drawerY, idx) => (
          <group key={idx} position={[nBounds.max[0] - 0.006, drawerY, nBounds.center[2]]}>
            <RoundedBox
              args={[0.022, 0.175, nBounds.size[2] - 0.024]}
              radius={0.005}
              smoothness={2}
              castShadow={castShadow}
              receiveShadow={receiveShadow}
            >
              <meshStandardMaterial color="#f6f7fa" roughness={0.42} />
            </RoundedBox>
            {/* Dark recessed finger-pull shadow gap along top of drawer */}
            <mesh position={[-0.005, 0.09, 0]}>
              <boxGeometry args={[0.014, 0.012, nBounds.size[2] - 0.02]} />
              <meshStandardMaterial color="#1f2229" roughness={0.8} />
            </mesh>
          </group>
        ))}

        {/* Dark matte vase with multi-branched dried twigs (bed side: -Z of nightstand) */}
        <group position={[nBounds.center[0] - 0.06, 0.52, nBounds.center[2] - 0.11]}>
          <mesh geometry={vaseGeometry} castShadow={castShadow} receiveShadow={receiveShadow}>
            <meshStandardMaterial color="#181a1f" roughness={0.54} metalness={0.1} />
          </mesh>
          {TWIG_SPECS.map((twig, idx) => (
            <mesh key={idx} position={twig.pos} rotation={twig.rot} castShadow={castShadow}>
              <cylinderGeometry args={[twig.rTop, twig.rBot, twig.height, 6]} />
              <meshStandardMaterial color="#2b211c" roughness={0.9} />
            </mesh>
          ))}
        </group>

        {/* White hardcover book + dark sculptural accent & coaster on nightstand top */}
        <group position={[nBounds.center[0] + 0.06, 0.52, nBounds.center[2] + 0.1]} rotation={[0, 0.12, 0]}>
          <RoundedBox
            args={[0.14, 0.022, 0.19]}
            radius={0.003}
            smoothness={2}
            position={[0, 0.011, 0]}
            castShadow={castShadow}
            receiveShadow={receiveShadow}
          >
            <meshStandardMaterial color="#e8eaef" roughness={0.62} />
          </RoundedBox>
          {/* Dark matte coaster / sculptural decor */}
          <mesh position={[-0.02, 0.026, -0.03]} castShadow={castShadow}>
            <cylinderGeometry args={[0.032, 0.036, 0.008, 20]} />
            <meshStandardMaterial color="#1b1d23" roughness={0.58} />
          </mesh>
          <mesh position={[-0.02, 0.05, -0.03]} castShadow={castShadow}>
            <sphereGeometry args={[0.022, 16, 16]} />
            <meshStandardMaterial color="#181a20" roughness={0.45} />
          </mesh>
          <mesh position={[0.02, 0.026, 0.04]} castShadow={castShadow}>
            <cylinderGeometry args={[0.022, 0.022, 0.01, 18]} />
            <meshStandardMaterial color="#d8dce3" roughness={0.5} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export default WardrobeAndNightstand;

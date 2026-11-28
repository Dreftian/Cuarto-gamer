import * as THREE from 'three';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { useRoomStore } from '../../state/roomStore';
import { setShiftedHsl, useDeskItemHandlers } from './deskInteraction';

export interface DisplayShelfProps {
  /** Optional override for internal LEDs (defaults to roomStore.shelfLeds). */
  shelfLeds?: boolean;
}

const SHELF_RADIUS = 0.455;
const CORNER_X = 1.98;
const CORNER_Z = -2.73;

/**
 * Solid extruded quarter-circle slab in XZ (centered at corner 0,0, spanning -X and +Z).
 */
function createQuarterRoundSlab(radius: number, thickness: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(-radius, 0);
  shape.absarc(0, 0, radius, Math.PI, Math.PI * 1.5, false);
  shape.lineTo(0, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 28,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/**
 * Sculpted flat dragon wing silhouette with teal inner membrane and orange rim bones.
 */
function createDragonWingGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(0.055, 0.085);
  s.lineTo(0.145, 0.145); // Wing tip
  s.lineTo(0.125, 0.06);
  s.lineTo(0.145, 0.01);
  s.quadraticCurveTo(0.09, -0.025, 0.055, -0.005);
  s.quadraticCurveTo(0.03, -0.03, 0, -0.015);
  s.closePath();

  return new THREE.ExtrudeGeometry(s, {
    depth: 0.006,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 2,
  });
}

/**
 * Tier 1 (Top): High-detail Charizard-style Winged Dragon Figure.
 */
function WingedDragonFigure() {
  const dragon = useDeskItemHandlers('shelf-dragon');
  const hl = dragon.isHighlighted ? 0.24 : 0;
  const wingGeo = useMemo(() => createDragonWingGeometry(), []);

  return (
    <group
      position={[-0.21, 0.01, 0.21]}
      rotation={[0, -Math.PI * 0.25, 0]}
      scale={dragon.isHighlighted ? 1.07 : 1}
      {...dragon.bind}
    >
      <mesh position={[0, 0.008, 0]} castShadow>
        <cylinderGeometry args={[0.095, 0.1, 0.016, 24]} />
        <meshStandardMaterial color="#181a20" roughness={0.42} metalness={0.4} />
      </mesh>
      {/* Plump sculpted orange torso & cream belly */}
      <mesh position={[0, 0.115, 0]} rotation={[0.14, 0, 0]} castShadow>
        <capsuleGeometry args={[0.048, 0.072, 12, 20]} />
        <meshStandardMaterial color="#f97316" roughness={0.4} emissive="#f97316" emissiveIntensity={hl} />
      </mesh>
      <mesh position={[0, 0.108, 0.034]} rotation={[0.14, 0, 0]}>
        <capsuleGeometry args={[0.034, 0.058, 10, 18]} />
        <meshStandardMaterial color="#fef08a" roughness={0.52} />
      </mesh>
      {/* Long neck & fierce horned snout */}
      <mesh position={[0, 0.205, 0.012]} rotation={[-0.18, 0, 0]} castShadow>
        <cylinderGeometry args={[0.02, 0.032, 0.085, 16]} />
        <meshStandardMaterial color="#f97316" roughness={0.4} />
      </mesh>
      <RoundedBox args={[0.044, 0.036, 0.072]} radius={0.01} smoothness={3} position={[0, 0.25, 0.034]} castShadow>
        <meshStandardMaterial color="#f97316" roughness={0.4} />
      </RoundedBox>
      {/* Eyes & swept horns */}
      {[-0.018, 0.018].map((ex, idx) => (
        <mesh key={`eye-${idx}`} position={[ex, 0.258, 0.056]}>
          <sphereGeometry args={[0.0055, 8, 8]} />
          <meshStandardMaterial color="#ecfeff" emissive="#38bdf8" emissiveIntensity={0.6} />
        </mesh>
      ))}
      {[-0.016, 0.016].map((hx, idx) => (
        <mesh key={idx} position={[hx, 0.276, 0.002]} rotation={[-0.62, 0, idx === 0 ? 0.22 : -0.22]}>
          <coneGeometry args={[0.007, 0.044, 10]} />
          <meshStandardMaterial color="#fb923c" roughness={0.4} />
        </mesh>
      ))}
      {/* Broad sculpted wings (teal-blue inner membrane + orange leading bone) */}
      {[-1, 1].map((side, idx) => (
        <group
          key={idx}
          position={[side * 0.028, 0.17, -0.022]}
          rotation={[0.08, side * -0.22, 0]}
          scale={[side, 1, 1]}
        >
          <mesh geometry={wingGeo} castShadow>
            <meshStandardMaterial color="#0d9488" roughness={0.36} />
          </mesh>
          <mesh position={[0.068, 0.072, 0.003]} rotation={[0, 0, 0.88]}>
            <cylinderGeometry args={[0.006, 0.008, 0.17, 10]} />
            <meshStandardMaterial color="#f97316" roughness={0.4} />
          </mesh>
        </group>
      ))}
      {/* Forearms, muscular thighs & claws */}
      {[-0.048, 0.048].map((ax, idx) => (
        <mesh key={`arm-${idx}`} position={[ax, 0.155, 0.03]} rotation={[0.6, 0, idx === 0 ? 0.35 : -0.35]} castShadow>
          <capsuleGeometry args={[0.012, 0.04, 6, 10]} />
          <meshStandardMaterial color="#f97316" roughness={0.42} />
        </mesh>
      ))}
      {[-0.038, 0.038].map((lx, idx) => (
        <mesh key={`leg-${idx}`} position={[lx, 0.052, 0.012]} castShadow>
          <capsuleGeometry args={[0.019, 0.044, 8, 12]} />
          <meshStandardMaterial color="#ea580c" roughness={0.45} />
        </mesh>
      ))}
      {/* Sweeping tail with glowing layered flame */}
      <mesh position={[0, 0.072, -0.076]} rotation={[1.12, 0, 0]} castShadow>
        <coneGeometry args={[0.022, 0.125, 14]} />
        <meshStandardMaterial color="#f97316" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.125, -0.13]}>
        <coneGeometry args={[0.018, 0.046, 10]} />
        <meshStandardMaterial color="#f97316" emissive="#fb923c" emissiveIntensity={1.25} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.128, -0.128]}>
        <coneGeometry args={[0.01, 0.032, 10]} />
        <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={1.4} toneMapped={false} />
      </mesh>
    </group>
  );
}

/**
 * Tier 2: High-detail Goku Martial Arts Figure.
 */
function GokuFigure() {
  const goku = useDeskItemHandlers('shelf-goku');
  const hl = goku.isHighlighted ? 0.24 : 0;

  return (
    <group
      position={[-0.21, 0.01, 0.21]}
      rotation={[0, -Math.PI * 0.25, 0]}
      scale={goku.isHighlighted ? 1.07 : 1}
      {...goku.bind}
    >
      <mesh position={[0, 0.008, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.095, 0.016, 24]} />
        <meshStandardMaterial color="#181a20" roughness={0.42} metalness={0.4} />
      </mesh>
      {/* Dynamic wide stance legs + blue boots */}
      {[-0.036, 0.036].map((lx, idx) => (
        <group key={idx} position={[lx, 0.078, 0]} rotation={[0, 0, idx === 0 ? -0.14 : 0.14]}>
          <mesh castShadow>
            <capsuleGeometry args={[0.02, 0.092, 8, 14]} />
            <meshStandardMaterial color="#ea580c" roughness={0.48} emissive="#ea580c" emissiveIntensity={hl} />
          </mesh>
          <RoundedBox args={[0.034, 0.042, 0.052]} radius={0.008} smoothness={2} position={[0, -0.048, 0.008]}>
            <meshStandardMaterial color="#1d4ed8" roughness={0.45} />
          </RoundedBox>
        </group>
      ))}
      {/* Sculpted Orange Gi torso + blue sash + undershirt */}
      <RoundedBox args={[0.092, 0.115, 0.052]} radius={0.014} smoothness={3} position={[0, 0.18, 0]} castShadow>
        <meshStandardMaterial color="#f97316" roughness={0.46} emissive="#f97316" emissiveIntensity={hl} />
      </RoundedBox>
      <RoundedBox args={[0.098, 0.024, 0.056]} radius={0.006} smoothness={2} position={[0, 0.132, 0]}>
        <meshStandardMaterial color="#1d4ed8" roughness={0.48} />
      </RoundedBox>
      {/* Hanging sash tails */}
      {[-0.018, 0.01].map((tx, idx) => (
        <mesh key={idx} position={[tx, 0.105, 0.028]} rotation={[0.15, 0, idx === 0 ? 0.12 : -0.15]}>
          <boxGeometry args={[0.014, 0.046, 0.006]} />
          <meshStandardMaterial color="#1d4ed8" roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 0.215, 0.008]}>
        <boxGeometry args={[0.052, 0.036, 0.044]} />
        <meshStandardMaterial color="#1d4ed8" roughness={0.5} />
      </mesh>
      {/* Muscular arms + blue wristbands + fists */}
      {[-0.062, 0.062].map((ax, idx) => (
        <group key={idx} position={[ax, 0.185, 0.014]} rotation={[0.45, 0, idx === 0 ? 0.32 : -0.32]}>
          <mesh castShadow>
            <capsuleGeometry args={[0.016, 0.064, 8, 12]} />
            <meshStandardMaterial color="#f5c6a5" roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.028, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.024, 12]} />
            <meshStandardMaterial color="#1d4ed8" roughness={0.48} />
          </mesh>
          <mesh position={[0, -0.046, 0]}>
            <sphereGeometry args={[0.017, 10, 10]} />
            <meshStandardMaterial color="#f5c6a5" roughness={0.5} />
          </mesh>
        </group>
      ))}
      {/* Head & multi-clustered spiky black Saiyan hair */}
      <mesh position={[0, 0.27, 0]} castShadow>
        <sphereGeometry args={[0.033, 18, 16]} />
        <meshStandardMaterial color="#f5c6a5" roughness={0.5} />
      </mesh>
      {[
        [0, 0.316, -0.004, 0.08, 0, 0.02],
        [-0.032, 0.305, -0.004, 0, 0.62, 0.019],
        [0.032, 0.305, -0.004, 0, -0.62, 0.019],
        [-0.04, 0.282, -0.012, -0.25, 0.95, 0.018],
        [0.04, 0.282, -0.012, -0.25, -0.95, 0.018],
        [-0.026, 0.282, -0.026, -0.55, 0.65, 0.018],
        [0.026, 0.282, -0.026, -0.55, -0.65, 0.018],
        [0, 0.302, -0.03, -0.78, 0, 0.02],
      ].map(([x, y, z, rx, rz, rad], idx) => (
        <mesh key={idx} position={[x, y, z]} rotation={[rx, 0, rz]} castShadow>
          <coneGeometry args={[rad, 0.064, 8]} />
          <meshStandardMaterial color="#0b0c10" roughness={0.55} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Tier 3: High-detail Iron Man Metallic Armor Figure.
 */
function IronManFigure() {
  const iron = useDeskItemHandlers('shelf-ironman');
  const hl = iron.isHighlighted ? 0.28 : 0;

  return (
    <group
      position={[-0.21, 0.01, 0.21]}
      rotation={[0, -Math.PI * 0.25, 0]}
      scale={iron.isHighlighted ? 1.07 : 1}
      {...iron.bind}
    >
      <mesh position={[0, 0.008, 0]} castShadow>
        <cylinderGeometry args={[0.088, 0.094, 0.016, 24]} />
        <meshStandardMaterial color="#181a20" roughness={0.42} metalness={0.4} />
      </mesh>
      {[-0.026, 0.026].map((lx, idx) => (
        <group key={idx} position={[lx, 0.088, 0]}>
          <mesh castShadow>
            <capsuleGeometry args={[0.018, 0.11, 8, 14]} />
            <meshStandardMaterial color="#b91c1c" roughness={0.18} metalness={0.86} emissive="#b91c1c" emissiveIntensity={hl} />
          </mesh>
          <mesh position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.038, 14]} />
            <meshStandardMaterial color="#eab308" roughness={0.18} metalness={0.9} />
          </mesh>
          <RoundedBox args={[0.028, 0.02, 0.048]} radius={0.005} smoothness={2} position={[0, -0.068, 0.006]}>
            <meshStandardMaterial color="#b91c1c" roughness={0.18} metalness={0.86} />
          </RoundedBox>
        </group>
      ))}
      {/* Sculpted Crimson & Gold Chest Armor */}
      <RoundedBox args={[0.09, 0.11, 0.052]} radius={0.012} smoothness={3} position={[0, 0.198, 0]} castShadow>
        <meshStandardMaterial color="#b91c1c" roughness={0.18} metalness={0.86} emissive="#dc2626" emissiveIntensity={hl} />
      </RoundedBox>
      {/* Gold abdominal rib plates */}
      <mesh position={[0, 0.16, 0.024]}>
        <boxGeometry args={[0.054, 0.032, 0.008]} />
        <meshStandardMaterial color="#eab308" roughness={0.18} metalness={0.9} />
      </mesh>
      {/* Gold shoulder pauldrons & glowing palm repulsors */}
      {[-0.06, 0.06].map((ax, idx) => (
        <group key={idx} position={[ax, 0.2, 0.005]} rotation={[0.15, 0, idx === 0 ? 0.2 : -0.2]}>
          <mesh position={[0, 0.034, 0]} castShadow>
            <sphereGeometry args={[0.022, 14, 14]} />
            <meshStandardMaterial color="#eab308" roughness={0.18} metalness={0.9} />
          </mesh>
          <mesh position={[0, -0.02, 0]} castShadow>
            <capsuleGeometry args={[0.015, 0.075, 8, 12]} />
            <meshStandardMaterial color="#b91c1c" roughness={0.2} metalness={0.85} />
          </mesh>
          <mesh position={[0, -0.064, 0.008]}>
            <sphereGeometry args={[0.009, 8, 8]} />
            <meshStandardMaterial color="#a5f3fc" emissive="#00f0ff" emissiveIntensity={1.6} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* Glowing Cyan Chest Arc Reactor */}
      <mesh position={[0, 0.214, 0.027]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.013, 0.013, 0.004, 18]} />
        <meshStandardMaterial color="#67e8f9" emissive="#00f0ff" emissiveIntensity={1.9} toneMapped={false} />
      </mesh>
      {/* Helmet & Gold Faceplate */}
      <mesh position={[0, 0.28, 0]} castShadow>
        <sphereGeometry args={[0.031, 18, 16]} />
        <meshStandardMaterial color="#b91c1c" roughness={0.18} metalness={0.86} />
      </mesh>
      <RoundedBox args={[0.036, 0.042, 0.02]} radius={0.006} smoothness={2} position={[0, 0.278, 0.021]}>
        <meshStandardMaterial color="#eab308" roughness={0.18} metalness={0.9} />
      </RoundedBox>
      {[-0.009, 0.009].map((ex, idx) => (
        <mesh key={idx} position={[ex, 0.284, 0.032]}>
          <boxGeometry args={[0.011, 0.0035, 0.002]} />
          <meshStandardMaterial color="#a5f3fc" emissive="#00f0ff" emissiveIntensity={1.8} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Tier 4: High-detail Gundam / Mecha Model with shield, beam sword & backpack wings.
 */
function GundamFigure() {
  const gundam = useDeskItemHandlers('shelf-gundam');
  const hl = gundam.isHighlighted ? 0.22 : 0;

  return (
    <group
      position={[-0.21, 0.01, 0.21]}
      rotation={[0, -Math.PI * 0.25, 0]}
      scale={gundam.isHighlighted ? 1.07 : 1}
      {...gundam.bind}
    >
      <mesh position={[0, 0.008, 0]} castShadow>
        <cylinderGeometry args={[0.088, 0.094, 0.016, 24]} />
        <meshStandardMaterial color="#181a20" roughness={0.42} metalness={0.4} />
      </mesh>
      {/* Dynamic Mecha Legs + Red Feet */}
      {[-0.032, 0.032].map((lx, idx) => (
        <group key={idx} position={[lx, 0.088, 0]} rotation={[0, 0, idx === 0 ? -0.1 : 0.1]}>
          <RoundedBox args={[0.034, 0.132, 0.04]} radius={0.005} smoothness={2} castShadow>
            <meshStandardMaterial color="#f8fafc" roughness={0.3} metalness={0.18} emissive="#38bdf8" emissiveIntensity={hl} />
          </RoundedBox>
          <mesh position={[0, 0.012, 0.022]}>
            <boxGeometry args={[0.022, 0.026, 0.008]} />
            <meshStandardMaterial color="#1d4ed8" roughness={0.32} />
          </mesh>
          <RoundedBox args={[0.038, 0.024, 0.058]} radius={0.004} smoothness={2} position={[0, -0.068, 0.008]}>
            <meshStandardMaterial color="#dc2626" roughness={0.35} />
          </RoundedBox>
        </group>
      ))}
      {/* Skirt armor & Cobalt-Blue Chest + Yellow Vents */}
      <RoundedBox args={[0.086, 0.038, 0.052]} radius={0.004} smoothness={2} position={[0, 0.155, 0]} castShadow>
        <meshStandardMaterial color="#f8fafc" roughness={0.32} />
      </RoundedBox>
      <mesh position={[0, 0.16, 0.027]}>
        <boxGeometry args={[0.022, 0.034, 0.008]} />
        <meshStandardMaterial color="#dc2626" roughness={0.35} />
      </mesh>
      <RoundedBox args={[0.092, 0.068, 0.054]} radius={0.006} smoothness={2} position={[0, 0.205, 0]} castShadow>
        <meshStandardMaterial color="#1d4ed8" roughness={0.3} metalness={0.25} />
      </RoundedBox>
      {[-0.026, 0.026].map((vx, idx) => (
        <mesh key={idx} position={[vx, 0.208, 0.028]}>
          <boxGeometry args={[0.02, 0.016, 0.004]} />
          <meshStandardMaterial color="#facc15" roughness={0.3} />
        </mesh>
      ))}
      {/* Backpack Wing Thrusters */}
      {[-0.055, 0.055].map((wx, idx) => (
        <mesh
          key={idx}
          position={[wx, 0.245, -0.042]}
          rotation={[0.2, 0, idx === 0 ? 0.55 : -0.55]}
          castShadow
        >
          <boxGeometry args={[0.09, 0.028, 0.008]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.32} />
        </mesh>
      ))}
      {/* Shoulder Pauldrons & Arms */}
      {[-0.066, 0.066].map((ax, idx) => (
        <group key={idx} position={[ax, 0.205, 0]}>
          <RoundedBox args={[0.044, 0.04, 0.048]} radius={0.005} smoothness={2} position={[0, 0.028, 0]} castShadow>
            <meshStandardMaterial color="#f8fafc" roughness={0.3} />
          </RoundedBox>
          <mesh position={[0, -0.022, 0.008]} castShadow>
            <boxGeometry args={[0.028, 0.075, 0.03]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.32} />
          </mesh>
        </group>
      ))}
      {/* Detailed Red/White/Blue Shield + Beam Sword */}
      <group position={[-0.096, 0.19, 0.015]} rotation={[0, -0.25, 0]}>
        <RoundedBox args={[0.012, 0.14, 0.068]} radius={0.004} smoothness={2} castShadow>
          <meshStandardMaterial color="#dc2626" roughness={0.35} />
        </RoundedBox>
        <mesh position={[-0.007, 0, 0]}>
          <boxGeometry args={[0.003, 0.125, 0.052]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.32} />
        </mesh>
      </group>
      <mesh position={[0.078, 0.175, 0.068]} rotation={[1.1, 0, -0.2]}>
        <cylinderGeometry args={[0.0035, 0.0035, 0.14, 10]} />
        <meshStandardMaterial color="#f472b6" emissive="#ff2d95" emissiveIntensity={1.35} toneMapped={false} />
      </mesh>
      {/* Helmet & Golden V-Fin */}
      <RoundedBox args={[0.046, 0.046, 0.048]} radius={0.006} smoothness={2} position={[0, 0.268, 0]} castShadow>
        <meshStandardMaterial color="#f8fafc" roughness={0.3} />
      </RoundedBox>
      <mesh position={[0, 0.266, 0.025]}>
        <boxGeometry args={[0.03, 0.01, 0.003]} />
        <meshStandardMaterial color="#67e8f9" emissive="#00f0ff" emissiveIntensity={1.6} toneMapped={false} />
      </mesh>
      {[-0.022, 0.022].map((vx, idx) => (
        <mesh key={idx} position={[vx, 0.296, 0.026]} rotation={[0, 0, idx === 0 ? 0.52 : -0.52]}>
          <boxGeometry args={[0.044, 0.007, 0.004]} />
          <meshStandardMaterial color="#facc15" roughness={0.28} metalness={0.55} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Tier 5 (Bottom): 4 Detailed Funko Pop Window Boxes with stylized chibi figures inside.
 */
function BoxedCollectibles() {
  const boxes = useDeskItemHandlers('shelf-boxes');
  const hl = boxes.isHighlighted ? 0.2 : 0;

  const stack = [
    { pos: [-0.25, 0.064, 0.145] as [number, number, number], rot: -0.26, box: '#1e1b4b', accent: '#38bdf8', fig: '#f97316' },
    { pos: [-0.25, 0.192, 0.145] as [number, number, number], rot: -0.22, box: '#3b0764', accent: '#f472b6', fig: '#22d3ee' },
    { pos: [-0.135, 0.064, 0.265] as [number, number, number], rot: -0.78, box: '#172554', accent: '#facc15', fig: '#ef4444' },
    { pos: [-0.135, 0.192, 0.265] as [number, number, number], rot: -0.72, box: '#1e293b', accent: '#22d3ee', fig: '#a855f7' },
  ];

  return (
    <group {...boxes.bind}>
      {stack.map((b, idx) => (
        <group key={idx} position={b.pos} rotation={[0, b.rot, 0]} scale={boxes.isHighlighted ? 1.04 : 1}>
          {/* Main collectible cardboard box */}
          <RoundedBox args={[0.098, 0.124, 0.076]} radius={0.003} smoothness={2} castShadow receiveShadow>
            <meshStandardMaterial
              color={b.box}
              roughness={0.38}
              metalness={0.16}
              emissive={b.accent}
              emissiveIntensity={hl}
            />
          </RoundedBox>
          {/* Crisp white top POP header band */}
          <mesh position={[0, 0.05, 0.039]}>
            <planeGeometry args={[0.088, 0.016]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.4} />
          </mesh>
          <mesh position={[-0.025, 0.05, 0.0395]}>
            <planeGeometry args={[0.026, 0.01]} />
            <meshStandardMaterial color={b.accent} roughness={0.35} />
          </mesh>
          {/* Recessed dark window alcove */}
          <mesh position={[0, -0.005, 0.0385]}>
            <planeGeometry args={[0.074, 0.084]} />
            <meshStandardMaterial color="#0b101d" roughness={0.2} metalness={0.35} />
          </mesh>
          {/* Stylized chibi vinyl figure visible inside window */}
          <group position={[0, -0.012, 0.0395]}>
            <RoundedBox args={[0.036, 0.03, 0.006]} radius={0.006} smoothness={2} position={[0, 0.016, 0]}>
              <meshStandardMaterial color={b.fig} roughness={0.42} />
            </RoundedBox>
            <mesh position={[0, -0.014, 0]}>
              <boxGeometry args={[0.022, 0.024, 0.005]} />
              <meshStandardMaterial color={b.accent} roughness={0.45} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

/**
 * Curved 5-tier quarter-round corner display shelf in the back-right corner
 * with recessed overhead spot, cyan/purple internal LEDs, and 5 interactive collectible tiers.
 */
export function DisplayShelf({ shelfLeds: shelfLedsProp }: DisplayShelfProps) {
  const storeShelfLeds = useRoomStore((s) => s.shelfLeds);
  const shelfLeds = shelfLedsProp ?? storeShelfLeds;
  const lightingPreset = useRoomStore((s) => s.lightingPreset);
  const rgbHueShift = useRoomStore((s) => s.rgbHueShift);

  const cyanStripRef = useRef<THREE.MeshStandardMaterial>(null);
  const purpleStripRef = useRef<THREE.MeshStandardMaterial>(null);
  const cyanLightRef = useRef<THREE.PointLight>(null);
  const purpleLightRef = useRef<THREE.PointLight>(null);
  const tempColor = useMemo(() => new THREE.Color(), []);

  const shelfSlabGeo = useMemo(() => createQuarterRoundSlab(SHELF_RADIUS, 0.022), []);
  const capSlabGeo = useMemo(() => createQuarterRoundSlab(SHELF_RADIUS + 0.008, 0.045), []);

  useFrame(({ clock }) => {
    if (!shelfLeds) return;
    const t = clock.getElapsedTime();
    const dynamicShift = lightingPreset === 'rgb-party' ? rgbHueShift + t * 80 : rgbHueShift;

    if (cyanStripRef.current) {
      setShiftedHsl(tempColor, 0.51, dynamicShift, 0.95, 0.58);
      cyanStripRef.current.color.copy(tempColor);
      cyanStripRef.current.emissive.copy(tempColor);
      if (cyanLightRef.current) cyanLightRef.current.color.copy(tempColor);
    }
    if (purpleStripRef.current) {
      setShiftedHsl(tempColor, 0.78, dynamicShift, 0.92, 0.56);
      purpleStripRef.current.color.copy(tempColor);
      purpleStripRef.current.emissive.copy(tempColor);
      if (purpleLightRef.current) purpleLightRef.current.color.copy(tempColor);
    }
  });

  const tierBottoms = [0.065, 0.525, 0.985, 1.445, 1.905];

  return (
    <group position={[CORNER_X, 0, CORNER_Z]} name="display-shelf-group">
      {/* Bottom plinth & Top crown cap */}
      <mesh geometry={capSlabGeo} position={[0, 0.02, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#121318" roughness={0.38} metalness={0.3} />
      </mesh>
      <mesh geometry={capSlabGeo} position={[0, 2.33, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#121318" roughness={0.38} metalness={0.3} />
      </mesh>
      {/* Top recessed white/cyan puck spotlight matching frame_034 */}
      <mesh position={[-0.22, 2.326, 0.22]}>
        <cylinderGeometry args={[0.028, 0.028, 0.006, 18]} />
        <meshStandardMaterial
          color={shelfLeds ? '#e0f2fe' : '#262932'}
          emissive={shelfLeds ? '#67e8f9' : '#000000'}
          emissiveIntensity={shelfLeds ? 1.8 : 0}
          toneMapped={false}
        />
      </mesh>

      {/* Back solid walls */}
      <mesh position={[-0.008, 1.2, SHELF_RADIUS / 2]} castShadow receiveShadow>
        <boxGeometry args={[0.016, 2.32, SHELF_RADIUS]} />
        <meshStandardMaterial color="#101116" roughness={0.45} metalness={0.25} />
      </mesh>
      <mesh position={[-SHELF_RADIUS / 2, 1.2, 0.008]} castShadow receiveShadow>
        <boxGeometry args={[SHELF_RADIUS, 2.32, 0.016]} />
        <meshStandardMaterial color="#101116" roughness={0.45} metalness={0.25} />
      </mesh>

      {/* Two front curved-edge black vertical frame stiles */}
      <mesh position={[-SHELF_RADIUS + 0.012, 1.2, 0.018]} castShadow>
        <boxGeometry args={[0.024, 2.32, 0.028]} />
        <meshStandardMaterial color="#16181f" roughness={0.35} metalness={0.45} />
      </mesh>
      <mesh position={[-0.018, 1.2, SHELF_RADIUS - 0.012]} castShadow>
        <boxGeometry args={[0.028, 2.32, 0.024]} />
        <meshStandardMaterial color="#16181f" roughness={0.35} metalness={0.45} />
      </mesh>

      {/* 4 Intermediate Quarter-Round Shelf Decks */}
      {tierBottoms.slice(1).map((y, idx) => (
        <mesh key={idx} geometry={shelfSlabGeo} position={[0, y - 0.022, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#16181e" roughness={0.35} metalness={0.32} />
        </mesh>
      ))}

      {/* === INTERNAL CYAN (TOP) & PURPLE (LOWER) LED STRIPS === */}
      <mesh position={[-0.026, 1.88, 0.026]}>
        <boxGeometry args={[0.016, 0.88, 0.016]} />
        <meshStandardMaterial
          ref={cyanStripRef}
          color={shelfLeds ? '#00f0ff' : '#1b1d24'}
          emissive={shelfLeds ? '#00f0ff' : '#000000'}
          emissiveIntensity={shelfLeds ? 1.85 : 0}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[-0.026, 0.76, 0.026]}>
        <boxGeometry args={[0.016, 1.32, 0.016]} />
        <meshStandardMaterial
          ref={purpleStripRef}
          color={shelfLeds ? '#a855f7' : '#1b1d24'}
          emissive={shelfLeds ? '#a855f7' : '#000000'}
          emissiveIntensity={shelfLeds ? 1.8 : 0}
          toneMapped={false}
        />
      </mesh>

      {shelfLeds && (
        <>
          <pointLight
            ref={cyanLightRef}
            position={[-0.18, 2.1, 0.18]}
            color="#00f0ff"
            intensity={0.95}
            distance={1.45}
            decay={2}
          />
          <pointLight
            ref={purpleLightRef}
            position={[-0.18, 0.95, 0.18]}
            color="#a855f7"
            intensity={0.95}
            distance={1.65}
            decay={2}
          />
        </>
      )}

      {/* === 5 INTERACTIVE COLLECTIBLE TIERS === */}
      <group position={[0, tierBottoms[4], 0]}>
        <WingedDragonFigure />
      </group>
      <group position={[0, tierBottoms[3], 0]}>
        <GokuFigure />
      </group>
      <group position={[0, tierBottoms[2], 0]}>
        <IronManFigure />
      </group>
      <group position={[0, tierBottoms[1], 0]}>
        <GundamFigure />
      </group>
      <group position={[0, tierBottoms[0], 0]}>
        <BoxedCollectibles />
      </group>

      {/* === CURVED CLEAR GLASS ENCLOSURE (NON-BLOCKING RAYCAST) === */}
      <mesh position={[0, 1.19, 0]} raycast={() => null} renderOrder={3}>
        <cylinderGeometry
          args={[
            SHELF_RADIUS - 0.004,
            SHELF_RADIUS - 0.004,
            2.28,
            32,
            1,
            true,
            Math.PI * 1.5,
            Math.PI * 0.5,
          ]}
        />
        <meshPhysicalMaterial
          color="#d8ecff"
          transparent
          opacity={0.11}
          roughness={0.08}
          metalness={0.12}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

export default DisplayShelf;

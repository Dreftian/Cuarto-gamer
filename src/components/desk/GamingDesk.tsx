import * as THREE from 'three';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { useRoomStore } from '../../state/roomStore';
import { ROOM_ZONES } from '../../types/room';
import { getRoomTextures } from '../../textures/proceduralTextures';
import {
  createRoundedRectCurve,
  setShiftedHsl,
  useDeskItemHandlers,
} from './deskInteraction';

export interface GamingDeskProps {
  /** Optional override for monitor power state (defaults to roomStore.monitorsPower). */
  monitorsPower?: boolean;
}

const DESK_TOP_Y = 0.76;
const DESK_THICKNESS = 0.036;
const DESK_BOTTOM_Y = DESK_TOP_Y - DESK_THICKNESS;

/**
 * Slightly curved rectangular geometry in local XY plane (edges bend toward +Z).
 */
function createCurvedPanelGeometry(
  width: number,
  height: number,
  curveDepth: number,
  segments = 24,
): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(width, height, segments, 1);
  const pos = geo.attributes.position;
  const halfW = width / 2;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const norm = x / halfW;
    pos.setZ(i, norm * norm * curveDepth);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * White egg-shaped desktop speaker matching the stereo pair flanking the monitors.
 */
function EggSpeaker({
  position,
  rotationY,
}: {
  position: [number, number, number];
  rotationY: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.006, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.042, 0.046, 0.012, 24]} />
        <meshStandardMaterial color="#181a1f" roughness={0.8} metalness={0.1} />
      </mesh>
      <group position={[0, 0.082, 0]} rotation={[-0.14, 0, 0]}>
        <mesh scale={[0.056, 0.082, 0.062]} castShadow receiveShadow>
          <sphereGeometry args={[1, 28, 24]} />
          <meshStandardMaterial color="#f1f4f8" roughness={0.28} metalness={0.05} />
        </mesh>
        <mesh position={[0, -0.005, 0.056]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.036, 0.038, 0.012, 28]} />
          <meshStandardMaterial color="#111317" roughness={0.65} metalness={0.2} />
        </mesh>
        <mesh position={[0, -0.005, 0.062]}>
          <torusGeometry args={[0.036, 0.0022, 10, 28]} />
          <meshStandardMaterial color="#c9cfd8" roughness={0.3} metalness={0.7} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Left-wall gaming desk setup aligned to ROOM_ZONES.desk (X:[-2.08,-1.38], Z:[0.72,2.54]):
 * - White 5-drawer Alex unit at +Z (near door) + black tabletop + 2 slim white steel legs at -Z
 * - Warm red/coral under-desk baseboard LED wash
 * - Coca-Cola can at front-left corner, black headphones, twin white egg speakers
 * - Vertical 24" Discord monitor, 34" curved racing monitor, mini cyberpunk display
 * - RGB perimeter desk mat, 65% mechanical keyboard with orange Esc key, sculpted white/black mouse
 */
export function GamingDesk({ monitorsPower: monitorsPowerProp }: GamingDeskProps) {
  const storeMonitorsPower = useRoomStore((s) => s.monitorsPower);
  const monitorsPower = monitorsPowerProp ?? storeMonitorsPower;
  const lightingPreset = useRoomStore((s) => s.lightingPreset);
  const rgbHueShift = useRoomStore((s) => s.rgbHueShift);

  const textures = useMemo(() => getRoomTextures(), []);

  const mainMonitor = useDeskItemHandlers('main-monitor');
  const vertMonitor = useDeskItemHandlers('vertical-monitor');
  const miniMonitor = useDeskItemHandlers('mini-monitor');
  const kbMouse = useDeskItemHandlers('keyboard-mouse');
  const headphones = useDeskItemHandlers('headphones');
  const cocaCola = useDeskItemHandlers('coca-cola');

  const matRgbRef = useRef<THREE.MeshStandardMaterial>(null);
  const kbRgbRef = useRef<THREE.MeshStandardMaterial>(null);
  const mouseRgbRef = useRef<THREE.MeshStandardMaterial>(null);
  const underDeskLedRef = useRef<THREE.MeshStandardMaterial>(null);
  const tempColor = useMemo(() => new THREE.Color(), []);

  // Exact bounds from ROOM_ZONES.desk: X[-2.08, -1.36], Z[0.96, 2.72]
  const deskZMin = ROOM_ZONES.desk.min[2] + 0.005; // 0.965
  const deskZMax = ROOM_ZONES.desk.max[2] - 0.005; // 2.715
  const deskLength = deskZMax - deskZMin; // 1.75m
  const deskCenterZ = (deskZMin + deskZMax) / 2; // 1.84
  const deskCenterX = -1.72;
  const deskWidth = 0.71;

  const curvedScreenGeo = useMemo(() => createCurvedPanelGeometry(0.76, 0.34, 0.042, 28), []);
  const curvedBackGeo = useMemo(() => createCurvedPanelGeometry(0.785, 0.365, 0.042, 28), []);

  const matPerimeterGeo = useMemo(() => {
    const curve = createRoundedRectCurve(0.34, 0.82, 0.025);
    return new THREE.TubeGeometry(curve, 96, 0.0038, 8, true);
  }, []);

  // Keycap grid for 65% mechanical keyboard with distinctive orange Esc key at row 0, col 0
  const keycaps = useMemo(() => {
    const rows: Array<{ x: number; z: number; w: number; isEsc?: boolean }> = [];
    const rowOffsets = [-0.038, -0.019, 0.0, 0.019, 0.038];
    rowOffsets.forEach((rx, rIdx) => {
      if (rIdx === 4) {
        const bottomKeys = [
          { z: 0.13, w: 0.021 },
          { z: 0.106, w: 0.021 },
          { z: 0.082, w: 0.021 },
          { z: 0.012, w: 0.108 },
          { z: -0.056, w: 0.019 },
          { z: -0.078, w: 0.019 },
          { z: -0.102, w: 0.018 },
          { z: -0.122, w: 0.018 },
          { z: -0.142, w: 0.018 },
        ];
        bottomKeys.forEach((k) => rows.push({ x: rx, z: k.z, w: k.w }));
      } else {
        for (let c = 0; c < 15; c++) {
          const z = 0.133 - c * 0.019;
          rows.push({ x: rx, z, w: 0.0155, isEsc: rIdx === 0 && c === 0 });
        }
      }
    });
    return rows;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const partyBoost = lightingPreset === 'rgb-party' ? 95 : 18;
    const dynamicShift = rgbHueShift + t * partyBoost;

    if (matRgbRef.current) {
      setShiftedHsl(tempColor, 0.88, dynamicShift, 0.95, 0.56);
      matRgbRef.current.color.copy(tempColor);
      matRgbRef.current.emissive.copy(tempColor);
    }
    if (kbRgbRef.current) {
      setShiftedHsl(tempColor, 0.52, dynamicShift + 40, 0.95, 0.55);
      kbRgbRef.current.color.copy(tempColor);
      kbRgbRef.current.emissive.copy(tempColor);
    }
    if (mouseRgbRef.current) {
      setShiftedHsl(tempColor, 0.5, dynamicShift + 70, 0.95, 0.58);
      mouseRgbRef.current.color.copy(tempColor);
      mouseRgbRef.current.emissive.copy(tempColor);
    }
    if (underDeskLedRef.current) {
      if (lightingPreset === 'cyberpunk') {
        setShiftedHsl(tempColor, 0.93, rgbHueShift, 0.92, 0.55);
      } else {
        setShiftedHsl(tempColor, 0.98, rgbHueShift * 0.35, 0.88, 0.54);
      }
      underDeskLedRef.current.emissive.copy(tempColor);
    }
  });

  const alexDrawers = useMemo(() => {
    const startY = 0.075;
    const step = 0.132;
    return [0, 1, 2, 3, 4].map((idx) => startY + idx * step);
  }, []);

  return (
    <group name="gaming-desk-group">
      {/* === BLACK TABLETOP === */}
      <RoundedBox
        args={[deskWidth, DESK_THICKNESS, deskLength]}
        radius={0.006}
        smoothness={2}
        position={[deskCenterX, DESK_TOP_Y - DESK_THICKNESS / 2, deskCenterZ]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#15171c" roughness={0.44} metalness={0.08} />
      </RoundedBox>

      {/* === WHITE 5-DRAWER ALEX UNIT (+Z END NEAR DOOR, Z:[2.24, 2.70]) === */}
      <group position={[-1.73, 0, 2.47]}>
        <mesh position={[0, 0.367, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.66, 0.714, 0.455]} />
          <meshStandardMaterial color="#eef1f5" roughness={0.55} metalness={0.04} />
        </mesh>
        {[
          [-0.28, -0.18],
          [-0.28, 0.18],
          [0.28, -0.18],
          [0.28, 0.18],
        ].map(([gx, gz], idx) => (
          <mesh key={idx} position={[gx, 0.005, gz]}>
            <cylinderGeometry args={[0.015, 0.015, 0.01, 12]} />
            <meshStandardMaterial color="#1b1d22" roughness={0.8} />
          </mesh>
        ))}
        {alexDrawers.map((dy, idx) => (
          <group key={idx} position={[0.333, dy, 0]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.014, 0.122, 0.435]} />
              <meshStandardMaterial color="#f6f8fb" roughness={0.5} metalness={0.03} />
            </mesh>
            <mesh position={[0.006, 0.045, 0]}>
              <boxGeometry args={[0.006, 0.015, 0.13]} />
              <meshStandardMaterial color="#1f232b" roughness={0.85} />
            </mesh>
          </group>
        ))}
      </group>

      {/* === 2 SLIM WHITE STEEL LEGS AT Z=1.04 (UNDER PC, MATCHING VIDEO) === */}
      <group position={[-1.72, 0, 1.04]}>
        {/* Front & back slim white cylindrical steel legs */}
        {[-0.27, 0.27].map((lx, idx) => (
          <group key={idx} position={[lx, 0, 0]}>
            <mesh position={[0, DESK_BOTTOM_Y / 2, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.022, 0.022, DESK_BOTTOM_Y, 18]} />
              <meshStandardMaterial color="#eceff4" roughness={0.35} metalness={0.45} />
            </mesh>
            <mesh position={[0, 0.008, 0]}>
              <cylinderGeometry args={[0.025, 0.025, 0.016, 16]} />
              <meshStandardMaterial color="#1a1c22" roughness={0.7} />
            </mesh>
          </group>
        ))}
        {/* Slim white top under-frame support bar */}
        <mesh position={[0, DESK_BOTTOM_Y - 0.012, 0]}>
          <boxGeometry args={[0.58, 0.024, 0.03]} />
          <meshStandardMaterial color="#e6eaf0" roughness={0.4} metalness={0.4} />
        </mesh>
      </group>

      {/* === WHITE WALL BASEBOARD + WARM CORAL-RED UNDER-DESK LED GLOW (Z:[1.02, 2.24]) === */}
      <mesh position={[-2.075, 0.06, 1.63]} receiveShadow>
        <boxGeometry args={[0.025, 0.12, 1.22]} />
        <meshStandardMaterial color="#e8ecf2" roughness={0.5} />
      </mesh>
      <mesh position={[-2.055, DESK_BOTTOM_Y - 0.008, 1.63]}>
        <boxGeometry args={[0.012, 0.01, 1.2]} />
        <meshStandardMaterial
          ref={underDeskLedRef}
          color="#ff3b4e"
          emissive="#ff3b4e"
          emissiveIntensity={1.8}
          toneMapped={false}
        />
      </mesh>
      <pointLight
        position={[-1.82, 0.42, 1.63]}
        color="#ff485a"
        intensity={0.72}
        distance={1.85}
        decay={2}
      />

      {/* === COCA-COLA CAN (FRONT-LEFT CORNER CLEARLY VISIBLE FROM DOORWAY) === */}
      <group
        position={[-1.44, DESK_TOP_Y, 2.46]}
        scale={cocaCola.isHighlighted ? 1.08 : 1}
        {...cocaCola.bind}
      >
        <mesh position={[0, 0.056, 0]} rotation={[0, -0.45, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.032, 0.032, 0.104, 28]} />
          <meshStandardMaterial
            map={textures.cocaCola}
            roughness={0.24}
            metalness={0.52}
            emissive={cocaCola.isHighlighted ? '#ef4444' : '#000000'}
            emissiveIntensity={cocaCola.isHighlighted ? 0.25 : 0}
          />
        </mesh>
        <mesh position={[0, 0.113, 0]} castShadow>
          <cylinderGeometry args={[0.027, 0.032, 0.011, 24]} />
          <meshStandardMaterial color="#d4d7de" roughness={0.22} metalness={0.85} />
        </mesh>
        <mesh position={[0, 0.119, 0]}>
          <cylinderGeometry args={[0.0265, 0.027, 0.004, 24]} />
          <meshStandardMaterial color="#c4c8d0" roughness={0.2} metalness={0.9} />
        </mesh>
        <mesh position={[0.004, 0.122, 0]}>
          <boxGeometry args={[0.014, 0.002, 0.008]} />
          <meshStandardMaterial color="#e2e5ec" roughness={0.2} metalness={0.9} />
        </mesh>
      </group>

      {/* === BLACK OVER-EAR GAMING HEADPHONES === */}
      <group
        position={[-1.49, DESK_TOP_Y + 0.024, 2.28]}
        rotation={[Math.PI / 2 - 0.14, 0.45, 0.1]}
        scale={headphones.isHighlighted ? 1.06 : 1}
        {...headphones.bind}
      >
        <mesh castShadow>
          <torusGeometry args={[0.088, 0.013, 12, 32, Math.PI * 1.08]} />
          <meshStandardMaterial
            color="#17191e"
            roughness={0.58}
            metalness={0.2}
            emissive={headphones.isHighlighted ? '#38bdf8' : '#000000'}
            emissiveIntensity={headphones.isHighlighted ? 0.2 : 0}
          />
        </mesh>
        {[-0.088, 0.088].map((ex, idx) => (
          <group key={idx} position={[ex, -0.012, 0]} rotation={[0, Math.PI / 2, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.044, 0.04, 0.028, 22]} />
              <meshStandardMaterial color="#1d2027" roughness={0.35} metalness={0.45} />
            </mesh>
            <mesh position={[0, idx === 0 ? -0.015 : 0.015, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.032, 0.011, 10, 22]} />
              <meshStandardMaterial color="#101216" roughness={0.85} />
            </mesh>
            <mesh position={[0, idx === 0 ? 0.015 : -0.015, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.03, 0.0022, 8, 22]} />
              <meshStandardMaterial color="#6b7280" roughness={0.25} metalness={0.85} />
            </mesh>
          </group>
        ))}
      </group>

      {/* === LEFT & RIGHT WHITE EGG SPEAKERS === */}
      <EggSpeaker position={[-1.88, DESK_TOP_Y, 2.56]} rotationY={Math.PI / 2 + 0.42} />
      <EggSpeaker position={[-1.86, DESK_TOP_Y, 1.38]} rotationY={Math.PI / 2 - 0.35} />

      {/* === VERTICAL 24" PORTRAIT MONITOR (DISCORD) === */}
      <group
        position={[-1.88, DESK_TOP_Y, 2.22]}
        rotation={[0, Math.PI / 2 + 0.3, 0]}
        {...vertMonitor.bind}
      >
        <mesh position={[0, 0.006, -0.05]} castShadow receiveShadow>
          <boxGeometry args={[0.18, 0.012, 0.14]} />
          <meshStandardMaterial color="#1a1c22" roughness={0.4} metalness={0.7} />
        </mesh>
        <mesh position={[0, 0.22, -0.08]} castShadow>
          <cylinderGeometry args={[0.016, 0.018, 0.42, 16]} />
          <meshStandardMaterial color="#1f222a" roughness={0.4} metalness={0.7} />
        </mesh>
        <group position={[0, 0.38, -0.035]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.325, 0.555, 0.022]} />
            <meshStandardMaterial
              color="#14161b"
              roughness={0.42}
              metalness={0.3}
              emissive={vertMonitor.isHighlighted ? '#5865f2' : '#000000'}
              emissiveIntensity={vertMonitor.isHighlighted ? 0.2 : 0}
            />
          </mesh>
          <mesh position={[0, 0, 0.012]}>
            <planeGeometry args={[0.305, 0.535]} />
            <meshStandardMaterial
              color={monitorsPower ? '#ffffff' : '#080a0e'}
              map={monitorsPower ? textures.verticalMonitor : null}
              emissive={monitorsPower ? '#ffffff' : '#000000'}
              emissiveMap={monitorsPower ? textures.verticalMonitor : null}
              emissiveIntensity={monitorsPower ? 0.92 : 0}
              roughness={0.18}
              metalness={0.05}
            />
          </mesh>
        </group>
      </group>

      {/* === MAIN 34" CURVED ULTRAWIDE GAMING MONITOR === */}
      <group
        position={[-1.91, DESK_TOP_Y, 1.72]}
        rotation={[0, Math.PI / 2, 0]}
        {...mainMonitor.bind}
      >
        <mesh position={[0, 0.006, -0.06]} castShadow receiveShadow>
          <boxGeometry args={[0.26, 0.012, 0.16]} />
          <meshStandardMaterial color="#191b22" roughness={0.38} metalness={0.68} />
        </mesh>
        <mesh position={[0, 0.19, -0.09]} castShadow>
          <boxGeometry args={[0.044, 0.36, 0.03]} />
          <meshStandardMaterial color="#1f222a" roughness={0.38} metalness={0.68} />
        </mesh>
        <group position={[0, 0.365, -0.045]}>
          <mesh geometry={curvedBackGeo} position={[0, 0, -0.008]} castShadow receiveShadow>
            <meshStandardMaterial
              color="#14161c"
              roughness={0.42}
              metalness={0.35}
              side={THREE.DoubleSide}
              emissive={mainMonitor.isHighlighted ? '#38bdf8' : '#000000'}
              emissiveIntensity={mainMonitor.isHighlighted ? 0.2 : 0}
            />
          </mesh>
          <mesh geometry={curvedScreenGeo} position={[0, 0, 0.002]}>
            <meshStandardMaterial
              color={monitorsPower ? '#ffffff' : '#080a0e'}
              map={monitorsPower ? textures.mainMonitor : null}
              emissive={monitorsPower ? '#ffffff' : '#000000'}
              emissiveMap={monitorsPower ? textures.mainMonitor : null}
              emissiveIntensity={monitorsPower ? 1.02 : 0}
              roughness={0.16}
              metalness={0.05}
            />
          </mesh>
        </group>
      </group>

      {/* === MINI ULTRAWIDE DISPLAY UNDER MAIN MONITOR === */}
      <group
        position={[-1.78, DESK_TOP_Y + 0.055, 1.72]}
        rotation={[0, Math.PI / 2, 0]}
        {...miniMonitor.bind}
      >
        <mesh position={[0, -0.025, -0.032]} rotation={[0.45, 0, 0]}>
          <boxGeometry args={[0.14, 0.06, 0.008]} />
          <meshStandardMaterial color="#181a20" roughness={0.5} metalness={0.6} />
        </mesh>
        <group rotation={[-0.36, 0, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.39, 0.118, 0.016]} />
            <meshStandardMaterial
              color="#14161c"
              roughness={0.4}
              metalness={0.35}
              emissive={miniMonitor.isHighlighted ? '#ff2d95' : '#000000'}
              emissiveIntensity={miniMonitor.isHighlighted ? 0.2 : 0}
            />
          </mesh>
          <mesh position={[0, 0, 0.009]}>
            <planeGeometry args={[0.372, 0.102]} />
            <meshStandardMaterial
              color={monitorsPower ? '#ffffff' : '#07090d'}
              map={monitorsPower ? textures.miniUltrawide : null}
              emissive={monitorsPower ? '#ffffff' : '#000000'}
              emissiveMap={monitorsPower ? textures.miniUltrawide : null}
              emissiveIntensity={monitorsPower ? 1.12 : 0}
              roughness={0.15}
              metalness={0.05}
            />
          </mesh>
        </group>
      </group>

      {/* === RGB DESK MAT, 65% MECHANICAL KEYBOARD (ORANGE ESC) & GAMING MOUSE === */}
      <group {...kbMouse.bind}>
        <mesh position={[-1.56, DESK_TOP_Y + 0.003, 1.72]} receiveShadow>
          <boxGeometry args={[0.34, 0.005, 0.82]} />
          <meshStandardMaterial
            color="#111317"
            roughness={0.92}
            metalness={0.02}
            emissive={kbMouse.isHighlighted ? '#1e293b' : '#000000'}
          />
        </mesh>
        <mesh geometry={matPerimeterGeo} position={[-1.56, DESK_TOP_Y + 0.0045, 1.72]}>
          <meshStandardMaterial
            ref={matRgbRef}
            color="#ff2d95"
            emissive="#ff2d95"
            emissiveIntensity={1.75}
            toneMapped={false}
          />
        </mesh>

        {/* 65% Mechanical Keyboard */}
        <group position={[-1.56, DESK_TOP_Y + 0.012, 1.84]} rotation={[0, 0, -0.06]}>
          <RoundedBox args={[0.106, 0.015, 0.305]} radius={0.003} smoothness={2} castShadow receiveShadow>
            <meshStandardMaterial color="#181b22" roughness={0.42} metalness={0.35} />
          </RoundedBox>
          <mesh position={[0, 0.008, 0]}>
            <boxGeometry args={[0.096, 0.003, 0.292]} />
            <meshStandardMaterial
              ref={kbRgbRef}
              color="#00f0ff"
              emissive="#00f0ff"
              emissiveIntensity={1.75}
              toneMapped={false}
            />
          </mesh>
          {keycaps.map((k, idx) => (
            <mesh key={idx} position={[k.x, 0.013, k.z]} castShadow>
              <boxGeometry args={[0.015, 0.008, k.w]} />
              <meshStandardMaterial
                color={k.isEsc ? '#f97316' : '#262b36'}
                roughness={0.48}
                metalness={0.12}
              />
            </mesh>
          ))}
        </group>

        {/* White/Black RGB Sculpted Gaming Mouse */}
        <group position={[-1.55, DESK_TOP_Y + 0.014, 1.48]}>
          <mesh scale={[0.052, 0.022, 0.032]} castShadow receiveShadow>
            <sphereGeometry args={[1, 20, 16]} />
            <meshStandardMaterial color="#14171f" roughness={0.32} metalness={0.18} />
          </mesh>
          {/* White sculpted palm/button shell accent */}
          <mesh position={[-0.004, 0.008, 0]} scale={[0.042, 0.015, 0.028]}>
            <sphereGeometry args={[1, 18, 14]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.28} metalness={0.08} />
          </mesh>
          <mesh position={[0.026, 0.012, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.006, 0.006, 0.005, 14]} />
            <meshStandardMaterial color="#111318" roughness={0.6} />
          </mesh>
          <mesh position={[-0.024, 0.005, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.018, 0.0022, 8, 16, Math.PI]} />
            <meshStandardMaterial
              ref={mouseRgbRef}
              color="#00f0ff"
              emissive="#00f0ff"
              emissiveIntensity={1.7}
              toneMapped={false}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export default GamingDesk;

import * as THREE from 'three';
import { useLayoutEffect, useMemo, useRef } from 'react';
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

function createCurvedPanelGeometry(
  width: number,
  height: number,
  curveDepth: number,
  segments = 16,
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

function EggSpeaker({
  position,
  rotationY,
}: {
  position: [number, number, number];
  rotationY: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.006, 0]}>
        <cylinderGeometry args={[0.042, 0.046, 0.012, 14]} />
        <meshStandardMaterial color="#181a1f" roughness={0.8} metalness={0.1} />
      </mesh>
      <group position={[0, 0.082, 0]} rotation={[-0.14, 0, 0]}>
        <mesh scale={[0.056, 0.082, 0.062]}>
          <sphereGeometry args={[1, 16, 14]} />
          <meshStandardMaterial color="#f1f4f8" roughness={0.28} metalness={0.05} />
        </mesh>
        <mesh position={[0, -0.005, 0.056]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.036, 0.038, 0.012, 16]} />
          <meshStandardMaterial color="#111317" roughness={0.65} metalness={0.2} />
        </mesh>
        <mesh position={[0, -0.005, 0.062]}>
          <torusGeometry args={[0.036, 0.0022, 8, 16]} />
          <meshStandardMaterial color="#c9cfd8" roughness={0.3} metalness={0.7} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Left-wall gaming desk setup aligned to ROOM_ZONES.desk (X:[-2.33,-1.63], Z:[-2.58,0.12]):
 * - White 4-drawer Alex unit at +Z (Z:[-0.42, 0.10]), 2 slim white steel legs at Z=-2.50
 * - Red/orange under-desk LED wash (Z:[-2.10, -0.46])
 * - L-to-R (+Z -> -Z): Left speaker, Coca-Cola can, black headphones, vertical Discord monitor,
 *   main curved racing monitor + cyberpunk mini-display, RGB mat + instanced 65% keyboard + mouse, right speaker.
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
  const keycapInstRef = useRef<THREE.InstancedMesh>(null);
  const tempColor = useMemo(() => new THREE.Color(), []);

  // Exact bounds from ROOM_ZONES.desk: X:[-2.33, -1.63], Z:[-2.05, 0.45]
  const deskZMin = ROOM_ZONES.desk.min[2] + 0.005; // -2.045
  const deskZMax = ROOM_ZONES.desk.max[2] - 0.005; // 0.445
  const deskLength = deskZMax - deskZMin; // 2.49m
  const deskCenterZ = (deskZMin + deskZMax) / 2; // -0.80
  const deskCenterX = -1.98;
  const deskWidth = 0.7;

  const curvedScreenGeo = useMemo(() => createCurvedPanelGeometry(0.76, 0.34, 0.042, 16), []);
  const curvedBackGeo = useMemo(() => createCurvedPanelGeometry(0.785, 0.365, 0.042, 16), []);

  const matPerimeterGeo = useMemo(() => {
    const curve = createRoundedRectCurve(0.34, 0.82, 0.025);
    return new THREE.TubeGeometry(curve, 64, 0.0038, 6, true);
  }, []);

  // Keycap grid data for instancedMesh (single draw call!)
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

  useLayoutEffect(() => {
    const inst = keycapInstRef.current;
    if (!inst) return;
    const dummy = new THREE.Object3D();
    const normalCol = new THREE.Color('#262b36');
    const escCol = new THREE.Color('#f97316');

    keycaps.forEach((k, idx) => {
      dummy.position.set(k.x, 0.013, k.z);
      dummy.scale.set(0.015, 0.008, k.w);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
      inst.setColorAt(idx, k.isEsc ? escCol : normalCol);
    });
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  }, [keycaps]);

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
        setShiftedHsl(tempColor, 0.02, rgbHueShift * 0.35, 0.92, 0.54);
      }
      underDeskLedRef.current.emissive.copy(tempColor);
    }
  });

  // 4 Alex drawers vertically spanning Y:[0.02, 0.71]
  const alexDrawers = useMemo(() => [0, 1, 2, 3].map((idx) => 0.105 + idx * 0.172), []);

  return (
    <group name="gaming-desk-group">
      {/* === BLACK TABLETOP (X:[-2.33,-1.63], Z:[-2.05,0.45]) === */}
      <RoundedBox
        args={[deskWidth, DESK_THICKNESS, deskLength]}
        radius={0.006}
        smoothness={1}
        position={[deskCenterX, DESK_TOP_Y - DESK_THICKNESS / 2, deskCenterZ]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#15171c" roughness={0.44} metalness={0.08} />
      </RoundedBox>

      {/* === WHITE 4-DRAWER ALEX UNIT (+Z END, Z:[-0.08, 0.44]) === */}
      <group position={[-1.98, 0, 0.18]}>
        <mesh position={[0, 0.367, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.65, 0.714, 0.51]} />
          <meshStandardMaterial color="#eef1f5" roughness={0.55} metalness={0.04} />
        </mesh>
        {alexDrawers.map((dy, idx) => (
          <group key={idx} position={[0.328, dy, 0]}>
            <mesh receiveShadow>
              <boxGeometry args={[0.014, 0.158, 0.488]} />
              <meshStandardMaterial color="#f6f8fb" roughness={0.5} metalness={0.03} />
            </mesh>
            <mesh position={[0.006, 0.056, 0]}>
              <boxGeometry args={[0.006, 0.016, 0.14]} />
              <meshStandardMaterial color="#1f232b" roughness={0.85} />
            </mesh>
          </group>
        ))}
      </group>

      {/* === 2 SLIM WHITE STEEL LEGS AT -Z (Z = -1.97) === */}
      <group position={[-1.98, 0, -1.97]}>
        {[-0.27, 0.27].map((lx, idx) => (
          <group key={idx} position={[lx, 0, 0]}>
            <mesh position={[0, DESK_BOTTOM_Y / 2, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.022, 0.022, DESK_BOTTOM_Y, 12]} />
              <meshStandardMaterial color="#eceff4" roughness={0.35} metalness={0.45} />
            </mesh>
            <mesh position={[0, 0.008, 0]}>
              <cylinderGeometry args={[0.025, 0.025, 0.016, 12]} />
              <meshStandardMaterial color="#1a1c22" roughness={0.7} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, DESK_BOTTOM_Y - 0.012, 0]}>
          <boxGeometry args={[0.58, 0.024, 0.03]} />
          <meshStandardMaterial color="#e6eaf0" roughness={0.4} metalness={0.4} />
        </mesh>
      </group>

      {/* === WHITE BASEBOARD + RED/ORANGE UNDER-DESK LED STRIP (Z:[-1.57, -0.09]) === */}
      <mesh position={[-2.325, 0.06, -0.83]} receiveShadow>
        <boxGeometry args={[0.025, 0.12, 1.48]} />
        <meshStandardMaterial color="#e8ecf2" roughness={0.5} />
      </mesh>
      <mesh position={[-2.305, DESK_BOTTOM_Y - 0.008, -0.83]}>
        <boxGeometry args={[0.012, 0.01, 1.46]} />
        <meshStandardMaterial
          ref={underDeskLedRef}
          color="#ff4522"
          emissive="#ff4522"
          emissiveIntensity={1.8}
          toneMapped={false}
        />
      </mesh>
      <pointLight
        position={[-2.06, 0.42, -0.83]}
        color="#ff4b2b"
        intensity={0.7}
        distance={2.1}
        decay={2}
      />

      {/* === 1. LEFT SPEAKER (Z=+0.32), COCA-COLA (Z=+0.24) & HEADPHONES (Z=+0.12) === */}
      <EggSpeaker position={[-2.14, DESK_TOP_Y, 0.32]} rotationY={Math.PI / 2 + 0.42} />

      <group
        position={[-1.72, DESK_TOP_Y, 0.24]}
        scale={cocaCola.isHighlighted ? 1.08 : 1}
        {...cocaCola.bind}
      >
        <mesh position={[0, 0.056, 0]} rotation={[0, -0.45, 0]}>
          <cylinderGeometry args={[0.032, 0.032, 0.104, 16]} />
          <meshStandardMaterial
            map={textures.cocaCola}
            roughness={0.24}
            metalness={0.52}
            emissive={cocaCola.isHighlighted ? '#ef4444' : '#000000'}
            emissiveIntensity={cocaCola.isHighlighted ? 0.25 : 0}
          />
        </mesh>
        <mesh position={[0, 0.113, 0]}>
          <cylinderGeometry args={[0.027, 0.032, 0.011, 14]} />
          <meshStandardMaterial color="#d4d7de" roughness={0.22} metalness={0.85} />
        </mesh>
        <mesh position={[0, 0.119, 0]}>
          <cylinderGeometry args={[0.0265, 0.027, 0.004, 14]} />
          <meshStandardMaterial color="#c4c8d0" roughness={0.2} metalness={0.9} />
        </mesh>
        <mesh position={[0.004, 0.122, 0]}>
          <boxGeometry args={[0.014, 0.002, 0.008]} />
          <meshStandardMaterial color="#e2e5ec" roughness={0.2} metalness={0.9} />
        </mesh>
      </group>

      <group
        position={[-1.78, DESK_TOP_Y + 0.024, 0.12]}
        rotation={[Math.PI / 2 - 0.14, 0.45, 0.1]}
        scale={headphones.isHighlighted ? 1.06 : 1}
        {...headphones.bind}
      >
        <mesh>
          <torusGeometry args={[0.088, 0.013, 8, 18, Math.PI * 1.08]} />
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
            <mesh>
              <cylinderGeometry args={[0.044, 0.04, 0.028, 14]} />
              <meshStandardMaterial color="#1d2027" roughness={0.35} metalness={0.45} />
            </mesh>
            <mesh position={[0, idx === 0 ? -0.015 : 0.015, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.032, 0.011, 8, 14]} />
              <meshStandardMaterial color="#101216" roughness={0.85} />
            </mesh>
            <mesh position={[0, idx === 0 ? 0.015 : -0.015, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.03, 0.0022, 6, 14]} />
              <meshStandardMaterial color="#6b7280" roughness={0.25} metalness={0.85} />
            </mesh>
          </group>
        ))}
      </group>

      {/* === 2. VERTICAL 24" PORTRAIT MONITOR (DISCORD, Z = -0.06) === */}
      <group
        position={[-2.13, DESK_TOP_Y, -0.06]}
        rotation={[0, Math.PI / 2 + 0.28, 0]}
        {...vertMonitor.bind}
      >
        <mesh position={[0, 0.006, -0.05]}>
          <boxGeometry args={[0.18, 0.012, 0.14]} />
          <meshStandardMaterial color="#1a1c22" roughness={0.4} metalness={0.7} />
        </mesh>
        <mesh position={[0, 0.22, -0.08]}>
          <cylinderGeometry args={[0.016, 0.018, 0.42, 12]} />
          <meshStandardMaterial color="#1f222a" roughness={0.4} metalness={0.7} />
        </mesh>
        <group position={[0, 0.38, -0.035]}>
          <mesh>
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

      {/* === 3. MAIN 34" CURVED MONITOR & CYBERPUNK MINI-DISPLAY (Z = -0.56) === */}
      <group
        position={[-2.16, DESK_TOP_Y, -0.56]}
        rotation={[0, Math.PI / 2, 0]}
        {...mainMonitor.bind}
      >
        <mesh position={[0, 0.006, -0.06]}>
          <boxGeometry args={[0.26, 0.012, 0.16]} />
          <meshStandardMaterial color="#191b22" roughness={0.38} metalness={0.68} />
        </mesh>
        <mesh position={[0, 0.19, -0.09]}>
          <boxGeometry args={[0.044, 0.36, 0.03]} />
          <meshStandardMaterial color="#1f222a" roughness={0.38} metalness={0.68} />
        </mesh>
        <group position={[0, 0.365, -0.045]}>
          <mesh geometry={curvedBackGeo} position={[0, 0, -0.008]}>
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

      <group
        position={[-2.03, DESK_TOP_Y + 0.055, -0.56]}
        rotation={[0, Math.PI / 2, 0]}
        {...miniMonitor.bind}
      >
        <mesh position={[0, -0.025, -0.032]} rotation={[0.45, 0, 0]}>
          <boxGeometry args={[0.14, 0.06, 0.008]} />
          <meshStandardMaterial color="#181a20" roughness={0.5} metalness={0.6} />
        </mesh>
        <group rotation={[-0.36, 0, 0]}>
          <mesh>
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

      {/* === 4. RGB DESK MAT (Z=-0.58), KEYBOARD (Z=-0.46) & MOUSE (Z=-0.82) === */}
      <group {...kbMouse.bind}>
        <mesh position={[-1.81, DESK_TOP_Y + 0.003, -0.58]} receiveShadow>
          <boxGeometry args={[0.34, 0.005, 0.82]} />
          <meshStandardMaterial
            color="#111317"
            roughness={0.92}
            metalness={0.02}
            emissive={kbMouse.isHighlighted ? '#1e293b' : '#000000'}
          />
        </mesh>
        <mesh geometry={matPerimeterGeo} position={[-1.81, DESK_TOP_Y + 0.0045, -0.58]}>
          <meshStandardMaterial
            ref={matRgbRef}
            color="#ff2d95"
            emissive="#ff2d95"
            emissiveIntensity={1.75}
            toneMapped={false}
          />
        </mesh>

        {/* 65% Mechanical Keyboard (Instanced keycaps = 1 draw call) */}
        <group position={[-1.81, DESK_TOP_Y + 0.012, -0.46]} rotation={[0, 0, -0.06]}>
          <RoundedBox args={[0.106, 0.015, 0.305]} radius={0.003} smoothness={1}>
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
          <instancedMesh ref={keycapInstRef} args={[undefined, undefined, keycaps.length]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial roughness={0.48} metalness={0.12} />
          </instancedMesh>
        </group>

        {/* White/Black RGB Sculpted Gaming Mouse (Z = -0.82) */}
        <group position={[-1.8, DESK_TOP_Y + 0.014, -0.82]}>
          <mesh scale={[0.052, 0.022, 0.032]}>
            <sphereGeometry args={[1, 14, 12]} />
            <meshStandardMaterial color="#14171f" roughness={0.32} metalness={0.18} />
          </mesh>
          <mesh position={[-0.004, 0.008, 0]} scale={[0.042, 0.015, 0.028]}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.28} metalness={0.08} />
          </mesh>
          <mesh position={[0.026, 0.012, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.006, 0.006, 0.005, 10]} />
            <meshStandardMaterial color="#111318" roughness={0.6} />
          </mesh>
          <mesh position={[-0.024, 0.005, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.018, 0.0022, 6, 12, Math.PI]} />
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

      {/* === 5. RIGHT WHITE OVAL SPEAKER (Z = -1.18) === */}
      <EggSpeaker position={[-2.12, DESK_TOP_Y, -1.18]} rotationY={Math.PI / 2 - 0.35} />
    </group>
  );
}

export default GamingDesk;

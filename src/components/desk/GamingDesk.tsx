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
const DESK_THICKNESS = 0.038;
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
          <meshStandardMaterial color="#f1f4f8" roughness={0.28} metalness={0.08} />
        </mesh>
        <mesh position={[0, -0.005, 0.056]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.036, 0.038, 0.012, 16]} />
          <meshStandardMaterial color="#111317" roughness={0.65} metalness={0.2} />
        </mesh>
        <mesh position={[0, -0.005, 0.062]}>
          <torusGeometry args={[0.036, 0.0024, 8, 16]} />
          <meshStandardMaterial color="#cbd1db" roughness={0.25} metalness={0.78} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * 2.90m Mad Catz / Rubius-style Pro Gaming Desk aligned to ROOM_ZONES.desk
 * (X:[-2.63,-1.85], Z:[-1.55,1.35]):
 * - Matte-black beveled tabletop with crimson-red, gris plata & white racing edges + cable grommets + glowing Mad Kat claw emblem
 * - White 4-drawer Alex unit at +Z (Z:[0.78,1.32]), aggressive K/Z steel gaming leg at -Z (Z=-1.45)
 * - Red/orange under-desk LED wash
 * - L-to-R (+Z -> -Z): left speaker (Z=1.18), Coca-Cola (Z=1.02), headphones (Z=0.86),
 *   vertical Discord monitor (Z=0.52), curved 34" monitor + mini display (Z=-0.14),
 *   oversized Mad Catz RGB desk mat + instanced 65% keyboard (Z=-0.02) + mouse (Z=-0.42), right speaker (Z=-0.88).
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

  // Dynamic bounds from ROOM_ZONES.desk: X:[-2.73, -1.95], Z:[-1.55, 1.35] (2.90m)
  const deskBackX = ROOM_ZONES.desk.min[0]; // -2.73
  const deskFrontX = ROOM_ZONES.desk.max[0]; // -1.95
  const deskCenterX = ROOM_ZONES.desk.center[0]; // -2.34
  const deskZMin = ROOM_ZONES.desk.min[2] + 0.005; // -1.545
  const deskZMax = ROOM_ZONES.desk.max[2] - 0.005; // 1.345
  const deskLength = deskZMax - deskZMin; // 2.89m
  const deskCenterZ = (deskZMin + deskZMax) / 2; // -0.10
  const deskWidth = 0.76;

  const curvedScreenGeo = useMemo(() => createCurvedPanelGeometry(0.78, 0.35, 0.044, 16), []);
  const curvedBackGeo = useMemo(() => createCurvedPanelGeometry(0.805, 0.375, 0.044, 16), []);

  // Oversized Mad Catz RGB desk mat perimeter (0.38m × 1.04m)
  const matPerimeterGeo = useMemo(() => {
    const curve = createRoundedRectCurve(0.38, 1.04, 0.028);
    return new THREE.TubeGeometry(curve, 64, 0.004, 6, true);
  }, []);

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
    const normalCol = new THREE.Color('#222631');
    const escCol = new THREE.Color('#ef233c');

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
        setShiftedHsl(tempColor, 0.01, rgbHueShift * 0.35, 0.92, 0.52);
      }
      underDeskLedRef.current.emissive.copy(tempColor);
    }
  });

  const alexDrawers = useMemo(() => [0, 1, 2, 3].map((idx) => 0.105 + idx * 0.172), []);

  return (
    <group name="gaming-desk-group">
      {/* === 2.90m MAD CATZ / RUBIUS CARBON-BLACK TABLETOP === */}
      <group>
        <RoundedBox
          args={[deskWidth, DESK_THICKNESS, deskLength]}
          radius={0.008}
          smoothness={1}
          position={[deskCenterX, DESK_TOP_Y - DESK_THICKNESS / 2, deskCenterZ]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#12141a" roughness={0.42} metalness={0.14} />
        </RoundedBox>

        {/* Carbon racing center bevel & gris plata / white / crimson-red front trim */}
        <mesh position={[deskFrontX - 0.008, DESK_TOP_Y - 0.018, deskCenterZ]}>
          <boxGeometry args={[0.008, 0.014, deskLength - 0.06]} />
          <meshStandardMaterial color="#cbd1db" roughness={0.28} metalness={0.65} />
        </mesh>
        {/* Bold crimson-red racing stripes on front edge wings */}
        {[deskZMin + 0.425, deskZMax - 0.425].map((rz, idx) => (
          <mesh key={idx} position={[deskFrontX - 0.006, DESK_TOP_Y - 0.016, rz]}>
            <boxGeometry args={[0.01, 0.016, 0.56]} />
            <meshStandardMaterial color="#ef233c" roughness={0.32} metalness={0.25} />
          </mesh>
        ))}
        {/* Crisp white edge pinstripe along ends */}
        {[deskZMin + 0.005, deskZMax - 0.005].map((ez, idx) => (
          <mesh key={idx} position={[deskCenterX, DESK_TOP_Y - 0.016, ez]}>
            <boxGeometry args={[deskWidth - 0.04, 0.014, 0.008]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.35} />
          </mesh>
        ))}

        {/* 2 Recessed Cable Grommets with gris plata collar */}
        {[deskCenterZ - 0.58, deskCenterZ + 0.44].map((gz, idx) => (
          <group key={idx} position={[deskCenterX - 0.24, DESK_TOP_Y + 0.001, gz]}>
            <mesh>
              <cylinderGeometry args={[0.032, 0.032, 0.003, 14]} />
              <meshStandardMaterial color="#cbd1db" roughness={0.3} metalness={0.7} />
            </mesh>
            <mesh position={[0, 0.001, 0]}>
              <cylinderGeometry args={[0.022, 0.022, 0.003, 14]} />
              <meshStandardMaterial color="#0b0c10" roughness={0.9} />
            </mesh>
          </group>
        ))}

        {/* Glowing Mad Kat 3-Claw Crest Emblem on front right wing & badge plate */}
        <group position={[deskFrontX - 0.004, DESK_TOP_Y - 0.016, deskCenterZ - 0.04]}>
          <mesh>
            <boxGeometry args={[0.006, 0.024, 0.14]} />
            <meshStandardMaterial color="#1a1d24" roughness={0.35} metalness={0.5} />
          </mesh>
          {[-0.028, 0, 0.028].map((cz, idx) => (
            <mesh key={idx} position={[0.0035, 0, cz]} rotation={[0.35, 0, 0]}>
              <boxGeometry args={[0.003, 0.016, 0.005]} />
              <meshStandardMaterial
                color="#ff4d6d"
                emissive="#ef233c"
                emissiveIntensity={1.6}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
      </group>

      {/* === WHITE 4-DRAWER ALEX UNIT (+Z END) === */}
      <group position={[deskCenterX, 0, deskZMax - 0.295]}>
        <mesh position={[0, 0.367, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.68, 0.714, 0.53]} />
          <meshStandardMaterial color="#f1f4f8" roughness={0.52} metalness={0.04} />
        </mesh>
        {alexDrawers.map((dy, idx) => (
          <group key={idx} position={[0.343, dy, 0]}>
            <mesh receiveShadow>
              <boxGeometry args={[0.014, 0.158, 0.506]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.48} metalness={0.03} />
            </mesh>
            <mesh position={[0.006, 0.056, 0]}>
              <boxGeometry args={[0.006, 0.016, 0.145]} />
              <meshStandardMaterial color="#252932" roughness={0.85} />
            </mesh>
          </group>
        ))}
      </group>

      {/* === AGGRESSIVE K / Z-SHAPED STEEL GAMING LEG AT -Z (KEEPS KNEE SPACE CLEAR) === */}
      <group position={[deskCenterX, 0, deskZMin + 0.095]}>
        {/* Bottom steel floor sled */}
        <RoundedBox args={[0.66, 0.034, 0.054]} radius={0.006} smoothness={1} position={[0, 0.017, 0]} castShadow>
          <meshStandardMaterial color="#171a22" roughness={0.35} metalness={0.72} />
        </RoundedBox>
        {/* Upper under-desk steel mount */}
        <RoundedBox args={[0.66, 0.032, 0.054]} radius={0.006} smoothness={1} position={[0, DESK_BOTTOM_Y - 0.016, 0]}>
          <meshStandardMaterial color="#171a22" roughness={0.35} metalness={0.72} />
        </RoundedBox>
        {/* Main rear vertical steel column */}
        <mesh position={[-0.22, DESK_BOTTOM_Y / 2, 0]} castShadow>
          <boxGeometry args={[0.055, DESK_BOTTOM_Y - 0.02, 0.05]} />
          <meshStandardMaterial color="#1b1e28" roughness={0.35} metalness={0.72} />
        </mesh>
        {/* Upper & lower angled K-struts */}
        <mesh position={[0.02, 0.53, 0]} rotation={[0, 0, -0.78]} castShadow>
          <boxGeometry args={[0.044, 0.44, 0.042]} />
          <meshStandardMaterial color="#1b1e28" roughness={0.35} metalness={0.72} />
        </mesh>
        <mesh position={[0.02, 0.2, 0]} rotation={[0, 0, 0.78]} castShadow>
          <boxGeometry args={[0.044, 0.44, 0.042]} />
          <meshStandardMaterial color="#1b1e28" roughness={0.35} metalness={0.72} />
        </mesh>
        {/* Gris plata gusset plate & crimson-red racing accent on leg */}
        <RoundedBox args={[0.14, 0.14, 0.058]} radius={0.012} smoothness={1} position={[-0.16, 0.36, 0]}>
          <meshStandardMaterial color="#cbd1db" roughness={0.28} metalness={0.78} />
        </RoundedBox>
        <mesh position={[-0.16, 0.36, 0.03]}>
          <boxGeometry args={[0.06, 0.02, 0.004]} />
          <meshStandardMaterial color="#ef233c" roughness={0.35} />
        </mesh>
        {/* Longitudinal under-desk steel crossbar */}
        <mesh position={[-0.22, DESK_BOTTOM_Y - 0.024, 1.12]}>
          <boxGeometry args={[0.032, 0.032, 2.2]} />
          <meshStandardMaterial color="#171a22" roughness={0.4} metalness={0.7} />
        </mesh>
      </group>

      {/* === WHITE BASEBOARD + RED/ORANGE UNDER-DESK LED STRIP === */}
      <mesh position={[deskBackX + 0.005, 0.06, deskCenterZ - 0.21]} receiveShadow>
        <boxGeometry args={[0.025, 0.12, 2.14]} />
        <meshStandardMaterial color="#e8ecf2" roughness={0.5} />
      </mesh>
      <mesh position={[deskBackX + 0.025, DESK_BOTTOM_Y - 0.008, deskCenterZ - 0.21]}>
        <boxGeometry args={[0.012, 0.01, 2.1]} />
        <meshStandardMaterial
          ref={underDeskLedRef}
          color="#ff3b30"
          emissive="#ff3b30"
          emissiveIntensity={1.8}
          toneMapped={false}
        />
      </mesh>
      <pointLight
        position={[deskCenterX - 0.1, 0.42, deskCenterZ - 0.21]}
        color="#ff453a"
        intensity={0.75}
        distance={2.4}
        decay={2}
      />

      {/* === 1. LEFT SPEAKER (Z=1.18), COCA-COLA (Z=1.02) & HEADPHONES (Z=0.86) === */}
      <EggSpeaker position={[deskCenterX - 0.18, DESK_TOP_Y, deskZMax - 0.165]} rotationY={Math.PI / 2 + 0.42} />

      <group
        position={[deskCenterX + 0.28, DESK_TOP_Y, deskZMax - 0.325]}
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
        position={[deskCenterX + 0.22, DESK_TOP_Y + 0.024, deskZMax - 0.485]}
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
              <meshStandardMaterial color="#cbd1db" roughness={0.25} metalness={0.85} />
            </mesh>
          </group>
        ))}
      </group>

      {/* === 2. VERTICAL 24" PORTRAIT MONITOR (DISCORD, Z = 0.52) === */}
      <group
        position={[deskCenterX - 0.18, DESK_TOP_Y, deskCenterZ + 0.62]}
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

      {/* === 3. MAIN 34" CURVED MONITOR & CYBERPUNK MINI-DISPLAY (Z = -0.14) === */}
      <group
        position={[deskCenterX - 0.2, DESK_TOP_Y, deskCenterZ - 0.04]}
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
        position={[deskCenterX - 0.06, DESK_TOP_Y + 0.055, deskCenterZ - 0.04]}
        rotation={[0, Math.PI / 2, 0]}
        {...miniMonitor.bind}
      >
        <mesh position={[0, -0.025, -0.032]} rotation={[0.45, 0, 0]}>
          <boxGeometry args={[0.14, 0.06, 0.008]} />
          <meshStandardMaterial color="#181a20" roughness={0.5} metalness={0.6} />
        </mesh>
        <group rotation={[-0.36, 0, 0]}>
          <mesh>
            <boxGeometry args={[0.4, 0.118, 0.016]} />
            <meshStandardMaterial
              color="#14161c"
              roughness={0.4}
              metalness={0.35}
              emissive={miniMonitor.isHighlighted ? '#ff2d95' : '#000000'}
              emissiveIntensity={miniMonitor.isHighlighted ? 0.2 : 0}
            />
          </mesh>
          <mesh position={[0, 0, 0.009]}>
            <planeGeometry args={[0.382, 0.102]} />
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

      {/* === 4. OVERSIZED MAD CATZ RGB MAT (Z=-0.14), 65% KEYBOARD (Z=-0.02) & MOUSE (Z=-0.42) === */}
      <group {...kbMouse.bind}>
        <mesh position={[deskCenterX + 0.18, DESK_TOP_Y + 0.003, deskCenterZ - 0.04]} receiveShadow>
          <boxGeometry args={[0.38, 0.005, 1.04]} />
          <meshStandardMaterial
            color="#101216"
            roughness={0.92}
            metalness={0.02}
            emissive={kbMouse.isHighlighted ? '#1e293b' : '#000000'}
          />
        </mesh>
        {/* Subtle crimson-red & gris plata racing corner trim on mat */}
        <mesh position={[deskCenterX + 0.35, DESK_TOP_Y + 0.006, deskCenterZ + 0.41]}>
          <boxGeometry args={[0.028, 0.001, 0.09]} />
          <meshStandardMaterial color="#ef233c" roughness={0.4} />
        </mesh>
        <mesh geometry={matPerimeterGeo} position={[deskCenterX + 0.18, DESK_TOP_Y + 0.0045, deskCenterZ - 0.04]}>
          <meshStandardMaterial
            ref={matRgbRef}
            color="#ff2d95"
            emissive="#ff2d95"
            emissiveIntensity={1.75}
            toneMapped={false}
          />
        </mesh>

        {/* 65% Mechanical Keyboard (Instanced keycaps = 1 draw call) */}
        <group position={[deskCenterX + 0.18, DESK_TOP_Y + 0.012, deskCenterZ + 0.08]} rotation={[0, 0, -0.06]}>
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

        {/* White/Black RGB Sculpted Gaming Mouse (Z = -0.42) */}
        <group position={[deskCenterX + 0.19, DESK_TOP_Y + 0.014, deskCenterZ - 0.32]}>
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

      {/* === 5. RIGHT WHITE/SILVER SPEAKER (Z = -0.88) === */}
      <EggSpeaker position={[deskCenterX - 0.16, DESK_TOP_Y, deskCenterZ - 0.78]} rotationY={Math.PI / 2 - 0.35} />
    </group>
  );
}

export default GamingDesk;

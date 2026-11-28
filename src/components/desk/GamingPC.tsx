import * as THREE from 'three';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { useRoomStore } from '../../state/roomStore';
import { setShiftedHsl, useDeskItemHandlers } from './deskInteraction';

export interface GamingPCProps {
  /** Optional override for PC RGB state (defaults to roomStore.pcRgb). */
  pcRgb?: boolean;
}

const DESK_TOP_Y = 0.76;

/**
 * Multi-stop rainbow gradient CanvasTexture for vivid RGB fan rings.
 */
function createRainbowRingTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0.0, '#ff2d95');
    grad.addColorStop(0.16, '#f97316');
    grad.addColorStop(0.33, '#facc15');
    grad.addColorStop(0.5, '#22c55e');
    grad.addColorStop(0.68, '#00f0ff');
    grad.addColorStop(0.85, '#7c3aed');
    grad.addColorStop(1.0, '#ff2d95');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 32);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Single rainbow RGB ring fan (local front faces +Z).
 */
function RgbRingFan({
  position,
  rotation = [0, 0, 0],
  radius = 0.052,
  pcRgb,
  hueOffset,
  rainbowTex,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  radius?: number;
  pcRgb: boolean;
  hueOffset: number;
  rainbowTex: THREE.CanvasTexture;
}) {
  const lightingPreset = useRoomStore((s) => s.lightingPreset);
  const rgbHueShift = useRoomStore((s) => s.rgbHueShift);
  const ringRef = useRef<THREE.MeshStandardMaterial>(null);
  const hubRef = useRef<THREE.MeshStandardMaterial>(null);
  const bladesRef = useRef<THREE.Group>(null);
  const tempColor = useMemo(() => new THREE.Color(), []);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (bladesRef.current) {
      bladesRef.current.rotation.z -= delta * 7.5;
    }
    if (!pcRgb) return;
    const speed = lightingPreset === 'rgb-party' ? 110 : 32;
    const shift = rgbHueShift + t * speed + hueOffset;
    if (ringRef.current) {
      setShiftedHsl(tempColor, 0, shift, 0.85, 0.72);
      ringRef.current.emissive.copy(tempColor);
    }
    if (hubRef.current) {
      setShiftedHsl(tempColor, 0.38, shift, 0.96, 0.56);
      hubRef.current.color.copy(tempColor);
      hubRef.current.emissive.copy(tempColor);
    }
  });

  return (
    <group position={position} rotation={rotation}>
      {/* Brushed white/silver fan frame */}
      <RoundedBox args={[radius * 2.08, radius * 2.08, 0.018]} radius={0.005} smoothness={2}>
        <meshStandardMaterial color="#d2d8e2" roughness={0.42} metalness={0.18} />
      </RoundedBox>
      {/* Inner dark shroud for crisp rainbow ring contrast */}
      <mesh position={[0, 0, 0.008]}>
        <ringGeometry args={[radius * 0.72, radius * 0.96, 32]} />
        <meshStandardMaterial color="#151820" roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
      {/* Vivid multi-color rainbow RGB outer ring (visible from both sides) */}
      <mesh position={[0, 0, 0.01]}>
        <torusGeometry args={[radius * 0.84, 0.0052, 10, 36]} />
        <meshStandardMaterial
          ref={ringRef}
          map={pcRgb ? rainbowTex : null}
          emissiveMap={pcRgb ? rainbowTex : null}
          color={pcRgb ? '#ffffff' : '#2a2d35'}
          emissive={pcRgb ? '#ffffff' : '#000000'}
          emissiveIntensity={pcRgb ? 1.4 : 0}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, 0, -0.01]}>
        <torusGeometry args={[radius * 0.84, 0.0052, 10, 36]} />
        <meshStandardMaterial
          map={pcRgb ? rainbowTex : null}
          emissiveMap={pcRgb ? rainbowTex : null}
          color={pcRgb ? '#ffffff' : '#2a2d35'}
          emissive={pcRgb ? '#ffffff' : '#000000'}
          emissiveIntensity={pcRgb ? 1.25 : 0}
          toneMapped={false}
        />
      </mesh>
      {/* Spinning fan blades & glowing hub */}
      <group ref={bladesRef} position={[0, 0, 0.002]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[radius * 0.24, radius * 0.24, 0.013, 16]} />
          <meshStandardMaterial
            ref={hubRef}
            color={pcRgb ? '#ff2d95' : '#2b2f38'}
            emissive={pcRgb ? '#ff2d95' : '#000000'}
            emissiveIntensity={pcRgb ? 1.25 : 0}
            toneMapped={false}
          />
        </mesh>
        {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
          <mesh
            key={idx}
            rotation={[0.35, 0, (idx * Math.PI * 2) / 7]}
            position={[
              Math.cos((idx * Math.PI * 2) / 7) * radius * 0.46,
              Math.sin((idx * Math.PI * 2) / 7) * radius * 0.46,
              0,
            ]}
          >
            <boxGeometry args={[radius * 0.54, 0.01, 0.003]} />
            <meshStandardMaterial color="#b4bcc8" roughness={0.38} transparent opacity={0.85} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/**
 * Detailed wedge-sculpted miniature white & black supercar on top of the PC.
 * Built facing +Z locally; rotated so nose points toward -Z (wardrobe) and profile faces +X.
 */
function MiniatureLamborghini({
  position,
  rotationY,
}: {
  position: [number, number, number];
  rotationY: number;
}) {
  const car = useDeskItemHandlers('lamborghini');

  const bodyGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.135, 0.013);
    s.lineTo(0.136, 0.013); // Flat splitter bottom
    s.lineTo(0.142, 0.025); // Sharp low nose
    s.lineTo(0.078, 0.041); // Sculpted hood
    s.lineTo(0.018, 0.066); // Raked windshield
    s.lineTo(-0.046, 0.066); // Roofline
    s.lineTo(-0.126, 0.044); // Fastback engine deck
    s.lineTo(-0.138, 0.021); // Rear diffuser
    s.closePath();

    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.104,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.004,
      bevelSegments: 3,
    });
    g.translate(0, 0, -0.052);
    g.rotateY(Math.PI / 2);
    return g;
  }, []);

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      scale={car.isHighlighted ? 1.07 : 1}
      {...car.bind}
    >
      {/* Carbon-black aero splitter & side skirts */}
      <RoundedBox args={[0.118, 0.009, 0.282]} radius={0.003} smoothness={2} position={[0, 0.013, 0]} castShadow>
        <meshStandardMaterial color="#121419" roughness={0.42} metalness={0.35} />
      </RoundedBox>
      {/* Sculpted metallic-pearl white body */}
      <mesh geometry={bodyGeo} castShadow receiveShadow>
        <meshStandardMaterial
          color="#edf1f6"
          roughness={0.18}
          metalness={0.28}
          emissive={car.isHighlighted ? '#38bdf8' : '#000000'}
          emissiveIntensity={car.isHighlighted ? 0.2 : 0}
        />
      </mesh>
      {/* Tinted cockpit canopy */}
      <RoundedBox
        args={[0.086, 0.018, 0.112]}
        radius={0.007}
        smoothness={3}
        position={[0, 0.056, 0.012]}
        rotation={[0.08, 0, 0]}
      >
        <meshStandardMaterial color="#0f1218" roughness={0.1} metalness={0.75} />
      </RoundedBox>
      {/* Black rear engine louvers */}
      <mesh position={[0, 0.052, -0.078]} rotation={[-0.24, 0, 0]}>
        <boxGeometry args={[0.076, 0.005, 0.068]} />
        <meshStandardMaterial color="#14171f" roughness={0.5} metalness={0.4} />
      </mesh>
      {/* Side black air intakes & sculpted door crease */}
      {[-0.057, 0.057].map((sx, idx) => (
        <group key={idx} position={[sx, 0.032, -0.018]}>
          <mesh>
            <boxGeometry args={[0.005, 0.016, 0.054]} />
            <meshStandardMaterial color="#101217" roughness={0.55} />
          </mesh>
          {/* Side mirror */}
          <mesh position={[idx === 0 ? -0.008 : 0.008, 0.016, 0.048]}>
            <boxGeometry args={[0.014, 0.007, 0.01]} />
            <meshStandardMaterial color="#181b22" roughness={0.3} />
          </mesh>
        </group>
      ))}
      {/* Aggressive black GT rear wing & uprights */}
      <RoundedBox args={[0.118, 0.005, 0.026]} radius={0.002} smoothness={2} position={[0, 0.07, -0.124]} castShadow>
        <meshStandardMaterial color="#111318" roughness={0.35} metalness={0.45} />
      </RoundedBox>
      {[-0.032, 0.032].map((ux, idx) => (
        <mesh key={idx} position={[ux, 0.055, -0.122]}>
          <boxGeometry args={[0.004, 0.026, 0.012]} />
          <meshStandardMaterial color="#111318" roughness={0.45} />
        </mesh>
      ))}
      {/* Front LED Y-headlights */}
      {[-0.038, 0.038].map((hx, idx) => (
        <mesh key={idx} position={[hx, 0.026, 0.141]}>
          <boxGeometry args={[0.018, 0.004, 0.004]} />
          <meshStandardMaterial color="#e0f2fe" emissive="#bae6fd" emissiveIntensity={1.15} toneMapped={false} />
        </mesh>
      ))}
      {/* Rear LED taillight bar */}
      <mesh position={[0, 0.036, -0.138]}>
        <boxGeometry args={[0.094, 0.005, 0.004]} />
        <meshStandardMaterial color="#ff1e38" emissive="#ff1e38" emissiveIntensity={1.25} toneMapped={false} />
      </mesh>
      {/* 4 Spoked Wheels */}
      {[
        [-0.057, 0.021, 0.082],
        [0.057, 0.021, 0.082],
        [-0.057, 0.021, -0.082],
        [0.057, 0.021, -0.082],
      ].map(([wx, wy, wz], idx) => (
        <group key={idx} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.021, 0.021, 0.016, 20]} />
            <meshStandardMaterial color="#111317" roughness={0.75} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.013, 0.013, 0.017, 14]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.22} metalness={0.88} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.004, 0.004, 0.018, 10]} />
            <meshStandardMaterial color="#181a20" roughness={0.4} metalness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Panoramic white tempered-glass gaming PC on the right end of the desk (-Z):
 * - Tempered-glass side window faces +X (toward room & chair)
 * - 3 vertical rainbow RGB front fans face -Z (toward wardrobe)
 * - 1 rear rainbow RGB fan at +Z (toward monitors)
 * - Dark interior motherboard/GPU/AIO/RAM/cables + top white/black Lamborghini model
 */
export function GamingPC({ pcRgb: pcRgbProp }: GamingPCProps) {
  const storePcRgb = useRoomStore((s) => s.pcRgb);
  const pcRgb = pcRgbProp ?? storePcRgb;
  const lightingPreset = useRoomStore((s) => s.lightingPreset);
  const rgbHueShift = useRoomStore((s) => s.rgbHueShift);

  const pc = useDeskItemHandlers('gaming-pc');
  const rainbowTex = useMemo(() => createRainbowRingTexture(), []);

  const gpuRgbRef = useRef<THREE.MeshStandardMaterial>(null);
  const pumpRgbRef = useRef<THREE.MeshStandardMaterial>(null);
  const ramRgbRef = useRef<THREE.MeshStandardMaterial>(null);
  const pcLightRef = useRef<THREE.PointLight>(null);
  const tempColor = useMemo(() => new THREE.Color(), []);

  // Curved AIO tubes from CPU block up to top radiator (in YZ plane facing +X)
  const aioTubes = useMemo(() => {
    const c1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, 0.255, 0.01),
      new THREE.Vector3(0.06, 0.285, -0.04),
      new THREE.Vector3(0.04, 0.365, -0.07),
      new THREE.Vector3(0.0, 0.425, -0.03),
    ]);
    const c2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.025, 0.24, 0.015),
      new THREE.Vector3(0.07, 0.26, -0.055),
      new THREE.Vector3(0.045, 0.35, -0.085),
      new THREE.Vector3(0.01, 0.425, -0.05),
    ]);
    return [
      new THREE.TubeGeometry(c1, 20, 0.0055, 8, false),
      new THREE.TubeGeometry(c2, 20, 0.0055, 8, false),
    ];
  }, []);

  // Braided white 24-pin ATX & GPU power cable curves
  const braidedCables = useMemo(() => {
    const atx = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.075, 0.25, -0.05),
      new THREE.Vector3(-0.04, 0.25, -0.075),
      new THREE.Vector3(-0.065, 0.21, -0.09),
      new THREE.Vector3(-0.085, 0.14, -0.08),
    ]);
    const pcie = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, 0.175, -0.02),
      new THREE.Vector3(0.045, 0.14, -0.02),
      new THREE.Vector3(0.02, 0.09, -0.03),
    ]);
    return [
      new THREE.TubeGeometry(atx, 16, 0.008, 8, false),
      new THREE.TubeGeometry(pcie, 16, 0.006, 8, false),
    ];
  }, []);

  useFrame(({ clock }) => {
    if (!pcRgb) return;
    const t = clock.getElapsedTime();
    const speed = lightingPreset === 'rgb-party' ? 110 : 32;
    const shift = rgbHueShift + t * speed;

    if (gpuRgbRef.current) {
      setShiftedHsl(tempColor, 0.5, shift + 40, 0.95, 0.54);
      gpuRgbRef.current.color.copy(tempColor);
      gpuRgbRef.current.emissive.copy(tempColor);
    }
    if (pumpRgbRef.current) {
      setShiftedHsl(tempColor, 0.78, shift + 90, 0.95, 0.54);
      pumpRgbRef.current.color.copy(tempColor);
      pumpRgbRef.current.emissive.copy(tempColor);
    }
    if (ramRgbRef.current) {
      setShiftedHsl(tempColor, 0.15, shift + 160, 0.95, 0.54);
      ramRgbRef.current.color.copy(tempColor);
      ramRgbRef.current.emissive.copy(tempColor);
    }
    if (pcLightRef.current) {
      setShiftedHsl(tempColor, 0.55, shift, 0.85, 0.55);
      pcLightRef.current.color.copy(tempColor);
    }
  });

  // Fits cleanly inside ROOM_ZONES.gamingPc: X[-2.02, -1.50], Y[0.76, 1.38], Z[0.98, 1.38]
  // Case spans X:[-1.89, -1.63] (0.26m), Z:[0.985, 1.375] (0.39m), Y:[0.76, 1.22] (0.46m)
  return (
    <group position={[-1.76, DESK_TOP_Y, 1.18]}>
      <group {...pc.bind}>
        {/* 4 Case feet */}
        {[
          [-0.1, -0.165],
          [-0.1, 0.165],
          [0.1, -0.165],
          [0.1, 0.165],
        ].map(([fx, fz], idx) => (
          <mesh key={idx} position={[fx, 0.01, fz]} castShadow>
            <cylinderGeometry args={[0.017, 0.019, 0.02, 16]} />
            <meshStandardMaterial color="#cfd6e0" roughness={0.4} metalness={0.4} />
          </mesh>
        ))}

        {/* Bottom white steel deck + PSU shroud */}
        <mesh position={[0, 0.032, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.255, 0.024, 0.39]} />
          <meshStandardMaterial
            color="#dde2eb"
            roughness={0.4}
            metalness={0.18}
            emissive={pc.isHighlighted ? '#38bdf8' : '#000000'}
            emissiveIntensity={pc.isHighlighted ? 0.12 : 0}
          />
        </mesh>
        {/* Inner lower PSU shroud */}
        <mesh position={[-0.015, 0.072, 0.02]}>
          <boxGeometry args={[0.2, 0.056, 0.32]} />
          <meshStandardMaterial color="#e5e9f0" roughness={0.45} metalness={0.12} />
        </mesh>

        {/* Top white steel panel + magnetic dust mesh */}
        <mesh position={[0, 0.448, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.255, 0.024, 0.39]} />
          <meshStandardMaterial color="#e0e5ee" roughness={0.38} metalness={0.18} />
        </mesh>
        <mesh position={[0, 0.461, 0]}>
          <boxGeometry args={[0.145, 0.002, 0.28]} />
          <meshStandardMaterial color="#b4bcc8" roughness={0.68} metalness={0.2} />
        </mesh>

        {/* Left-back steel wall (at -X, against desk wall) */}
        <mesh position={[-0.118, 0.24, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.018, 0.395, 0.39]} />
          <meshStandardMaterial color="#d4dae4" roughness={0.42} metalness={0.18} />
        </mesh>
        {/* Dark charcoal interior liner on -X wall so components & RGB pop */}
        <mesh position={[-0.106, 0.24, 0]}>
          <boxGeometry args={[0.006, 0.37, 0.365]} />
          <meshStandardMaterial color="#14171f" roughness={0.65} metalness={0.2} />
        </mesh>

        {/* Rear white frame at +Z (toward monitors) */}
        <mesh position={[0, 0.24, 0.186]} castShadow receiveShadow>
          <boxGeometry args={[0.255, 0.395, 0.018]} />
          <meshStandardMaterial color="#d6dce6" roughness={0.42} metalness={0.18} />
        </mesh>

        {/* White structural corner trim posts */}
        <mesh position={[0.12, 0.24, 0.186]}>
          <boxGeometry args={[0.014, 0.395, 0.014]} />
          <meshStandardMaterial color="#e0e5ee" roughness={0.36} metalness={0.2} />
        </mesh>
        <mesh position={[-0.12, 0.24, -0.186]}>
          <boxGeometry args={[0.014, 0.395, 0.014]} />
          <meshStandardMaterial color="#e0e5ee" roughness={0.36} metalness={0.2} />
        </mesh>

        {/* === INTERNAL HARDWARE (VISIBLE THROUGH +X TEMPERED GLASS) === */}
        {/* ATX Motherboard mounted on -X tray facing +X */}
        <mesh position={[-0.088, 0.25, 0.03]}>
          <boxGeometry args={[0.016, 0.3, 0.24]} />
          <meshStandardMaterial color="#12151c" roughness={0.55} metalness={0.3} />
        </mesh>
        {/* Top AIO Radiator */}
        <mesh position={[-0.01, 0.418, -0.02]}>
          <boxGeometry args={[0.12, 0.03, 0.26]} />
          <meshStandardMaterial color="#cbd2dc" roughness={0.45} metalness={0.3} />
        </mesh>

        {/* 1 Rear Rainbow RGB Fan at +Z (facing -Z toward case interior/monitors) */}
        <RgbRingFan
          position={[-0.015, 0.315, 0.165]}
          rotation={[0, Math.PI, 0]}
          radius={0.052}
          pcRgb={pcRgb}
          hueOffset={200}
          rainbowTex={rainbowTex}
        />

        {/* 3 Vertical Rainbow RGB Front Fans at -Z (facing -Z toward wardrobe, glowing both sides) */}
        {[0.12, 0.24, 0.36].map((fy, idx) => (
          <RgbRingFan
            key={idx}
            position={[0.01, fy, -0.172]}
            rotation={[0, Math.PI, 0]}
            radius={0.052}
            pcRgb={pcRgb}
            hueOffset={idx * 75}
            rainbowTex={rainbowTex}
          />
        ))}

        {/* 3 Vertical Inner-Side Rainbow RGB Fans facing +X (clearly visible through side glass) */}
        {[0.12, 0.24, 0.36].map((fy, idx) => (
          <RgbRingFan
            key={`side-${idx}`}
            position={[-0.075, fy, -0.11]}
            rotation={[0, Math.PI / 2, 0]}
            radius={0.048}
            pcRgb={pcRgb}
            hueOffset={idx * 75 + 30}
            rainbowTex={rainbowTex}
          />
        ))}

        {/* AIO Liquid Cooler CPU Pump Block + Curved Tubes */}
        <mesh position={[-0.068, 0.265, 0.035]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.032, 0.034, 0.026, 24]} />
          <meshStandardMaterial color="#1c2028" roughness={0.3} metalness={0.6} />
        </mesh>
        <mesh position={[-0.054, 0.265, 0.035]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.024, 0.004, 10, 24]} />
          <meshStandardMaterial
            ref={pumpRgbRef}
            color={pcRgb ? '#a855f7' : '#2a2d35'}
            emissive={pcRgb ? '#a855f7' : '#000000'}
            emissiveIntensity={pcRgb ? 1.35 : 0}
            toneMapped={false}
          />
        </mesh>
        {aioTubes.map((geo, idx) => (
          <mesh key={idx} geometry={geo} position={[-0.068, 0.01, 0.035]}>
            <meshStandardMaterial color="#e2e8f0" roughness={0.48} metalness={0.1} />
          </mesh>
        ))}

        {/* 2 RGB RAM Modules */}
        {[-0.015, -0.03].map((rz, idx) => (
          <mesh key={idx} position={[-0.068, 0.27, rz]}>
            <boxGeometry args={[0.022, 0.088, 0.007]} />
            <meshStandardMaterial
              ref={idx === 0 ? ramRgbRef : undefined}
              color={pcRgb ? '#22d3ee' : '#2b2f38'}
              emissive={pcRgb ? '#22d3ee' : '#000000'}
              emissiveIntensity={pcRgb ? 1.3 : 0}
              toneMapped={false}
            />
          </mesh>
        ))}

        {/* Braided PSU Cables */}
        {braidedCables.map((geo, idx) => (
          <mesh key={idx} geometry={geo}>
            <meshStandardMaterial color="#e2e8f0" roughness={0.65} />
          </mesh>
        ))}

        {/* Chunky Horizontal GPU extending toward +X with RGB Accent Strip */}
        <group position={[-0.02, 0.165, 0.02]}>
          <RoundedBox args={[0.105, 0.04, 0.23]} radius={0.006} smoothness={2} castShadow>
            <meshStandardMaterial color="#d8dee8" roughness={0.32} metalness={0.35} />
          </RoundedBox>
          <mesh position={[0.054, 0.005, 0]}>
            <boxGeometry args={[0.004, 0.008, 0.2]} />
            <meshStandardMaterial
              ref={gpuRgbRef}
              color={pcRgb ? '#00f0ff' : '#262932'}
              emissive={pcRgb ? '#00f0ff' : '#000000'}
              emissiveIntensity={pcRgb ? 1.35 : 0}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* Toned-down Internal RGB Point Light */}
        {pcRgb && (
          <pointLight
            ref={pcLightRef}
            position={[0.02, 0.25, -0.02]}
            color="#38bdf8"
            intensity={0.3}
            distance={0.75}
            decay={2}
          />
        )}

        {/* === PANORAMIC TEMPERED GLASS PANELS (+X SIDE & -Z FRONT) === */}
        <mesh position={[0.126, 0.24, 0]} renderOrder={2}>
          <boxGeometry args={[0.004, 0.39, 0.382]} />
          <meshPhysicalMaterial
            color="#b8dcff"
            transparent
            opacity={0.08}
            roughness={0.08}
            metalness={0.08}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, 0.24, -0.193]} renderOrder={2}>
          <boxGeometry args={[0.248, 0.39, 0.004]} />
          <meshPhysicalMaterial
            color="#b8dcff"
            transparent
            opacity={0.08}
            roughness={0.08}
            metalness={0.08}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* === MINIATURE WHITE/BLACK LAMBORGHINI ON TOP OF PC (NOSE POINTING +Z TOWARD MONITORS) === */}
      <MiniatureLamborghini position={[0, 0.46, 0]} rotationY={0} />
    </group>
  );
}

export default GamingPC;

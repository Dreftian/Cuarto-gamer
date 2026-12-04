import * as THREE from 'three';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { useRoomStore } from '../../state/roomStore';
import { ROOM_ZONES } from '../../types/room';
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
 * Single rainbow RGB ring fan (local front faces +Z, optimized segment counts).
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
      <RoundedBox args={[radius * 2.08, radius * 2.08, 0.018]} radius={0.005} smoothness={1}>
        <meshStandardMaterial color="#d2d8e2" roughness={0.42} metalness={0.18} />
      </RoundedBox>
      <mesh position={[0, 0, 0.008]}>
        <ringGeometry args={[radius * 0.72, radius * 0.96, 18]} />
        <meshStandardMaterial color="#151820" roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0, 0.01]}>
        <torusGeometry args={[radius * 0.84, 0.0052, 8, 20]} />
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
        <torusGeometry args={[radius * 0.84, 0.0052, 8, 20]} />
        <meshStandardMaterial
          map={pcRgb ? rainbowTex : null}
          emissiveMap={pcRgb ? rainbowTex : null}
          color={pcRgb ? '#ffffff' : '#2a2d35'}
          emissive={pcRgb ? '#ffffff' : '#000000'}
          emissiveIntensity={pcRgb ? 1.25 : 0}
          toneMapped={false}
        />
      </mesh>
      <group ref={bladesRef} position={[0, 0, 0.002]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[radius * 0.24, radius * 0.24, 0.013, 12]} />
          <meshStandardMaterial
            ref={hubRef}
            color={pcRgb ? '#ff2d95' : '#2b2f38'}
            emissive={pcRgb ? '#ff2d95' : '#000000'}
            emissiveIntensity={pcRgb ? 1.25 : 0}
            toneMapped={false}
          />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((idx) => (
          <mesh
            key={idx}
            rotation={[0.35, 0, (idx * Math.PI * 2) / 6]}
            position={[
              Math.cos((idx * Math.PI * 2) / 6) * radius * 0.46,
              Math.sin((idx * Math.PI * 2) / 6) * radius * 0.46,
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
    s.lineTo(0.136, 0.013);
    s.lineTo(0.142, 0.025);
    s.lineTo(0.078, 0.041);
    s.lineTo(0.018, 0.066);
    s.lineTo(-0.046, 0.066);
    s.lineTo(-0.126, 0.044);
    s.lineTo(-0.138, 0.021);
    s.closePath();

    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.104,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.004,
      bevelSegments: 2,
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
      <RoundedBox args={[0.118, 0.009, 0.282]} radius={0.003} smoothness={1} position={[0, 0.013, 0]}>
        <meshStandardMaterial color="#121419" roughness={0.42} metalness={0.35} />
      </RoundedBox>
      <mesh geometry={bodyGeo}>
        <meshStandardMaterial
          color="#edf1f6"
          roughness={0.18}
          metalness={0.28}
          emissive={car.isHighlighted ? '#38bdf8' : '#000000'}
          emissiveIntensity={car.isHighlighted ? 0.2 : 0}
        />
      </mesh>
      <RoundedBox
        args={[0.086, 0.018, 0.112]}
        radius={0.006}
        smoothness={1}
        position={[0, 0.056, 0.012]}
        rotation={[0.08, 0, 0]}
      >
        <meshStandardMaterial color="#0f1218" roughness={0.1} metalness={0.75} />
      </RoundedBox>
      <mesh position={[0, 0.052, -0.078]} rotation={[-0.24, 0, 0]}>
        <boxGeometry args={[0.076, 0.005, 0.068]} />
        <meshStandardMaterial color="#14171f" roughness={0.5} metalness={0.4} />
      </mesh>
      {[-0.057, 0.057].map((sx, idx) => (
        <group key={idx} position={[sx, 0.032, -0.018]}>
          <mesh>
            <boxGeometry args={[0.005, 0.016, 0.054]} />
            <meshStandardMaterial color="#101217" roughness={0.55} />
          </mesh>
          <mesh position={[idx === 0 ? -0.008 : 0.008, 0.016, 0.048]}>
            <boxGeometry args={[0.014, 0.007, 0.01]} />
            <meshStandardMaterial color="#181b22" roughness={0.3} />
          </mesh>
        </group>
      ))}
      <RoundedBox args={[0.118, 0.005, 0.026]} radius={0.002} smoothness={1} position={[0, 0.07, -0.124]}>
        <meshStandardMaterial color="#111318" roughness={0.35} metalness={0.45} />
      </RoundedBox>
      {[-0.032, 0.032].map((ux, idx) => (
        <mesh key={idx} position={[ux, 0.055, -0.122]}>
          <boxGeometry args={[0.004, 0.026, 0.012]} />
          <meshStandardMaterial color="#111318" roughness={0.45} />
        </mesh>
      ))}
      {[-0.038, 0.038].map((hx, idx) => (
        <mesh key={idx} position={[hx, 0.026, 0.141]}>
          <boxGeometry args={[0.018, 0.004, 0.004]} />
          <meshStandardMaterial color="#e0f2fe" emissive="#bae6fd" emissiveIntensity={1.15} toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[0, 0.036, -0.138]}>
        <boxGeometry args={[0.094, 0.005, 0.004]} />
        <meshStandardMaterial color="#ff1e38" emissive="#ff1e38" emissiveIntensity={1.25} toneMapped={false} />
      </mesh>
      {[
        [-0.057, 0.021, 0.082],
        [0.057, 0.021, 0.082],
        [-0.057, 0.021, -0.082],
        [0.057, 0.021, -0.082],
      ].map(([wx, wy, wz], idx) => (
        <group key={idx} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]}>
          <mesh>
            <cylinderGeometry args={[0.021, 0.021, 0.016, 14]} />
            <meshStandardMaterial color="#111317" roughness={0.75} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.013, 0.013, 0.017, 12]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.22} metalness={0.88} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Panoramic white tempered-glass gaming PC positioned at [-2.01, DESK_TOP_Y, -2.34]
 * inside ROOM_ZONES.gamingPc (X:[-2.27,-1.75], Z:[-2.55,-2.13]):
 * - Tempered-glass side window faces +X (toward room/chair)
 * - 3 vertical rainbow RGB front fans face -Z + 3 inner-side fans
 * - 1 rear rainbow RGB fan at +Z (toward monitors)
 * - Scale car on top facing +Z (toward monitors)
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
      new THREE.TubeGeometry(c1, 14, 0.0055, 6, false),
      new THREE.TubeGeometry(c2, 14, 0.0055, 6, false),
    ];
  }, []);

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
      new THREE.TubeGeometry(atx, 12, 0.008, 6, false),
      new THREE.TubeGeometry(pcie, 12, 0.006, 6, false),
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

  // Dynamic bounds from ROOM_ZONES.gamingPc: X:[-2.65,-2.12], Y:[0.76,1.38], Z:[-1.50,-1.06]
  return (
    <group position={[ROOM_ZONES.gamingPc.center[0], DESK_TOP_Y, ROOM_ZONES.gamingPc.center[2]]}>
      <group {...pc.bind}>
        {[
          [-0.1, -0.165],
          [-0.1, 0.165],
          [0.1, -0.165],
          [0.1, 0.165],
        ].map(([fx, fz], idx) => (
          <mesh key={idx} position={[fx, 0.01, fz]}>
            <cylinderGeometry args={[0.017, 0.019, 0.02, 12]} />
            <meshStandardMaterial color="#cfd6e0" roughness={0.4} metalness={0.4} />
          </mesh>
        ))}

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
        <mesh position={[-0.015, 0.072, 0.02]}>
          <boxGeometry args={[0.2, 0.056, 0.32]} />
          <meshStandardMaterial color="#e5e9f0" roughness={0.45} metalness={0.12} />
        </mesh>

        <mesh position={[0, 0.448, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.255, 0.024, 0.39]} />
          <meshStandardMaterial color="#e0e5ee" roughness={0.38} metalness={0.18} />
        </mesh>
        <mesh position={[0, 0.461, 0]}>
          <boxGeometry args={[0.145, 0.002, 0.28]} />
          <meshStandardMaterial color="#b4bcc8" roughness={0.68} metalness={0.2} />
        </mesh>

        <mesh position={[-0.118, 0.24, 0]} receiveShadow>
          <boxGeometry args={[0.018, 0.395, 0.39]} />
          <meshStandardMaterial color="#d4dae4" roughness={0.42} metalness={0.18} />
        </mesh>
        <mesh position={[-0.106, 0.24, 0]}>
          <boxGeometry args={[0.006, 0.37, 0.365]} />
          <meshStandardMaterial color="#14171f" roughness={0.65} metalness={0.2} />
        </mesh>

        <mesh position={[0, 0.24, 0.186]}>
          <boxGeometry args={[0.255, 0.395, 0.018]} />
          <meshStandardMaterial color="#d6dce6" roughness={0.42} metalness={0.18} />
        </mesh>

        <mesh position={[0.12, 0.24, 0.186]}>
          <boxGeometry args={[0.014, 0.395, 0.014]} />
          <meshStandardMaterial color="#e0e5ee" roughness={0.36} metalness={0.2} />
        </mesh>
        <mesh position={[-0.12, 0.24, -0.186]}>
          <boxGeometry args={[0.014, 0.395, 0.014]} />
          <meshStandardMaterial color="#e0e5ee" roughness={0.36} metalness={0.2} />
        </mesh>

        {/* === INTERNAL HARDWARE === */}
        <mesh position={[-0.088, 0.25, 0.03]}>
          <boxGeometry args={[0.016, 0.3, 0.24]} />
          <meshStandardMaterial color="#12151c" roughness={0.55} metalness={0.3} />
        </mesh>
        <mesh position={[-0.01, 0.418, -0.02]}>
          <boxGeometry args={[0.12, 0.03, 0.26]} />
          <meshStandardMaterial color="#cbd2dc" roughness={0.45} metalness={0.3} />
        </mesh>

        {/* 1 Rear Rainbow RGB Fan at +Z (toward monitors) */}
        <RgbRingFan
          position={[-0.015, 0.315, 0.165]}
          rotation={[0, Math.PI, 0]}
          radius={0.052}
          pcRgb={pcRgb}
          hueOffset={200}
          rainbowTex={rainbowTex}
        />

        {/* 3 Vertical Rainbow RGB Front Fans at -Z */}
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

        {/* 3 Vertical Inner-Side Rainbow RGB Fans facing +X */}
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
          <cylinderGeometry args={[0.032, 0.034, 0.026, 16]} />
          <meshStandardMaterial color="#1c2028" roughness={0.3} metalness={0.6} />
        </mesh>
        <mesh position={[-0.054, 0.265, 0.035]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.024, 0.004, 8, 16]} />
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

        {braidedCables.map((geo, idx) => (
          <mesh key={idx} geometry={geo}>
            <meshStandardMaterial color="#e2e8f0" roughness={0.65} />
          </mesh>
        ))}

        <group position={[-0.02, 0.165, 0.02]}>
          <RoundedBox args={[0.105, 0.04, 0.23]} radius={0.006} smoothness={1}>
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

      {/* === MINIATURE WHITE/BLACK LAMBORGHINI ON TOP OF PC (FACING +Z TOWARD MONITORS) === */}
      <MiniatureLamborghini position={[0, 0.46, 0]} rotationY={0} />
    </group>
  );
}

export default GamingPC;

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { MeshReflectorMaterial, RoundedBox } from '@react-three/drei';
import { useRoomStore } from '../../state/roomStore';
import { getRoomTextures } from '../../textures/proceduralTextures';
import { ROOM_ZONES } from '../../types/room';
import { useBathroomInteraction } from './useBathroomInteraction';

/**
 * Genera una geometría plana con esquinas redondeadas para el espejo LED sin marco.
 */
function createRoundedRectGeometry(width: number, height: number, radius: number): THREE.ShapeGeometry {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);
  const shape = new THREE.Shape();

  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  return new THREE.ShapeGeometry(shape, 16);
}

/**
 * Crea un marco rectangular redondeado hueco (aro LED trasero del espejo).
 */
function createRoundedRingGeometry(
  outerW: number,
  outerH: number,
  outerR: number,
  thickness: number,
): THREE.ShapeGeometry {
  const hw = outerW / 2;
  const hh = outerH / 2;
  const r = Math.min(outerR, hw, hh);
  const shape = new THREE.Shape();

  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const ihw = hw - thickness;
  const ihh = hh - thickness;
  const ir = Math.max(0.005, r - thickness * 0.6);
  const hole = new THREE.Path();
  hole.moveTo(-ihw + ir, -ihh);
  hole.lineTo(ihw - ir, -ihh);
  hole.quadraticCurveTo(ihw, -ihh, ihw, -ihh + ir);
  hole.lineTo(ihw, ihh - ir);
  hole.quadraticCurveTo(ihw, ihh, ihw - ir, ihh);
  hole.lineTo(-ihw + ir, ihh);
  hole.quadraticCurveTo(-ihw, ihh, -ihw, ihh - ir);
  hole.lineTo(-ihw, -ihh + ir);
  hole.quadraticCurveTo(-ihw, -ihh, -ihw + ir, -ihh);
  shape.holes.push(hole);

  return new THREE.ShapeGeometry(shape, 16);
}

const SHOWER_NOZZLE_OFFSETS: readonly [number, number][] = [
  [-0.1, -0.1],
  [0, -0.1],
  [0.1, -0.1],
  [-0.1, 0],
  [0, 0],
  [0.1, 0],
  [-0.1, 0.1],
  [0, 0.1],
  [0.1, 0.1],
  [-0.05, -0.05],
  [0.05, -0.05],
  [-0.05, 0.05],
  [0.05, 0.05],
];

const DROPLET_SEEDS: readonly { x: number; z: number; phase: number; speed: number }[] = Array.from(
  { length: 24 },
  (_, i) => ({
    x: (((i * 37) % 100) / 100 - 0.5) * 0.24,
    z: (((i * 61) % 100) / 100 - 0.5) * 0.24,
    phase: (i * 0.17) % 1,
    speed: 1.55 + (i % 5) * 0.18,
  }),
);

/**
 * Mueble de baño flotante con lavabo tipo vessel, grifería cascada negra mate,
 * flujo de agua animado y espejo LED retroiluminado.
 */
export function BathroomVanityAndMirror() {
  const textures = useMemo(() => getRoomTextures(), []);
  const toggle = useRoomStore((s) => s.toggle);
  const faucetWater = useRoomStore((s) => s.faucetWater);
  const bathroomMirrorLed = useRoomStore((s) => s.bathroomMirrorLed);
  const bathroomLight = useRoomStore((s) => s.bathroomLight);

  const vanityHit = useBathroomInteraction({
    itemId: 'bathroom-vanity',
    onActivate: () => toggle('faucetWater'),
  });
  const mirrorHit = useBathroomInteraction({
    itemId: 'bathroom-mirror',
    onActivate: () => toggle('bathroomMirrorLed'),
  });

  const vanityZone = ROOM_ZONES.bathroomVanity;
  const mirrorZone = ROOM_ZONES.bathroomMirror;

  const vanityCenterZ = vanityZone.center[2]; // 3.35
  const mirrorCenterY = mirrorZone.center[1]; // 1.575
  const mirrorCenterZ = mirrorZone.center[2]; // 3.35
  const mirrorW = mirrorZone.size[2] - 0.04; // 0.86
  const mirrorH = mirrorZone.size[1] - 0.05; // 1.00

  const mirrorGeos = useMemo(
    () => ({
      glass: createRoundedRectGeometry(mirrorW, mirrorH, 0.045),
      halo: createRoundedRingGeometry(mirrorW + 0.036, mirrorH + 0.036, 0.055, 0.032),
      backplate: createRoundedRectGeometry(mirrorW - 0.02, mirrorH - 0.02, 0.04),
    }),
    [mirrorW, mirrorH],
  );

  const faucetStreamRef = useRef<THREE.Mesh>(null);
  const faucetSplashRef = useRef<THREE.Mesh>(null);
  const faucetLeverRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (faucetLeverRef.current) {
      const targetAngle = faucetWater ? -0.35 : 0;
      faucetLeverRef.current.rotation.z = THREE.MathUtils.damp(
        faucetLeverRef.current.rotation.z,
        targetAngle,
        10,
        delta,
      );
    }
    if (faucetWater) {
      if (faucetStreamRef.current) {
        const pulse = 0.92 + Math.sin(t * 22) * 0.08;
        faucetStreamRef.current.scale.set(pulse, 1, 0.94 + Math.cos(t * 17) * 0.06);
      }
      if (faucetSplashRef.current) {
        const ring = 0.88 + Math.sin(t * 14) * 0.14;
        faucetSplashRef.current.scale.set(ring, ring, 1);
      }
    }
  });

  const vanityHighlight = vanityHit.isHovered || vanityHit.isSelected ? 0.12 : 0;
  const mirrorHighlight = mirrorHit.isHovered || mirrorHit.isSelected;

  return (
    <group name="bathroom-vanity-and-mirror">
      {/* ==================== MUEBLE FLOTANTE + LAVABO VESSEL ==================== */}
      <group name="floating-vanity" {...vanityHit.handlers}>
        {/* Cuerpo principal en nogal oscuro suspendido (Y: 0.44..0.74) */}
        <RoundedBox
          args={[0.51, 0.3, 0.98]}
          radius={0.01}
          smoothness={2}
          position={[0.21, 0.59, vanityCenterZ]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            map={textures.woodDoor.map}
            roughnessMap={textures.woodDoor.roughnessMap}
            color={vanityHighlight > 0 ? '#785840' : '#5c412e'}
            roughness={0.58}
          />
        </RoundedBox>

        {/* Dos frentes de cajón modernos blanco satinado con separación minimalista */}
        {[-0.242, 0.242].map((dz, idx) => (
          <group key={idx} position={[0.472, 0.59, vanityCenterZ + dz]}>
            <RoundedBox args={[0.022, 0.278, 0.472]} radius={0.006} smoothness={2} castShadow>
              <meshStandardMaterial
                color="#eceff4"
                roughness={0.32}
                metalness={0.05}
                emissive={vanityHighlight > 0 ? '#38bdf8' : '#000000'}
                emissiveIntensity={vanityHighlight}
              />
            </RoundedBox>
            {/* Ranura uñero superior negra mate */}
            <mesh position={[0.008, 0.124, 0]}>
              <boxGeometry args={[0.012, 0.018, 0.36]} />
              <meshStandardMaterial color="#181a20" roughness={0.5} metalness={0.4} />
            </mesh>
          </group>
        ))}

        {/* Luz LED inferior del mueble flotante */}
        <mesh position={[0.2, 0.436, vanityCenterZ]}>
          <boxGeometry args={[0.38, 0.008, 0.9]} />
          <meshStandardMaterial
            color={bathroomLight ? '#67e8f9' : '#181a20'}
            emissive={bathroomLight ? '#38bdf8' : '#000000'}
            emissiveIntensity={bathroomLight ? 1.55 : 0}
          />
        </mesh>

        {/* Cubierta de piedra oscura vetada (Y: 0.74..0.78) */}
        <RoundedBox
          args={[0.54, 0.04, 1.0]}
          radius={0.008}
          smoothness={2}
          position={[0.225, 0.76, vanityCenterZ]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            map={textures.bathroomTile.map}
            roughnessMap={textures.bathroomTile.roughnessMap}
            color="#20242d"
            roughness={0.28}
            metalness={0.1}
          />
        </RoundedBox>

        {/* Lavabo Vessel Cerámico Blanco (Y: 0.78..0.895) */}
        <group position={[0.29, 0.78, vanityCenterZ]} name="vessel-sink">
          {/* Base exterior */}
          <RoundedBox args={[0.33, 0.022, 0.48]} radius={0.008} smoothness={2} position={[0, 0.011, 0]} castShadow>
            <meshStandardMaterial color="#f8fafc" roughness={0.14} metalness={0.04} />
          </RoundedBox>
          {/* Paredes laterales esculpidas */}
          <RoundedBox args={[0.026, 0.105, 0.48]} radius={0.01} smoothness={2} position={[-0.152, 0.062, 0]} castShadow>
            <meshStandardMaterial color="#ffffff" roughness={0.12} metalness={0.04} />
          </RoundedBox>
          <RoundedBox args={[0.026, 0.105, 0.48]} radius={0.01} smoothness={2} position={[0.152, 0.062, 0]} castShadow>
            <meshStandardMaterial color="#ffffff" roughness={0.12} metalness={0.04} />
          </RoundedBox>
          <RoundedBox args={[0.33, 0.105, 0.026]} radius={0.01} smoothness={2} position={[0, 0.062, -0.227]} castShadow>
            <meshStandardMaterial color="#ffffff" roughness={0.12} metalness={0.04} />
          </RoundedBox>
          <RoundedBox args={[0.33, 0.105, 0.026]} radius={0.01} smoothness={2} position={[0, 0.062, 0.227]} castShadow>
            <meshStandardMaterial color="#ffffff" roughness={0.12} metalness={0.04} />
          </RoundedBox>
          {/* Interior cerámico y desagüe negro mate */}
          <mesh position={[0, 0.023, 0]}>
            <boxGeometry args={[0.28, 0.006, 0.43]} />
            <meshStandardMaterial color="#e8edf5" roughness={0.18} />
          </mesh>
          <mesh position={[0, 0.027, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.005, 20]} />
            <meshStandardMaterial color="#181a20" roughness={0.35} metalness={0.75} />
          </mesh>

          {/* Espejo de agua dentro del lavabo cuando la llave está abierta */}
          {faucetWater && (
            <mesh ref={faucetSplashRef} rotation={[-Math.PI / 2, 0, 0]} position={[-0.08, 0.032, 0]}>
              <ringGeometry args={[0.012, 0.075, 24]} />
              <meshStandardMaterial
                color="#bae6fd"
                transparent
                opacity={0.55}
                roughness={0.08}
                metalness={0.15}
              />
            </mesh>
          )}
        </group>

        {/* Grifería Cascada Alta Negro Mate */}
        <group position={[0.06, 0.78, vanityCenterZ]} name="waterfall-faucet">
          {/* Base escudete */}
          <mesh position={[0, 0.006, 0]} castShadow>
            <boxGeometry args={[0.048, 0.012, 0.048]} />
            <meshStandardMaterial color="#15171c" roughness={0.32} metalness={0.85} />
          </mesh>
          {/* Cuerpo vertical */}
          <mesh position={[0, 0.125, 0]} castShadow>
            <boxGeometry args={[0.034, 0.24, 0.034]} />
            <meshStandardMaterial color="#181a20" roughness={0.34} metalness={0.85} />
          </mesh>
          {/* Pico cascada */}
          <mesh position={[0.078, 0.228, 0]} castShadow>
            <boxGeometry args={[0.14, 0.014, 0.034]} />
            <meshStandardMaterial color="#181a20" roughness={0.32} metalness={0.88} />
          </mesh>
          {/* Maneral lateral */}
          <mesh ref={faucetLeverRef} position={[0, 0.16, 0.028]} castShadow>
            <boxGeometry args={[0.055, 0.012, 0.014]} />
            <meshStandardMaterial color="#272a33" roughness={0.28} metalness={0.9} />
          </mesh>
        </group>

        {/* Chorro de agua animado del lavamanos */}
        {faucetWater && (
          <group position={[0.185, 0.904, vanityCenterZ]}>
            <mesh ref={faucetStreamRef}>
              <boxGeometry args={[0.012, 0.195, 0.026]} />
              <meshStandardMaterial
                color="#cceeff"
                emissive="#38bdf8"
                emissiveIntensity={0.25}
                transparent
                opacity={0.62}
                roughness={0.06}
                metalness={0.12}
              />
            </mesh>
            <pointLight position={[0.05, -0.02, 0]} color="#7dd3fc" intensity={0.22} distance={0.7} />
          </group>
        )}

        {/* Dispensador de jabón ámbar/negro */}
        <group position={[0.16, 0.78, vanityCenterZ - 0.37]}>
          <mesh position={[0, 0.055, 0]} castShadow>
            <cylinderGeometry args={[0.032, 0.034, 0.11, 20]} />
            <meshStandardMaterial color="#78350f" roughness={0.22} metalness={0.1} transparent opacity={0.88} />
          </mesh>
          <mesh position={[0, 0.122, 0]} castShadow>
            <cylinderGeometry args={[0.012, 0.014, 0.028, 14]} />
            <meshStandardMaterial color="#14161a" roughness={0.35} metalness={0.85} />
          </mesh>
          <mesh position={[0.018, 0.132, 0]} castShadow>
            <boxGeometry args={[0.034, 0.008, 0.01]} />
            <meshStandardMaterial color="#14161a" roughness={0.35} metalness={0.85} />
          </mesh>
        </group>

        {/* Toallas de mano dobladas sobre bandeja oscura */}
        <group position={[0.25, 0.78, vanityCenterZ + 0.36]}>
          <mesh position={[0, 0.008, 0]} receiveShadow>
            <boxGeometry args={[0.2, 0.014, 0.24]} />
            <meshStandardMaterial color="#17191f" roughness={0.75} />
          </mesh>
          <RoundedBox args={[0.16, 0.036, 0.19]} radius={0.012} smoothness={2} position={[0, 0.032, 0]} castShadow>
            <meshStandardMaterial color="#2b303a" roughness={0.92} />
          </RoundedBox>
          <RoundedBox args={[0.145, 0.032, 0.175]} radius={0.012} smoothness={2} position={[0, 0.065, 0]} castShadow>
            <meshStandardMaterial color="#f1f5f9" roughness={0.9} />
          </RoundedBox>
        </group>
      </group>

      {/* ==================== ESPEJO LED RETROILUMINADO ==================== */}
      <group
        position={[-0.018, mirrorCenterY, mirrorCenterZ]}
        name="backlit-bathroom-mirror"
        {...mirrorHit.handlers}
      >
        {/* Halo LED trasero (cálido-cian elegante) */}
        <mesh
          geometry={mirrorGeos.halo}
          rotation={[0, Math.PI / 2, 0]}
          position={[-0.014, 0, 0]}
        >
          <meshStandardMaterial
            color={bathroomMirrorLed ? '#e0f7ff' : '#1f232c'}
            emissive={bathroomMirrorLed ? '#7dd3fc' : '#000000'}
            emissiveIntensity={bathroomMirrorLed ? 1.85 : 0}
            roughness={0.35}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Respaldo estructural negro mate */}
        <mesh
          geometry={mirrorGeos.backplate}
          rotation={[0, Math.PI / 2, 0]}
          position={[-0.008, 0, 0]}
          castShadow
        >
          <meshStandardMaterial
            color={mirrorHighlight ? '#38bdf8' : '#14171f'}
            roughness={0.45}
            metalness={0.7}
          />
        </mesh>

        {/* Superficie reflectante del espejo (mira hacia +X) */}
        <mesh geometry={mirrorGeos.glass} rotation={[0, Math.PI / 2, 0]} position={[0.002, 0, 0]}>
          <MeshReflectorMaterial
            mirror={0.9}
            blur={[24, 24]}
            resolution={256}
            mixBlur={0.18}
            mixStrength={1}
            roughness={0.04}
            metalness={0.92}
            color={mirrorHighlight ? '#eef8ff' : '#e2e8f0'}
          />
        </mesh>

        {bathroomMirrorLed && (
          <pointLight
            position={[0.38, 0, 0]}
            color="#e0f2fe"
            intensity={0.95}
            distance={2.2}
            decay={2}
          />
        )}
      </group>
    </group>
  );
}

/**
 * Sanitario moderno de una pieza con placa de descarga en pared y portarrollos negro mate.
 */
export function BathroomToilet() {
  const toiletHit = useBathroomInteraction({ itemId: 'bathroom-toilet' });
  const toiletZone = ROOM_ZONES.bathroomToilet;
  const centerZ = toiletZone.center[2]; // 4.46
  const highlight = toiletHit.isHovered || toiletHit.isSelected ? 0.14 : 0;

  return (
    <group name="bathroom-toilet" position={[0, 0, centerZ]} {...toiletHit.handlers}>
      {/* Base cerámica envolvente de una pieza */}
      <RoundedBox
        args={[0.56, 0.36, 0.38]}
        radius={0.06}
        smoothness={3}
        position={[0.26, 0.18, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#f8fafc"
          roughness={0.16}
          metalness={0.04}
          emissive={highlight > 0 ? '#38bdf8' : '#000000'}
          emissiveIntensity={highlight}
        />
      </RoundedBox>

      {/* Taza superior redondeada */}
      <mesh position={[0.38, 0.36, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.19, 0.165, 0.12, 24]} />
        <meshStandardMaterial color="#ffffff" roughness={0.12} metalness={0.04} />
      </mesh>

      {/* Tapa y asiento delgado soft-close */}
      <mesh position={[0.37, 0.43, 0]} castShadow>
        <cylinderGeometry args={[0.192, 0.192, 0.026, 24]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.18} />
      </mesh>

      {/* Tanque integrado de perfil bajo */}
      <RoundedBox
        args={[0.2, 0.44, 0.37]}
        radius={0.035}
        smoothness={3}
        position={[0.075, 0.54, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#ffffff" roughness={0.14} metalness={0.04} />
      </RoundedBox>

      {/* Botón superior de doble descarga negro mate */}
      <mesh position={[0.075, 0.765, 0]}>
        <cylinderGeometry args={[0.022, 0.022, 0.01, 18]} />
        <meshStandardMaterial color="#181a20" roughness={0.35} metalness={0.85} />
      </mesh>

      {/* Placa minimalista de descarga empotrada en pared */}
      <group position={[-0.038, 0.96, 0]}>
        <RoundedBox args={[0.012, 0.13, 0.21]} radius={0.004} smoothness={2}>
          <meshStandardMaterial color="#181b22" roughness={0.34} metalness={0.82} />
        </RoundedBox>
        <mesh position={[0.008, 0, -0.04]}>
          <boxGeometry args={[0.006, 0.07, 0.055]} />
          <meshStandardMaterial color="#2c313d" roughness={0.3} metalness={0.9} />
        </mesh>
        <mesh position={[0.008, 0, 0.04]}>
          <boxGeometry args={[0.006, 0.07, 0.038]} />
          <meshStandardMaterial color="#2c313d" roughness={0.3} metalness={0.9} />
        </mesh>
      </group>

      {/* Portarrollos negro mate junto al sanitario */}
      <group position={[-0.02, 0.62, -0.35]}>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.045, 0.045, 0.02]} />
          <meshStandardMaterial color="#15171c" roughness={0.38} metalness={0.85} />
        </mesh>
        <mesh position={[0.055, 0, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 0.13, 12]} />
          <meshStandardMaterial color="#15171c" roughness={0.38} metalness={0.85} />
        </mesh>
        <mesh position={[0.055, 0, 0.06]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.048, 0.048, 0.1, 20]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.88} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Regadera walk-in con cancel de cristal templado, marco negro mate, nicho iluminado
 * con botellas, regadera tipo lluvia + teléfono manual, coladera lineal y flujo animado.
 */
export function BathroomShower() {
  const toggle = useRoomStore((s) => s.toggle);
  const showerWater = useRoomStore((s) => s.showerWater);
  const bathroomLight = useRoomStore((s) => s.bathroomLight);

  const showerHit = useBathroomInteraction({
    itemId: 'bathroom-shower',
    onActivate: () => toggle('showerWater'),
  });

  const dropletsRef = useRef<(THREE.Mesh | null)[]>([]);
  const streamCoreRef = useRef<THREE.Group>(null);
  const splashDiscRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!showerWater) return;
    const t = clock.getElapsedTime();

    if (streamCoreRef.current) {
      const shimmer = 0.94 + Math.sin(t * 20) * 0.06;
      streamCoreRef.current.scale.set(shimmer, 1, shimmer);
    }

    if (splashDiscRef.current) {
      const s = 0.9 + Math.sin(t * 15) * 0.12;
      splashDiscRef.current.scale.set(s, s, 1);
    }

    dropletsRef.current.forEach((mesh, idx) => {
      if (!mesh) return;
      const seed = DROPLET_SEEDS[idx];
      const cycle = (t * seed.speed + seed.phase) % 1;
      mesh.position.y = 2.28 - cycle * 2.22;
      mesh.position.x = seed.x;
      mesh.position.z = seed.z;
    });
  });

  const showerZone = ROOM_ZONES.bathroomShower;
  const bathroomZone = ROOM_ZONES.bathroom;
  const showerMinX = showerZone.min[0]; // 0.92
  const showerMinZ = showerZone.min[2]; // 4.00
  const showerMaxZ = showerZone.max[2]; // 5.13
  const showerCenterX = showerZone.center[0]; // 1.45
  const showerCenterZ = showerZone.center[2]; // 4.565
  const showerWidth = showerZone.size[0]; // 1.06
  const showerDepth = showerZone.size[2]; // 1.13
  const rightWallX = bathroomZone.max[0]; // 2.00
  const backWallZ = bathroomZone.max[2]; // 5.15
  const headX = showerCenterX + 0.04; // 1.49
  const headZ = showerCenterZ + 0.12; // 4.685

  const glassHighlight = showerHit.isHovered || showerHit.isSelected;
  const frameColor = glassHighlight ? '#38bdf8' : '#14161b';

  return (
    <group name="bathroom-walk-in-shower" {...showerHit.handlers}>
      {/* Base / charola de piedra oscura con desnivel sutil y coladera lineal */}
      <mesh position={[showerCenterX, 0.01, showerCenterZ]} receiveShadow>
        <boxGeometry args={[showerWidth, 0.02, showerDepth]} />
        <meshStandardMaterial color="#1a1d24" roughness={showerWater ? 0.18 : 0.55} metalness={0.12} />
      </mesh>
      {/* Sardinel / perfil negro delimitador */}
      <mesh position={[showerCenterX, 0.024, showerMinZ + 0.01]} receiveShadow>
        <boxGeometry args={[showerWidth + 0.01, 0.028, 0.032]} />
        <meshStandardMaterial color="#12141a" roughness={0.45} metalness={0.5} />
      </mesh>
      {/* Coladera lineal acero cepillado negro junto a pared trasera */}
      <mesh position={[showerCenterX, 0.022, showerMaxZ - 0.12]} receiveShadow>
        <boxGeometry args={[showerWidth - 0.18, 0.005, 0.065]} />
        <meshStandardMaterial color="#272b35" roughness={0.28} metalness={0.85} />
      </mesh>

      {/* ==================== CANCEL DE CRISTAL TEMPLADO + MARCO NEGRO ==================== */}
      {/* Mampara lateral (separa sanitario y ducha) */}
      <group position={[showerMinX + 0.01, 1.13, showerCenterZ]}>
        <mesh>
          <boxGeometry args={[0.012, 2.2, showerDepth - 0.03]} />
          <meshStandardMaterial
            color="#bce7ee"
            transparent
            opacity={0.22}
            roughness={0.06}
            metalness={0.12}
            depthWrite={false}
          />
        </mesh>
        {/* Perfiles U negro mate */}
        <mesh position={[0, -1.1, 0]}>
          <boxGeometry args={[0.024, 0.024, showerDepth - 0.01]} />
          <meshStandardMaterial color={frameColor} roughness={0.4} metalness={0.8} />
        </mesh>
        <mesh position={[0, 1.1, 0]}>
          <boxGeometry args={[0.024, 0.024, showerDepth - 0.01]} />
          <meshStandardMaterial color={frameColor} roughness={0.4} metalness={0.8} />
        </mesh>
        <mesh position={[0, 0, -(showerDepth - 0.02) / 2]}>
          <boxGeometry args={[0.024, 2.22, 0.024]} />
          <meshStandardMaterial color={frameColor} roughness={0.4} metalness={0.8} />
        </mesh>
        <mesh position={[0, 0, (showerDepth - 0.02) / 2]}>
          <boxGeometry args={[0.024, 2.22, 0.024]} />
          <meshStandardMaterial color={frameColor} roughness={0.4} metalness={0.8} />
        </mesh>
      </group>

      {/* Mampara frontal Z = 4.01 (X: 0.93..1.51, acceso abierto en X: 1.51..2.00) */}
      <group position={[showerMinX + 0.3, 1.13, showerMinZ + 0.01]}>
        <mesh>
          <boxGeometry args={[0.56, 2.2, 0.012]} />
          <meshStandardMaterial
            color="#bce7ee"
            transparent
            opacity={0.22}
            roughness={0.06}
            metalness={0.12}
            depthWrite={false}
          />
        </mesh>
        {/* Marco perimetral negro mate */}
        <mesh position={[0, -1.1, 0]}>
          <boxGeometry args={[0.58, 0.024, 0.024]} />
          <meshStandardMaterial color={frameColor} roughness={0.4} metalness={0.8} />
        </mesh>
        <mesh position={[0, 1.1, 0]}>
          <boxGeometry args={[0.58, 0.024, 0.024]} />
          <meshStandardMaterial color={frameColor} roughness={0.4} metalness={0.8} />
        </mesh>
        <mesh position={[0.285, 0, 0]}>
          <boxGeometry args={[0.024, 2.22, 0.024]} />
          <meshStandardMaterial color={frameColor} roughness={0.4} metalness={0.8} />
        </mesh>
        {/* Barra estabilizadora superior cruzando hacia pared derecha */}
        <mesh position={[0.53, 1.1, 0]}>
          <boxGeometry args={[0.49, 0.018, 0.018]} />
          <meshStandardMaterial color={frameColor} roughness={0.38} metalness={0.85} />
        </mesh>
      </group>

      {/* ==================== NICHO EMPOTRADO ILUMINADO CON BOTELLAS ==================== */}
      <group position={[1.6, 1.27, backWallZ + 0.025]} name="shower-shampoo-niche">
        {/* Fondo del nicho empotrado */}
        <mesh position={[0, 0, 0.045]} receiveShadow>
          <boxGeometry args={[0.52, 0.42, 0.016]} />
          <meshStandardMaterial color="#1b1e26" roughness={0.62} />
        </mesh>
        {/* Repisa inferior, superior y laterales del nicho */}
        <mesh position={[0, -0.205, 0]} receiveShadow>
          <boxGeometry args={[0.54, 0.02, 0.1]} />
          <meshStandardMaterial color="#151820" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.205, 0]}>
          <boxGeometry args={[0.54, 0.02, 0.1]} />
          <meshStandardMaterial color="#151820" roughness={0.45} />
        </mesh>
        <mesh position={[-0.26, 0, 0]}>
          <boxGeometry args={[0.02, 0.42, 0.1]} />
          <meshStandardMaterial color="#151820" roughness={0.45} />
        </mesh>
        <mesh position={[0.26, 0, 0]}>
          <boxGeometry args={[0.02, 0.42, 0.1]} />
          <meshStandardMaterial color="#151820" roughness={0.45} />
        </mesh>

        {/* Tira LED cálida empotrada en el techo del nicho */}
        <mesh position={[0, 0.19, 0.005]}>
          <boxGeometry args={[0.48, 0.01, 0.018]} />
          <meshStandardMaterial
            color={bathroomLight ? '#fde68a' : '#262932'}
            emissive={bathroomLight ? '#fbbf24' : '#000000'}
            emissiveIntensity={bathroomLight ? 1.8 : 0}
          />
        </mesh>
        {bathroomLight && (
          <pointLight position={[0, 0.06, -0.1]} color="#fde68a" intensity={0.42} distance={1.3} />
        )}

        {/* 3 botellas de shampoo / acondicionador / gel */}
        {[
          { x: -0.14, h: 0.19, r: 0.032, color: '#78350f', pump: true },
          { x: 0, h: 0.22, r: 0.034, color: '#1e293b', pump: true },
          { x: 0.14, h: 0.16, r: 0.03, color: '#cbd5e1', pump: false },
        ].map((b, idx) => (
          <group key={idx} position={[b.x, -0.195 + b.h / 2, -0.005]}>
            <mesh castShadow>
              <cylinderGeometry args={[b.r, b.r, b.h, 18]} />
              <meshStandardMaterial color={b.color} roughness={0.28} metalness={0.08} />
            </mesh>
            <mesh position={[0, b.h / 2 + 0.016, 0]}>
              <cylinderGeometry args={[0.01, 0.012, 0.032, 12]} />
              <meshStandardMaterial color="#111318" roughness={0.4} metalness={0.75} />
            </mesh>
            {b.pump && (
              <mesh position={[0, b.h / 2 + 0.034, -0.012]}>
                <boxGeometry args={[0.01, 0.008, 0.028]} />
                <meshStandardMaterial color="#111318" roughness={0.4} metalness={0.75} />
              </mesh>
            )}
          </group>
        ))}
      </group>

      {/* ==================== REGADERA TIPO LLUVIA + TELEFONO MANUAL ==================== */}
      {/* Brazo superior y cabezal lluvia */}
      <group position={[headX, 2.34, headZ]} name="rainfall-showerhead">
        <mesh position={[0, 0.25, 0]} castShadow>
          <cylinderGeometry args={[0.014, 0.014, 0.5, 16]} />
          <meshStandardMaterial color="#15171c" roughness={0.32} metalness={0.88} />
        </mesh>
        <mesh position={[0, 0.495, 0]}>
          <cylinderGeometry args={[0.034, 0.034, 0.01, 20]} />
          <meshStandardMaterial color="#15171c" roughness={0.32} metalness={0.88} />
        </mesh>
        <RoundedBox args={[0.34, 0.018, 0.34]} radius={0.006} smoothness={2} castShadow>
          <meshStandardMaterial color="#16181e" roughness={0.28} metalness={0.9} />
        </RoundedBox>
        <mesh position={[0, -0.01, 0]}>
          <boxGeometry args={[0.3, 0.004, 0.3]} />
          <meshStandardMaterial color="#2c313c" roughness={0.35} metalness={0.85} />
        </mesh>
      </group>

      {/* Mezcladora termostática + regadera de mano en pared derecha (X = rightWallX - 0.02) */}
      <group position={[rightWallX - 0.02, 1.12, showerCenterZ + 0.08]} name="shower-mixer-and-wand">
        <RoundedBox args={[0.018, 0.24, 0.1]} radius={0.006} smoothness={2}>
          <meshStandardMaterial color="#15171c" roughness={0.32} metalness={0.88} />
        </RoundedBox>
        <mesh position={[-0.025, 0.05, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.022, 0.022, 0.04, 18]} />
          <meshStandardMaterial color="#232730" roughness={0.28} metalness={0.9} />
        </mesh>
        <mesh position={[-0.025, -0.05, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.022, 0.022, 0.04, 18]} />
          <meshStandardMaterial color="#232730" roughness={0.28} metalness={0.9} />
        </mesh>

        {/* Barra vertical y teléfono manual */}
        <mesh position={[-0.035, 0.34, -0.22]}>
          <cylinderGeometry args={[0.009, 0.009, 0.62, 12]} />
          <meshStandardMaterial color="#181a20" roughness={0.32} metalness={0.88} />
        </mesh>
        <mesh position={[-0.065, 0.45, -0.22]} rotation={[0, 0, 0.22]}>
          <cylinderGeometry args={[0.014, 0.01, 0.22, 14]} />
          <meshStandardMaterial color="#181a20" roughness={0.32} metalness={0.88} />
        </mesh>
      </group>

      {/* ==================== FLUJO DE AGUA ANIMADO DE LA REGADERA ==================== */}
      {showerWater && (
        <group position={[headX, 0, headZ]} name="shower-water-stream">
          {/* Hilos de lluvia continua desde boquillas */}
          <group ref={streamCoreRef}>
            {SHOWER_NOZZLE_OFFSETS.map(([nx, nz], idx) => (
              <mesh key={idx} position={[nx, 1.18, nz]}>
                <cylinderGeometry args={[0.0032, 0.0024, 2.28, 6]} />
                <meshStandardMaterial
                  color="#bae6fd"
                  emissive="#38bdf8"
                  emissiveIntensity={0.22}
                  transparent
                  opacity={0.42}
                  roughness={0.05}
                />
              </mesh>
            ))}
          </group>

          {/* Gotas animadas cayendo */}
          {DROPLET_SEEDS.map((seed, idx) => (
            <mesh
              key={idx}
              ref={(el) => {
                dropletsRef.current[idx] = el;
              }}
              position={[seed.x, 1.2, seed.z]}
            >
              <cylinderGeometry args={[0.004, 0.002, 0.075, 6]} />
              <meshStandardMaterial
                color="#e0f2fe"
                emissive="#7dd3fc"
                emissiveIntensity={0.35}
                transparent
                opacity={0.7}
                roughness={0.05}
              />
            </mesh>
          ))}

          {/* Halo de salpicadura en el piso húmedo */}
          <mesh ref={splashDiscRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
            <ringGeometry args={[0.06, 0.26, 28]} />
            <meshStandardMaterial
              color="#bae6fd"
              transparent
              opacity={0.38}
              roughness={0.08}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}

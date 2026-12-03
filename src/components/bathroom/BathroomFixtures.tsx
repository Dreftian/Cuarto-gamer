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
];

const DROPLET_SEEDS: readonly { x: number; z: number; phase: number; speed: number }[] = Array.from(
  { length: 14 },
  (_, i) => ({
    x: (((i * 37) % 100) / 100 - 0.5) * 0.24,
    z: (((i * 61) % 100) / 100 - 0.5) * 0.24,
    phase: (i * 0.19) % 1,
    speed: 1.55 + (i % 5) * 0.18,
  }),
);

const DUMMY_DROPLET = new THREE.Object3D();

function isMobileOrTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 900 || navigator.maxTouchPoints > 0;
}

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

  const bathroomZone = ROOM_ZONES.bathroom;
  const vanityZone = ROOM_ZONES.bathroomVanity;
  const mirrorZone = ROOM_ZONES.bathroomMirror;

  const leftWallX = bathroomZone.min[0]; // -0.10
  const vanityCenterZ = vanityZone.center[2]; // 3.75
  const vanityDepthX = 0.58;
  const vanityWidthZ = vanityZone.size[2] - 0.02; // 1.38
  const mirrorCenterY = mirrorZone.center[1]; // 1.585
  const mirrorCenterZ = mirrorZone.center[2]; // 3.75
  const mirrorW = mirrorZone.size[2] - 0.04; // 1.16
  const mirrorH = mirrorZone.size[1] - 0.05; // 1.02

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
  const isTouchOrMobile = useMemo(() => isMobileOrTouchDevice(), []);
  const cabinetCenterX = leftWallX + 0.01 + vanityDepthX / 2; // 0.20
  const drawerFrontX = leftWallX + 0.01 + vanityDepthX + 0.012; // 0.502
  const drawerW = (vanityWidthZ - 0.024) / 2;

  return (
    <group name="bathroom-vanity-and-mirror">
      {/* ==================== MUEBLE FLOTANTE + LAVABO VESSEL ==================== */}
      <group name="floating-vanity" {...vanityHit.handlers}>
        {/* Cuerpo principal en nogal oscuro suspendido (Y: 0.44..0.74) */}
        <RoundedBox
          args={[vanityDepthX, 0.3, vanityWidthZ]}
          radius={0.01}
          smoothness={2}
          position={[cabinetCenterX, 0.59, vanityCenterZ]}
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
        {[-(drawerW / 2 + 0.008), drawerW / 2 + 0.008].map((dz, idx) => (
          <group key={idx} position={[drawerFrontX, 0.59, vanityCenterZ + dz]}>
            <RoundedBox args={[0.022, 0.278, drawerW]} radius={0.006} smoothness={1}>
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
              <boxGeometry args={[0.012, 0.018, drawerW - 0.14]} />
              <meshStandardMaterial color="#181a20" roughness={0.5} metalness={0.4} />
            </mesh>
          </group>
        ))}

        {/* Luz LED inferior del mueble flotante */}
        <mesh position={[cabinetCenterX, 0.436, vanityCenterZ]}>
          <boxGeometry args={[0.42, 0.008, vanityWidthZ - 0.08]} />
          <meshStandardMaterial
            color={bathroomLight ? '#67e8f9' : '#181a20'}
            emissive={bathroomLight ? '#38bdf8' : '#000000'}
            emissiveIntensity={bathroomLight ? 1.55 : 0}
          />
        </mesh>

        {/* Cubierta de piedra oscura vetada (Y: 0.74..0.78) */}
        <RoundedBox
          args={[vanityDepthX + 0.04, 0.04, vanityWidthZ + 0.02]}
          radius={0.008}
          smoothness={1}
          position={[cabinetCenterX + 0.015, 0.76, vanityCenterZ]}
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

        {/* Lavabo Vessel Cerámico Blanco amplio (Y: 0.78..0.895) */}
        <group position={[leftWallX + 0.37, 0.78, vanityCenterZ]} name="vessel-sink">
          {/* Base exterior */}
          <RoundedBox args={[0.37, 0.022, 0.6]} radius={0.008} smoothness={1} position={[0, 0.011, 0]}>
            <meshStandardMaterial color="#f8fafc" roughness={0.14} metalness={0.04} />
          </RoundedBox>
          {/* Paredes laterales esculpidas */}
          <RoundedBox args={[0.028, 0.105, 0.6]} radius={0.01} smoothness={1} position={[-0.171, 0.062, 0]} castShadow>
            <meshStandardMaterial color="#ffffff" roughness={0.12} metalness={0.04} />
          </RoundedBox>
          <RoundedBox args={[0.028, 0.105, 0.6]} radius={0.01} smoothness={1} position={[0.171, 0.062, 0]} castShadow>
            <meshStandardMaterial color="#ffffff" roughness={0.12} metalness={0.04} />
          </RoundedBox>
          <RoundedBox args={[0.37, 0.105, 0.028]} radius={0.01} smoothness={1} position={[0, 0.062, -0.286]}>
            <meshStandardMaterial color="#ffffff" roughness={0.12} metalness={0.04} />
          </RoundedBox>
          <RoundedBox args={[0.37, 0.105, 0.028]} radius={0.01} smoothness={1} position={[0, 0.062, 0.286]}>
            <meshStandardMaterial color="#ffffff" roughness={0.12} metalness={0.04} />
          </RoundedBox>
          {/* Interior cerámico y desagüe negro mate */}
          <mesh position={[0, 0.023, 0]}>
            <boxGeometry args={[0.32, 0.006, 0.54]} />
            <meshStandardMaterial color="#e8edf5" roughness={0.18} />
          </mesh>
          <mesh position={[0, 0.027, 0]}>
            <cylinderGeometry args={[0.024, 0.024, 0.005, 14]} />
            <meshStandardMaterial color="#181a20" roughness={0.35} metalness={0.75} />
          </mesh>

          {/* Espejo de agua dentro del lavabo cuando la llave está abierta */}
          {faucetWater && (
            <mesh ref={faucetSplashRef} rotation={[-Math.PI / 2, 0, 0]} position={[-0.08, 0.032, 0]}>
              <ringGeometry args={[0.012, 0.085, 16]} />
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
        <group position={[leftWallX + 0.14, 0.78, vanityCenterZ]} name="waterfall-faucet">
          {/* Base escudete */}
          <mesh position={[0, 0.006, 0]}>
            <boxGeometry args={[0.048, 0.012, 0.048]} />
            <meshStandardMaterial color="#15171c" roughness={0.32} metalness={0.85} />
          </mesh>
          {/* Cuerpo vertical */}
          <mesh position={[0, 0.125, 0]}>
            <boxGeometry args={[0.034, 0.24, 0.034]} />
            <meshStandardMaterial color="#181a20" roughness={0.34} metalness={0.85} />
          </mesh>
          {/* Pico cascada */}
          <mesh position={[0.078, 0.228, 0]}>
            <boxGeometry args={[0.14, 0.014, 0.034]} />
            <meshStandardMaterial color="#181a20" roughness={0.32} metalness={0.88} />
          </mesh>
          {/* Maneral lateral */}
          <mesh ref={faucetLeverRef} position={[0, 0.16, 0.028]}>
            <boxGeometry args={[0.055, 0.012, 0.014]} />
            <meshStandardMaterial color="#272a33" roughness={0.28} metalness={0.9} />
          </mesh>
        </group>

        {/* Chorro de agua animado del lavamanos */}
        {faucetWater && (
          <group position={[leftWallX + 0.265, 0.904, vanityCenterZ]}>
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
        <group position={[leftWallX + 0.2, 0.78, vanityCenterZ - 0.5]}>
          <mesh position={[0, 0.055, 0]}>
            <cylinderGeometry args={[0.032, 0.034, 0.11, 14]} />
            <meshStandardMaterial color="#78350f" roughness={0.22} metalness={0.1} transparent opacity={0.88} />
          </mesh>
          <mesh position={[0, 0.122, 0]}>
            <cylinderGeometry args={[0.012, 0.014, 0.028, 12]} />
            <meshStandardMaterial color="#14161a" roughness={0.35} metalness={0.85} />
          </mesh>
          <mesh position={[0.018, 0.132, 0]}>
            <boxGeometry args={[0.034, 0.008, 0.01]} />
            <meshStandardMaterial color="#14161a" roughness={0.35} metalness={0.85} />
          </mesh>
        </group>

        {/* Toallas de mano dobladas sobre bandeja oscura */}
        <group position={[leftWallX + 0.29, 0.78, vanityCenterZ + 0.49]}>
          <mesh position={[0, 0.008, 0]} receiveShadow>
            <boxGeometry args={[0.2, 0.014, 0.24]} />
            <meshStandardMaterial color="#17191f" roughness={0.75} />
          </mesh>
          <RoundedBox args={[0.16, 0.036, 0.19]} radius={0.012} smoothness={1} position={[0, 0.032, 0]}>
            <meshStandardMaterial color="#2b303a" roughness={0.92} />
          </RoundedBox>
          <RoundedBox args={[0.145, 0.032, 0.175]} radius={0.012} smoothness={1} position={[0, 0.065, 0]}>
            <meshStandardMaterial color="#f1f5f9" roughness={0.9} />
          </RoundedBox>
        </group>
      </group>

      {/* ==================== ESPEJO LED RETROILUMINADO ==================== */}
      <group
        position={[leftWallX + 0.032, mirrorCenterY, mirrorCenterZ]}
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
        >
          <meshStandardMaterial
            color={mirrorHighlight ? '#38bdf8' : '#14171f'}
            roughness={0.45}
            metalness={0.7}
          />
        </mesh>

        {/* Superficie reflectante del espejo (MeshReflectorMaterial en desktop, physical en móvil/tablet) */}
        <mesh geometry={mirrorGeos.glass} rotation={[0, Math.PI / 2, 0]} position={[0.002, 0, 0]}>
          {isTouchOrMobile ? (
            <meshPhysicalMaterial
              color={mirrorHighlight ? '#eef8ff' : '#d8e3f0'}
              metalness={0.94}
              roughness={0.04}
              envMapIntensity={1.5}
            />
          ) : (
            <MeshReflectorMaterial
              mirror={0.9}
              blur={[0, 0]}
              resolution={256}
              mixBlur={0}
              mixStrength={1}
              roughness={0.04}
              metalness={0.92}
              color={mirrorHighlight ? '#eef8ff' : '#e2e8f0'}
            />
          )}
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
  const leftWallX = ROOM_ZONES.bathroom.min[0]; // -0.10
  const centerZ = toiletZone.center[2]; // 5.365
  const highlight = toiletHit.isHovered || toiletHit.isSelected ? 0.14 : 0;

  return (
    <group name="bathroom-toilet" position={[leftWallX + 0.05, 0, centerZ]} {...toiletHit.handlers}>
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
          <cylinderGeometry args={[0.008, 0.008, 0.13, 10]} />
          <meshStandardMaterial color="#15171c" roughness={0.38} metalness={0.85} />
        </mesh>
        <mesh position={[0.055, 0, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.048, 0.048, 0.1, 14]} />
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

  const dropletsInstancedRef = useRef<THREE.InstancedMesh>(null);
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

    if (dropletsInstancedRef.current) {
      for (let idx = 0; idx < DROPLET_SEEDS.length; idx++) {
        const seed = DROPLET_SEEDS[idx];
        const cycle = (t * seed.speed + seed.phase) % 1;
        DUMMY_DROPLET.position.set(seed.x, 2.28 - cycle * 2.22, seed.z);
        DUMMY_DROPLET.updateMatrix();
        dropletsInstancedRef.current.setMatrixAt(idx, DUMMY_DROPLET.matrix);
      }
      dropletsInstancedRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const showerZone = ROOM_ZONES.bathroomShower;
  const bathroomZone = ROOM_ZONES.bathroom;
  const showerMinX = showerZone.min[0]; // 1.22
  const showerMinZ = showerZone.min[2]; // 4.35
  const showerMaxZ = showerZone.max[2]; // 5.93
  const showerCenterX = showerZone.center[0]; // 1.90
  const showerCenterZ = showerZone.center[2]; // 5.14
  const showerWidth = showerZone.size[0]; // 1.36
  const showerDepth = showerZone.size[2]; // 1.58
  const rightWallX = bathroomZone.max[0]; // 2.60
  const backWallZ = bathroomZone.max[2]; // 5.95
  const frontGlassW = 0.72;
  const frontOpenW = showerWidth - frontGlassW;
  const headX = showerCenterX - 0.06; // 1.84
  const headZ = showerCenterZ - 0.04; // 5.10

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
      <mesh position={[showerCenterX - 0.12, 0.022, showerMaxZ - 0.12]} receiveShadow>
        <boxGeometry args={[0.92, 0.005, 0.065]} />
        <meshStandardMaterial color="#272b35" roughness={0.28} metalness={0.85} />
      </mesh>

      {/* Banca de piedra pizarra integrada en la ducha (X:[2.22, 2.58], Z:[5.22, 5.92]) */}
      <group position={[rightWallX - 0.19, 0, showerMaxZ - 0.36]} name="shower-stone-bench">
        <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.34, 0.4, 0.68]} />
          <meshStandardMaterial color="#1a1e26" roughness={0.58} metalness={0.1} />
        </mesh>
        <RoundedBox
          args={[0.37, 0.045, 0.71]}
          radius={0.008}
          smoothness={2}
          position={[-0.01, 0.422, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#232833" roughness={0.36} metalness={0.12} />
        </RoundedBox>
        {bathroomLight && (
          <mesh position={[-0.172, 0.39, 0]}>
            <boxGeometry args={[0.01, 0.012, 0.64]} />
            <meshStandardMaterial color="#7dd3fc" emissive="#38bdf8" emissiveIntensity={1.2} />
          </mesh>
        )}
      </group>

      {/* ==================== CANCEL DE CRISTAL TEMPLADO + MARCO NEGRO ==================== */}
      {/* Mampara lateral (separa sanitario y ducha) */}
      <group position={[showerMinX + 0.01, 1.15, showerCenterZ]}>
        <mesh>
          <boxGeometry args={[0.012, 2.24, showerDepth - 0.03]} />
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
        <mesh position={[0, -1.12, 0]}>
          <boxGeometry args={[0.024, 0.024, showerDepth - 0.01]} />
          <meshStandardMaterial color={frameColor} roughness={0.4} metalness={0.8} />
        </mesh>
        <mesh position={[0, 1.12, 0]}>
          <boxGeometry args={[0.024, 0.024, showerDepth - 0.01]} />
          <meshStandardMaterial color={frameColor} roughness={0.4} metalness={0.8} />
        </mesh>
        <mesh position={[0, 0, -(showerDepth - 0.02) / 2]}>
          <boxGeometry args={[0.024, 2.26, 0.024]} />
          <meshStandardMaterial color={frameColor} roughness={0.4} metalness={0.8} />
        </mesh>
        <mesh position={[0, 0, (showerDepth - 0.02) / 2]}>
          <boxGeometry args={[0.024, 2.26, 0.024]} />
          <meshStandardMaterial color={frameColor} roughness={0.4} metalness={0.8} />
        </mesh>
      </group>

      {/* Mampara frontal Z = 4.36 (X: 1.23..1.95, acceso amplio en X: 1.95..2.58) */}
      <group position={[showerMinX + frontGlassW / 2 + 0.01, 1.15, showerMinZ + 0.01]}>
        <mesh>
          <boxGeometry args={[frontGlassW, 2.24, 0.012]} />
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
        <mesh position={[0, -1.12, 0]}>
          <boxGeometry args={[frontGlassW + 0.02, 0.024, 0.024]} />
          <meshStandardMaterial color={frameColor} roughness={0.4} metalness={0.8} />
        </mesh>
        <mesh position={[0, 1.12, 0]}>
          <boxGeometry args={[frontGlassW + 0.02, 0.024, 0.024]} />
          <meshStandardMaterial color={frameColor} roughness={0.4} metalness={0.8} />
        </mesh>
        <mesh position={[frontGlassW / 2, 0, 0]}>
          <boxGeometry args={[0.024, 2.26, 0.024]} />
          <meshStandardMaterial color={frameColor} roughness={0.4} metalness={0.8} />
        </mesh>
        {/* Barra estabilizadora superior cruzando hacia pared derecha */}
        <mesh position={[frontGlassW / 2 + frontOpenW / 2, 1.12, 0]}>
          <boxGeometry args={[frontOpenW, 0.018, 0.018]} />
          <meshStandardMaterial color={frameColor} roughness={0.38} metalness={0.85} />
        </mesh>
      </group>

      {/* ==================== NICHO EMPOTRADO ILUMINADO CON BOTELLAS ==================== */}
      <group position={[showerCenterX, 1.27, backWallZ + 0.025]} name="shower-shampoo-niche">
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
            <mesh>
              <cylinderGeometry args={[b.r, b.r, b.h, 12]} />
              <meshStandardMaterial color={b.color} roughness={0.28} metalness={0.08} />
            </mesh>
            <mesh position={[0, b.h / 2 + 0.016, 0]}>
              <cylinderGeometry args={[0.01, 0.012, 0.032, 10]} />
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
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[0.014, 0.014, 0.5, 12]} />
          <meshStandardMaterial color="#15171c" roughness={0.32} metalness={0.88} />
        </mesh>
        <mesh position={[0, 0.495, 0]}>
          <cylinderGeometry args={[0.034, 0.034, 0.01, 14]} />
          <meshStandardMaterial color="#15171c" roughness={0.32} metalness={0.88} />
        </mesh>
        <RoundedBox args={[0.34, 0.018, 0.34]} radius={0.006} smoothness={1} castShadow>
          <meshStandardMaterial color="#16181e" roughness={0.28} metalness={0.9} />
        </RoundedBox>
        <mesh position={[0, -0.01, 0]}>
          <boxGeometry args={[0.3, 0.004, 0.3]} />
          <meshStandardMaterial color="#2c313c" roughness={0.35} metalness={0.85} />
        </mesh>
      </group>

      {/* Mezcladora termostática + regadera de mano en pared derecha (X = rightWallX - 0.02) */}
      <group position={[rightWallX - 0.02, 1.12, showerCenterZ + 0.08]} name="shower-mixer-and-wand">
        <RoundedBox args={[0.018, 0.24, 0.1]} radius={0.006} smoothness={1}>
          <meshStandardMaterial color="#15171c" roughness={0.32} metalness={0.88} />
        </RoundedBox>
        <mesh position={[-0.025, 0.05, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.022, 0.022, 0.04, 12]} />
          <meshStandardMaterial color="#232730" roughness={0.28} metalness={0.9} />
        </mesh>
        <mesh position={[-0.025, -0.05, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.022, 0.022, 0.04, 12]} />
          <meshStandardMaterial color="#232730" roughness={0.28} metalness={0.9} />
        </mesh>

        {/* Barra vertical y teléfono manual */}
        <mesh position={[-0.035, 0.34, -0.22]}>
          <cylinderGeometry args={[0.009, 0.009, 0.62, 10]} />
          <meshStandardMaterial color="#181a20" roughness={0.32} metalness={0.88} />
        </mesh>
        <mesh position={[-0.065, 0.45, -0.22]} rotation={[0, 0, 0.22]}>
          <cylinderGeometry args={[0.014, 0.01, 0.22, 10]} />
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
                <cylinderGeometry args={[0.0032, 0.0024, 2.28, 5]} />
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

          {/* Gotas animadas en una sola instancia (1 draw call) */}
          <instancedMesh
            ref={dropletsInstancedRef}
            args={[undefined, undefined, DROPLET_SEEDS.length]}
          >
            <cylinderGeometry args={[0.004, 0.002, 0.075, 5]} />
            <meshStandardMaterial
              color="#e0f2fe"
              emissive="#7dd3fc"
              emissiveIntensity={0.35}
              transparent
              opacity={0.7}
              roughness={0.05}
            />
          </instancedMesh>

          {/* Halo de salpicadura en el piso húmedo */}
          <mesh ref={splashDiscRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
            <ringGeometry args={[0.06, 0.26, 18]} />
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

/**
 * Toallero mural metálico oscuro con toallas dobladas, banca de listones y tapete
 * absorbente en la pared derecha del baño (derivado dinámicamente de ROOM_ZONES.bathroom).
 */
export function BathroomTowelBench() {
  const textures = useMemo(() => getRoomTextures(), []);
  const bathroomZone = ROOM_ZONES.bathroom;
  const rightWallX = bathroomZone.max[0]; // 2.35
  const minZ = bathroomZone.min[2]; // 2.65
  const benchX = rightWallX - 0.19; // 2.16
  const benchZ = minZ + 0.825; // 3.475 (Z:[3.035, 3.915])
  const matX = rightWallX - 0.68; // 1.67
  const matZ = minZ + 0.92; // 3.57

  return (
    <group name="bathroom-towel-rack-and-bench">
      {/* Banca minimalista de nogal y acero negro mate junto a la pared derecha */}
      <group position={[benchX, 0, benchZ]} name="bathroom-slatted-bench">
        {/* Patas en U de acero negro */}
        {[-0.36, 0.36].map((dz, idx) => (
          <group key={idx} position={[0, 0, dz]}>
            <mesh position={[-0.14, 0.21, 0]} castShadow>
              <boxGeometry args={[0.026, 0.42, 0.026]} />
              <meshStandardMaterial color="#14161c" roughness={0.38} metalness={0.85} />
            </mesh>
            <mesh position={[0.14, 0.21, 0]} castShadow>
              <boxGeometry args={[0.026, 0.42, 0.026]} />
              <meshStandardMaterial color="#14161c" roughness={0.38} metalness={0.85} />
            </mesh>
            <mesh position={[0, 0.015, 0]}>
              <boxGeometry args={[0.3, 0.02, 0.026]} />
              <meshStandardMaterial color="#14161c" roughness={0.38} metalness={0.85} />
            </mesh>
          </group>
        ))}

        {/* 4 listones de nogal oscuro sobre el asiento */}
        {[-0.12, -0.04, 0.04, 0.12].map((dx, idx) => (
          <RoundedBox
            key={idx}
            args={[0.064, 0.028, 0.88]}
            radius={0.005}
            smoothness={1}
            position={[dx, 0.434, 0]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              map={textures.woodDoor.map}
              roughnessMap={textures.woodDoor.roughnessMap}
              color="#634632"
              roughness={0.55}
            />
          </RoundedBox>
        ))}

        {/* Toalla extra doblada sobre la banca */}
        <RoundedBox args={[0.22, 0.042, 0.3]} radius={0.014} smoothness={1} position={[0, 0.468, 0.2]}>
          <meshStandardMaterial color="#e2e8f0" roughness={0.92} />
        </RoundedBox>
      </group>

      {/* Tapete de baño acanalado carbón delante de la banca y acceso a regadera */}
      <RoundedBox
        args={[0.52, 0.014, 0.78]}
        radius={0.006}
        smoothness={1}
        position={[matX, 0.009, matZ]}
        receiveShadow
      >
        <meshStandardMaterial
          map={textures.rug.map}
          roughnessMap={textures.rug.roughnessMap}
          color="#464b56"
          roughness={0.95}
        />
      </RoundedBox>

      {/* Toallero mural metálico oscuro con repisa y toallas (pared derecha) */}
      <group position={[rightWallX - 0.075, 1.38, benchZ]} name="wall-towel-rack">
        {/* Rieles verticales */}
        {[-0.3, 0.3].map((dz, idx) => (
          <mesh key={idx} position={[0.045, 0, dz]}>
            <boxGeometry args={[0.02, 0.68, 0.02]} />
            <meshStandardMaterial color="#151820" roughness={0.34} metalness={0.88} />
          </mesh>
        ))}

        {/* Repisa superior porta-toallas */}
        <mesh position={[-0.04, 0.31, 0]}>
          <boxGeometry args={[0.18, 0.016, 0.62]} />
          <meshStandardMaterial color="#181b22" roughness={0.34} metalness={0.86} />
        </mesh>

        {/* Pilas de toallas dobladas sobre la repisa superior */}
        <RoundedBox args={[0.15, 0.055, 0.24]} radius={0.015} smoothness={1} position={[-0.04, 0.348, -0.15]}>
          <meshStandardMaterial color="#272c36" roughness={0.92} />
        </RoundedBox>
        <RoundedBox args={[0.14, 0.05, 0.22]} radius={0.015} smoothness={1} position={[-0.04, 0.398, -0.15]}>
          <meshStandardMaterial color="#f1f5f9" roughness={0.9} />
        </RoundedBox>
        <RoundedBox args={[0.15, 0.055, 0.24]} radius={0.015} smoothness={1} position={[-0.04, 0.348, 0.15]}>
          <meshStandardMaterial color="#f8fafc" roughness={0.9} />
        </RoundedBox>

        {/* 3 barras horizontales y toalla colgante */}
        {[0.12, -0.06, -0.24].map((by, idx) => (
          <mesh key={idx} position={[-0.01, by, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.009, 0.009, 0.6, 10]} />
            <meshStandardMaterial color="#1b1f27" roughness={0.32} metalness={0.88} />
          </mesh>
        ))}

        {/* Toalla de baño gris carbón colgada en barra central */}
        <RoundedBox args={[0.024, 0.42, 0.38]} radius={0.01} smoothness={1} position={[-0.022, -0.25, -0.06]}>
          <meshStandardMaterial color="#323846" roughness={0.92} />
        </RoundedBox>
      </group>
    </group>
  );
}


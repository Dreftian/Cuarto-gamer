import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { LIGHTING_PRESET_PROFILES, useRoomStore } from '../../state/roomStore';
import { getRoomTextures } from '../../textures/proceduralTextures';
import { ROOM_ZONES } from '../../types/room';
import {
  BathroomShower,
  BathroomToilet,
  BathroomTowelBench,
  BathroomVanityAndMirror,
} from './BathroomFixtures';
import { useBathroomInteraction } from './useBathroomInteraction';

function shiftHexHue(hex: string, hueShiftDeg: number): string {
  if (!hueShiftDeg) return hex;
  const color = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  color.getHSL(hsl);
  hsl.h = (hsl.h + hueShiftDeg / 360) % 1;
  if (hsl.h < 0) hsl.h += 1;
  color.setHSL(hsl.h, hsl.s, hsl.l);
  return `#${color.getHexString()}`;
}

/**
 * Baño en suite amplio dentro de ROOM_ZONES.bathroom (X:[-0.65, 2.35], Y:[0, 2.85], Z:[2.65, 6.05]):
 * - Puerta en ROOM_ZONES.bathroomDoorway con bisagra izquierda en [-0.60, 0, 2.65] y apertura -1.50 rad
 * - Piso porcelanato pizarra oscuro, muros cerámicos grises y techo oscuro con focos + LED cian/violeta
 * - Lavabo amplio flotante, espejo LED retroiluminado, sanitario, regadera walk-in con banca y toallero mural
 */
export function BathroomZone() {
  const textures = useMemo(() => getRoomTextures(), []);
  const tileNormalScale = useMemo(() => new THREE.Vector2(0.45, 0.45), []);
  const wallNormalScale = useMemo(() => new THREE.Vector2(0.35, 0.35), []);

  const bathroomDoorOpen = useRoomStore((s) => s.bathroomDoorOpen);
  const bathroomLight = useRoomStore((s) => s.bathroomLight);
  const ceilingStrips = useRoomStore((s) => s.ceilingStrips);
  const lightingPreset = useRoomStore((s) => s.lightingPreset);
  const rgbHueShift = useRoomStore((s) => s.rgbHueShift);
  const toggle = useRoomStore((s) => s.toggle);

  const doorHit = useBathroomInteraction({
    itemId: 'bathroom-door',
    onActivate: () => toggle('bathroomDoorOpen'),
  });

  const doorPivotRef = useRef<THREE.Group>(null);
  const coveMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const bounds = ROOM_ZONES.bathroom;
  const doorZone = ROOM_ZONES.bathroomDoorway;
  const showerZone = ROOM_ZONES.bathroomShower;

  const minX = bounds.min[0]; // -0.65
  const maxX = bounds.max[0]; // 2.35
  const maxY = bounds.max[1]; // 2.85
  const minZ = bounds.min[2]; // 2.65
  const maxZ = bounds.max[2]; // 6.05
  const width = bounds.size[0]; // 3.00
  const depth = bounds.size[2]; // 3.40
  const wallT = 0.1;

  // Coordenadas dinámicas del nicho trasero centradas en la regadera
  const nicheCenterX = showerZone.center[0];
  const nicheHalfW = 0.28;
  const nicheMinX = nicheCenterX - nicheHalfW;
  const nicheMaxX = nicheCenterX + nicheHalfW;
  const backLeftMin = minX - 0.02;
  const backLeftW = nicheMinX - backLeftMin;
  const backLeftCenterX = (backLeftMin + nicheMinX) / 2;
  const backRightMax = maxX + 0.02;
  const backRightW = backRightMax - nicheMaxX;
  const backRightCenterX = (nicheMaxX + backRightMax) / 2;

  // Inicializar ángulo de puerta al montar para evitar animación brusca al cargar
  useEffect(() => {
    if (doorPivotRef.current) {
      doorPivotRef.current.rotation.y = bathroomDoorOpen ? -1.5 : 0;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame(({ clock }, delta) => {
    if (doorPivotRef.current) {
      // Bisagra izquierda en [doorZone.min[0], 0, minZ]; -1.50 rad abre hacia adentro (+Z) contra pared izquierda
      const targetRot = bathroomDoorOpen ? -1.5 : 0;
      doorPivotRef.current.rotation.y = THREE.MathUtils.damp(
        doorPivotRef.current.rotation.y,
        targetRot,
        7.5,
        delta,
      );
    }

    if (coveMatRef.current) {
      const profile = LIGHTING_PRESET_PROFILES[lightingPreset];
      const baseCyan = profile.stripColors[2];
      const shift =
        lightingPreset === 'rgb-party'
          ? (clock.getElapsedTime() * 65 + rgbHueShift) % 360
          : rgbHueShift;
      const resolved = shiftHexHue(baseCyan, shift);
      coveMatRef.current.color.set(ceilingStrips ? resolved : '#1a1d24');
      coveMatRef.current.emissive.set(ceilingStrips ? resolved : '#000000');
    }
  });

  const isDoorHighlighted = doorHit.isHovered || doorHit.isSelected;
  const leafWidth = doorZone.size[0] - 0.03; // 0.82m para vano de 0.85m
  const leafHeight = 2.15;
  const leafThick = 0.042;
  const handleOffsetX = leafWidth / 2 - 0.08;
  const spotlightColor = lightingPreset === 'warm-cozy' ? '#ffe0b8' : '#f4f7ff';
  const spotLeftX = minX + width * 0.25;
  const spotRightX = minX + width * 0.75;
  const spotFrontZ = minZ + depth * 0.32;
  const spotBackZ = minZ + depth * 0.74;

  return (
    <group name="bathroom-zone">
      {/* ==================== PISO PORCELANATO PIZARRA OSCURO ==================== */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[bounds.center[0], 0.001, bounds.center[2]]}
        receiveShadow
        name="bathroom-floor"
      >
        <planeGeometry args={[width, depth]} />
        <meshStandardMaterial
          map={textures.bathroomTile.map}
          normalMap={textures.bathroomTile.normalMap}
          normalScale={tileNormalScale}
          roughnessMap={textures.bathroomTile.roughnessMap}
          color="#b8c0ce"
          roughness={0.48}
          metalness={0.16}
        />
      </mesh>

      {/* Umbral metálico/piedra negro mate bajo la puerta del baño */}
      <mesh position={[doorZone.center[0], 0.004, minZ + 0.06]} receiveShadow>
        <boxGeometry args={[doorZone.size[0], 0.008, 0.13]} />
        <meshStandardMaterial color="#12141a" roughness={0.45} metalness={0.4} />
      </mesh>

      {/* ==================== MUROS CON CERÁMICA PIEDRA OSCURA ==================== */}
      {/* Muro izquierdo (X = -0.05) */}
      <mesh
        position={[minX - wallT / 2, maxY / 2, bounds.center[2] + 0.025]}
        receiveShadow
        name="bathroom-wall-left"
      >
        <boxGeometry args={[wallT, maxY, depth + 0.05]} />
        <meshStandardMaterial
          map={textures.bathroomWall.map}
          normalMap={textures.bathroomWall.normalMap}
          normalScale={wallNormalScale}
          roughnessMap={textures.bathroomWall.roughnessMap}
          color="#a8b0be"
          roughness={0.62}
          metalness={0.08}
        />
      </mesh>

      {/* Muro derecho (X = +2.10) */}
      <mesh
        position={[maxX + wallT / 2, maxY / 2, bounds.center[2] + 0.025]}
        receiveShadow
        name="bathroom-wall-right"
      >
        <boxGeometry args={[wallT, maxY, depth + 0.05]} />
        <meshStandardMaterial
          map={textures.bathroomWall.map}
          normalMap={textures.bathroomWall.normalMap}
          normalScale={wallNormalScale}
          roughnessMap={textures.bathroomWall.roughnessMap}
          color="#a8b0be"
          roughness={0.62}
          metalness={0.08}
        />
      </mesh>

      {/* Muro trasero (Z = maxZ) segmentado limpiamente alrededor del nicho de regadera */}
      <group name="bathroom-wall-back">
        {/* Respaldo estructural exterior para sellar por detrás del nicho */}
        <mesh position={[bounds.center[0], maxY / 2, maxZ + 0.1]}>
          <boxGeometry args={[width + wallT * 2, maxY, 0.04]} />
          <meshStandardMaterial color="#12141a" roughness={0.85} />
        </mesh>
        {/* Franja inferior completa Y:[0, 1.06] */}
        <mesh position={[bounds.center[0], 0.53, maxZ + 0.04]} receiveShadow>
          <boxGeometry args={[width + 0.04, 1.06, 0.08]} />
          <meshStandardMaterial
            map={textures.bathroomWall.map}
            normalMap={textures.bathroomWall.normalMap}
            normalScale={wallNormalScale}
            roughnessMap={textures.bathroomWall.roughnessMap}
            color="#a8b0be"
            roughness={0.62}
          />
        </mesh>
        {/* Franja superior completa Y:[1.48, 2.85] */}
        <mesh position={[bounds.center[0], 2.165, maxZ + 0.04]} receiveShadow>
          <boxGeometry args={[width + 0.04, 1.37, 0.08]} />
          <meshStandardMaterial
            map={textures.bathroomWall.map}
            normalMap={textures.bathroomWall.normalMap}
            normalScale={wallNormalScale}
            roughnessMap={textures.bathroomWall.roughnessMap}
            color="#a8b0be"
            roughness={0.62}
          />
        </mesh>
        {/* Segmento izquierdo del nicho */}
        <mesh position={[backLeftCenterX, 1.27, maxZ + 0.04]} receiveShadow>
          <boxGeometry args={[backLeftW, 0.42, 0.08]} />
          <meshStandardMaterial
            map={textures.bathroomWall.map}
            normalMap={textures.bathroomWall.normalMap}
            normalScale={wallNormalScale}
            roughnessMap={textures.bathroomWall.roughnessMap}
            color="#a8b0be"
            roughness={0.62}
          />
        </mesh>
        {/* Segmento derecho del nicho */}
        <mesh position={[backRightCenterX, 1.27, maxZ + 0.04]} receiveShadow>
          <boxGeometry args={[backRightW, 0.42, 0.08]} />
          <meshStandardMaterial
            map={textures.bathroomWall.map}
            normalMap={textures.bathroomWall.normalMap}
            normalScale={wallNormalScale}
            roughnessMap={textures.bathroomWall.roughnessMap}
            color="#a8b0be"
            roughness={0.62}
          />
        </mesh>
      </group>

      {/* Revestimiento cerámico interior en pared frontal (Z = 2.778) rodeando doorway [0.60..1.50] */}
      <group name="bathroom-front-interior-cladding">
        <mesh position={[(minX + doorZone.min[0]) / 2, maxY / 2, minZ + 0.128]} receiveShadow>
          <boxGeometry args={[doorZone.min[0] - minX, maxY, 0.014]} />
          <meshStandardMaterial
            map={textures.bathroomWall.map}
            normalMap={textures.bathroomWall.normalMap}
            normalScale={wallNormalScale}
            color="#a8b0be"
            roughness={0.62}
          />
        </mesh>
        <mesh position={[(doorZone.max[0] + maxX) / 2, maxY / 2, minZ + 0.128]} receiveShadow>
          <boxGeometry args={[maxX - doorZone.max[0], maxY, 0.014]} />
          <meshStandardMaterial
            map={textures.bathroomWall.map}
            normalMap={textures.bathroomWall.normalMap}
            normalScale={wallNormalScale}
            color="#a8b0be"
            roughness={0.62}
          />
        </mesh>
        <mesh position={[doorZone.center[0], (maxY + doorZone.max[1]) / 2, minZ + 0.128]} receiveShadow>
          <boxGeometry args={[doorZone.size[0], maxY - doorZone.max[1], 0.014]} />
          <meshStandardMaterial
            map={textures.bathroomWall.map}
            normalMap={textures.bathroomWall.normalMap}
            normalScale={wallNormalScale}
            color="#a8b0be"
            roughness={0.62}
          />
        </mesh>
      </group>

      {/* ==================== TECHO OSCURO, FOCOS EMPOTRADOS Y COVE LED ==================== */}
      <group name="bathroom-ceiling-and-lighting">
        {/* Losa superior */}
        <mesh position={[bounds.center[0], maxY + 0.04, bounds.center[2]]}>
          <boxGeometry args={[width + wallT * 2, 0.08, depth + 0.1]} />
          <meshStandardMaterial color="#13151b" roughness={0.85} />
        </mesh>

        {/* Plafón central suspendido con foseado LED perimetral */}
        <mesh position={[bounds.center[0], maxY - 0.035, bounds.center[2]]}>
          <boxGeometry args={[width - 0.28, 0.03, depth - 0.34]} />
          <meshStandardMaterial color="#181b24" roughness={0.8} />
        </mesh>

        {/* Tira LED perimetral cian/violeta en foseado del techo */}
        {[
          { pos: [bounds.center[0], maxY - 0.016, minZ + 0.16] as const, args: [width - 0.3, 0.012, 0.014] as const },
          { pos: [bounds.center[0], maxY - 0.016, maxZ - 0.16] as const, args: [width - 0.3, 0.012, 0.014] as const },
          { pos: [minX + 0.14, maxY - 0.016, bounds.center[2]] as const, args: [0.014, 0.012, depth - 0.34] as const },
          { pos: [maxX - 0.14, maxY - 0.016, bounds.center[2]] as const, args: [0.014, 0.012, depth - 0.34] as const },
        ].map((strip, idx) => (
          <mesh key={idx} position={strip.pos}>
            <boxGeometry args={strip.args} />
            <meshStandardMaterial
              ref={idx === 0 ? coveMatRef : undefined}
              color={ceilingStrips ? '#00f0ff' : '#1a1d24'}
              emissive={ceilingStrips ? '#00f0ff' : '#000000'}
              emissiveIntensity={ceilingStrips ? 1.5 : 0}
              roughness={0.35}
            />
          </mesh>
        ))}

        {/* 4 Focos empotrados en techo */}
        {[
          [spotLeftX, maxY - 0.051, spotFrontZ] as const,
          [spotRightX, maxY - 0.051, spotFrontZ] as const,
          [spotLeftX, maxY - 0.051, spotBackZ] as const,
          [spotRightX, maxY - 0.051, spotBackZ] as const,
        ].map((pos, idx) => (
          <group key={idx} position={pos}>
            <mesh>
              <cylinderGeometry args={[0.055, 0.055, 0.01, 20]} />
              <meshStandardMaterial color="#111318" roughness={0.4} metalness={0.75} />
            </mesh>
            <mesh position={[0, -0.004, 0]}>
              <cylinderGeometry args={[0.04, 0.04, 0.006, 20]} />
              <meshStandardMaterial
                color={bathroomLight ? spotlightColor : '#242731'}
                emissive={bathroomLight ? spotlightColor : '#000000'}
                emissiveIntensity={bathroomLight ? 2.2 : 0}
              />
            </mesh>
          </group>
        ))}

        {/* Luz principal interior del baño + acento sutil violeta */}
        <pointLight
          position={[bounds.center[0], 2.48, bounds.center[2] - 0.15]}
          color={spotlightColor}
          intensity={bathroomLight ? 2.85 : 0.24}
          distance={5.8}
          decay={2}
        />
        <pointLight
          position={[showerZone.center[0], 2.38, maxZ - 0.75]}
          color="#a855f7"
          intensity={ceilingStrips ? 0.65 : 0}
          distance={3.8}
          decay={2}
        />
      </group>

      {/* ==================== PUERTA DEL BAÑO EN SUITE ==================== */}
      <group name="bathroom-door-assembly">
        {/* Marco de puerta negro carbón/nogal en X:[0.60, 1.50], Z:2.65 */}
        <mesh position={[doorZone.min[0] + 0.018, doorZone.max[1] / 2, minZ + 0.065]} castShadow>
          <boxGeometry args={[0.036, doorZone.max[1], 0.15]} />
          <meshStandardMaterial color="#1c1f26" roughness={0.55} metalness={0.2} />
        </mesh>
        <mesh position={[doorZone.max[0] - 0.018, doorZone.max[1] / 2, minZ + 0.065]} castShadow>
          <boxGeometry args={[0.036, doorZone.max[1], 0.15]} />
          <meshStandardMaterial color="#1c1f26" roughness={0.55} metalness={0.2} />
        </mesh>
        <mesh position={[doorZone.center[0], doorZone.max[1] + 0.01, minZ + 0.065]} castShadow>
          <boxGeometry args={[doorZone.size[0] + 0.02, 0.05, 0.155]} />
          <meshStandardMaterial color="#1c1f26" roughness={0.55} metalness={0.2} />
        </mesh>

        {/* Hoja pivotante con bisagra izquierda exacta en [doorZone.min[0], 0, minZ] */}
        <group
          ref={doorPivotRef}
          position={[doorZone.min[0], 0, minZ]}
          {...doorHit.handlers}
        >
          {/* Hoja principal extendiéndose hacia +X */}
          <mesh position={[leafWidth / 2 + 0.015, leafHeight / 2 + 0.008, 0.024]} castShadow receiveShadow>
            <boxGeometry args={[leafWidth, leafHeight, leafThick]} />
            <meshStandardMaterial
              map={textures.woodDoor.map}
              normalMap={textures.woodDoor.normalMap}
              roughnessMap={textures.woodDoor.roughnessMap}
              color={isDoorHighlighted ? '#56473e' : '#3a312c'}
              roughness={0.54}
              metalness={0.08}
            />
          </mesh>

          {/* Listones verticales arquitectónicos y manija negra cepillada en ambas caras */}
          {[-1, 1].map((faceSign) => (
            <group
              key={faceSign}
              position={[leafWidth / 2 + 0.015, 0, 0.024 + faceSign * (leafThick / 2 + 0.002)]}
            >
              {[-0.25, -0.125, 0, 0.125, 0.25].map((gx, gIdx) => (
                <mesh key={gIdx} position={[gx, 1.08, 0]}>
                  <boxGeometry args={[0.006, 1.98, 0.004]} />
                  <meshStandardMaterial color="#16181e" roughness={0.6} />
                </mesh>
              ))}

              {/* Manija minimalista negro mate en el borde derecho */}
              <group position={[handleOffsetX, 1.02, faceSign * 0.008]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.022, 0.022, 0.01, 20]} />
                  <meshStandardMaterial color="#181a20" roughness={0.32} metalness={0.85} />
                </mesh>
                <mesh position={[0, 0, faceSign * 0.02]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.009, 0.009, 0.04, 14]} />
                  <meshStandardMaterial color="#181a20" roughness={0.32} metalness={0.85} />
                </mesh>
                <mesh position={[-0.048, 0, faceSign * 0.038]}>
                  <boxGeometry args={[0.105, 0.015, 0.013]} />
                  <meshStandardMaterial color="#232730" roughness={0.28} metalness={0.88} />
                </mesh>
              </group>
            </group>
          ))}
        </group>
      </group>

      {/* ==================== MOBILIARIO Y ACCESORIOS DEL BAÑO ==================== */}
      <BathroomVanityAndMirror />
      <BathroomToilet />
      <BathroomShower />
      <BathroomTowelBench />
    </group>
  );
}

export default BathroomZone;

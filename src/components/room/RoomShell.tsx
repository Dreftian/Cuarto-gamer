import { useMemo } from 'react';
import * as THREE from 'three';
import { MeshReflectorMaterial } from '@react-three/drei';
import { ROOM_DIMENSIONS, ROOM_ZONES } from '../../types/room';
import { useRoomStore } from '../../state/roomStore';
import { getRoomTextures } from '../../textures/proceduralTextures';

export interface RoomShellProps {
  /** Activa espejo con MeshReflectorMaterial en escritorio (automáticamente desactivado en móvil/táctil). */
  reflectiveMirror?: boolean;
  /** Compatibilidad retroactiva. */
  reflectiveFloor?: boolean;
}

/**
 * Envolvente arquitectónica principal V7 (5.60m × 5.30m × 2.85m):
 * - Piso de duelas de madera oscura (textures.darkWoodFloor) con acabado satinado rápido en GPU
 * - Alfombra gris acanalada central (ROOM_ZONES.rug)
 * - Pared izquierda (X=-2.75): azul cobalto en zona setup (Z:[-2.07,1.45]) + listones y lámpara minimalista en esquina frente-izquierda (X:[-2.72,-2.42] Z:[1.65,2.25])
 * - Pared trasera (Z=-2.65): gris oscuro detrás del clóset y neutro claro detrás de buró y cama King Size
 * - Pared derecha (X=+2.85): gris rata oscuro + espejo de cuerpo completo
 * - Pared frontal (Z=+2.65): puerta principal [-2.30,-1.42], puerta de baño [-1.18,-0.35], pasillo y muro TV 98"
 */
export function RoomShell({ reflectiveMirror = true }: RoomShellProps) {
  const textures = useMemo(() => getRoomTextures(), []);
  const woodFloorNormalScale = useMemo(() => new THREE.Vector2(0.45, 0.45), []);
  const rugNormalScale = useMemo(() => new THREE.Vector2(0.5, 0.5), []);

  const useDesktopMirrorReflector = useMemo(() => {
    if (!reflectiveMirror || typeof window === 'undefined') return false;
    return window.innerWidth >= 900 && navigator.maxTouchPoints === 0;
  }, [reflectiveMirror]);

  const lamps = useRoomStore((s) => s.lamps);
  const selectedItem = useRoomStore((s) => s.selectedItem);
  const hoveredItem = useRoomStore((s) => s.hoveredItem);
  const selectItem = useRoomStore((s) => s.selectItem);
  const hoverItem = useRoomStore((s) => s.hoverItem);

  const { width, depth, height, xMin, xMax, zMin, zMax, wallThickness } = ROOM_DIMENSIONS;
  const roomCenterX = (xMin + xMax) / 2;
  const rugZone = ROOM_ZONES.rug;
  const mirrorZone = ROOM_ZONES.mirror;
  const doorZone = ROOM_ZONES.doorway;
  const bathDoorZone = ROOM_ZONES.bathroomDoorway;
  const hallwayZone = ROOM_ZONES.hallway;
  const wardrobeZone = ROOM_ZONES.wardrobe;

  const isMirrorHighlighted = selectedItem === 'mirror' || hoveredItem === 'mirror';

  const frontWallZ = zMax + wallThickness / 2;
  const leftOuterX = xMin - wallThickness;
  const rightOuterX = xMax + wallThickness;

  // Segmentos de pared frontal alrededor de doorway X:[-2.30,-1.42] y bathroomDoorway X:[-1.18,-0.35]
  const frontLeftSpanW = doorZone.min[0] - leftOuterX;
  const frontLeftSpanX = (leftOuterX + doorZone.min[0]) / 2;
  const frontCenterPierW = bathDoorZone.min[0] - doorZone.max[0];
  const frontCenterPierX = (doorZone.max[0] + bathDoorZone.min[0]) / 2;
  const frontRightSpanW = rightOuterX - bathDoorZone.max[0];
  const frontRightSpanX = (bathDoorZone.max[0] + rightOuterX) / 2;

  // Pared izquierda V7: azul en zona setup (Z:[-2.07, 1.45]), gris oscuro detrás de clóset y frente
  const blueMinZ = wardrobeZone.max[2];
  const blueMaxZ = 1.45;
  const leftBackDepth = blueMinZ - zMin;
  const leftBackCenterZ = (zMin + blueMinZ) / 2;
  const leftBlueDepth = blueMaxZ - blueMinZ;
  const leftBlueCenterZ = (blueMinZ + blueMaxZ) / 2;
  const leftFrontDepth = zMax - blueMaxZ;
  const leftFrontCenterZ = (blueMaxZ + zMax) / 2;

  // Pared trasera V7: gris oscuro detrás de clóset [-2.75, -1.43] y neutro claro [-1.43, 2.85]
  const backSplitX = wardrobeZone.max[0];
  const backLeftW = backSplitX - leftOuterX;
  const backLeftX = (leftOuterX + backSplitX) / 2;
  const backRightW = rightOuterX - backSplitX;
  const backRightX = (backSplitX + rightOuterX) / 2;

  // Pared divisoria derecha del pasillo sin invadir bathroom (X >= -1.25)
  const hallwayRightWallX = Math.min(hallwayZone.max[0] + 0.025, ROOM_ZONES.bathroom.min[0] - 0.025);

  return (
    <group name="room-shell">
      {/* Piso principal del dormitorio: madera oscura espresso/ébano con acabado satinado */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[roomCenterX, 0, 0]}
        receiveShadow
        name="dark-wood-floor"
      >
        <planeGeometry args={[width, depth]} />
        <meshPhysicalMaterial
          color="#d8cec6"
          map={textures.darkWoodFloor.map}
          normalMap={textures.darkWoodFloor.normalMap}
          normalScale={woodFloorNormalScale}
          roughnessMap={textures.darkWoodFloor.roughnessMap}
          roughness={0.54}
          metalness={0.06}
          clearcoat={0.25}
          clearcoatRoughness={0.38}
        />
      </mesh>

      {/* Pasillo / vestíbulo exterior de entrada (ROOM_ZONES.hallway: X[-2.40,-1.30], Z[2.65,4.15]) */}
      <group name="entrance-hallway">
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[hallwayZone.center[0], -0.001, hallwayZone.center[2]]}
          receiveShadow
        >
          <planeGeometry args={[hallwayZone.size[0], hallwayZone.size[2]]} />
          <meshStandardMaterial
            color="#d2c8c0"
            map={textures.darkWoodFloor.map}
            normalMap={textures.darkWoodFloor.normalMap}
            normalScale={woodFloorNormalScale}
            roughnessMap={textures.darkWoodFloor.roughnessMap}
            roughness={0.6}
            metalness={0.06}
          />
        </mesh>
        {/* Pared izquierda del pasillo */}
        <mesh
          position={[
            hallwayZone.min[0] - 0.04,
            height / 2,
            (zMax + wallThickness + hallwayZone.max[2]) / 2,
          ]}
          receiveShadow
        >
          <boxGeometry args={[0.08, height, hallwayZone.size[2] - wallThickness]} />
          <meshStandardMaterial color="#252830" roughness={0.86} />
        </mesh>
        {/* Pared derecha del pasillo sin invadir baño */}
        <mesh
          position={[
            hallwayRightWallX,
            height / 2,
            (zMax + wallThickness + hallwayZone.max[2]) / 2,
          ]}
          receiveShadow
        >
          <boxGeometry args={[0.05, height, hallwayZone.size[2] - wallThickness]} />
          <meshStandardMaterial color="#252830" roughness={0.86} />
        </mesh>
        {/* Pared trasera del pasillo */}
        <mesh position={[hallwayZone.center[0], height / 2, hallwayZone.max[2] + 0.04]} receiveShadow>
          <boxGeometry args={[hallwayZone.size[0] + 0.14, height, 0.08]} />
          <meshStandardMaterial color="#22252c" roughness={0.88} />
        </mesh>
        {/* Techo del pasillo */}
        <mesh position={[hallwayZone.center[0], height + 0.05, (zMax + hallwayZone.max[2]) / 2]}>
          <boxGeometry args={[hallwayZone.size[0] + 0.14, 0.1, hallwayZone.size[2]]} />
          <meshStandardMaterial color="#181a20" roughness={0.88} />
        </mesh>
        {/* Luminaria sutil de pasillo */}
        <mesh position={[hallwayZone.center[0], height - 0.004, zMax + 0.65]}>
          <cylinderGeometry args={[0.045, 0.045, 0.01, 16]} />
          <meshStandardMaterial color="#fff3e0" emissive="#ffd8a8" emissiveIntensity={1.6} />
        </mesh>
        <pointLight
          position={[hallwayZone.center[0], height - 0.2, zMax + 0.65]}
          color="#ffe0ba"
          intensity={0.55}
          distance={3.2}
          decay={2}
        />
      </group>

      {/* Alfombra gris acanalada central */}
      <group position={rugZone.center} name="area-rug">
        <mesh receiveShadow>
          <boxGeometry args={[rugZone.size[0], rugZone.size[1], rugZone.size[2]]} />
          <meshStandardMaterial
            map={textures.rug.map}
            normalMap={textures.rug.normalMap}
            normalScale={rugNormalScale}
            roughnessMap={textures.rug.roughnessMap}
            color="#858a94"
            roughness={0.94}
            metalness={0.02}
          />
        </mesh>
        <mesh position={[0, -0.002, 0]} receiveShadow>
          <boxGeometry
            args={[rugZone.size[0] + 0.014, rugZone.size[1] * 0.72, rugZone.size[2] + 0.014]}
          />
          <meshStandardMaterial color="#3c4048" roughness={0.95} />
        </mesh>
      </group>

      {/* PARED IZQUIERDA (X = -2.75) */}
      <mesh
        position={[xMin - wallThickness / 2, height / 2, leftBackCenterZ]}
        receiveShadow
        name="left-wall-wardrobe-corner"
      >
        <boxGeometry args={[wallThickness, height, leftBackDepth]} />
        <meshStandardMaterial color="#23262e" roughness={0.86} metalness={0.04} />
      </mesh>
      <mesh
        position={[xMin - wallThickness / 2, height / 2, leftBlueCenterZ]}
        receiveShadow
        name="left-wall-blue"
      >
        <boxGeometry args={[wallThickness, height, leftBlueDepth]} />
        <meshStandardMaterial color="#1f4a94" roughness={0.82} metalness={0.03} />
      </mesh>
      <mesh
        position={[xMin - wallThickness / 2, height / 2, leftFrontCenterZ]}
        receiveShadow
        name="left-wall-charcoal"
      >
        <boxGeometry args={[wallThickness, height, leftFrontDepth]} />
        <meshStandardMaterial color="#252830" roughness={0.86} metalness={0.04} />
      </mesh>

      {/* ESQUINA FRENTE-IZQUIERDA (X:[-2.72,-2.42] Z:[1.65,2.25]): listones oscuros/plata y lámpara de pie minimalista */}
      <group name="front-left-corner-accent">
        {/* Panel base delgado oscuro */}
        <mesh position={[xMin + 0.005, 1.42, 1.95]} receiveShadow>
          <boxGeometry args={[0.008, 2.66, 0.58]} />
          <meshStandardMaterial color="#171920" roughness={0.85} />
        </mesh>
        {/* 6 listones verticales oscuro/gris plata */}
        {[-0.22, -0.13, -0.04, 0.05, 0.14, 0.23].map((dz, idx) => (
          <mesh key={idx} position={[xMin + 0.018, 1.42, 1.95 + dz]}>
            <boxGeometry args={[0.02, 2.64, 0.026]} />
            <meshStandardMaterial
              color={idx === 1 || idx === 4 ? '#9aa3b2' : '#1b1e26'}
              metalness={idx === 1 || idx === 4 ? 0.65 : 0.18}
              roughness={idx === 1 || idx === 4 ? 0.32 : 0.62}
            />
          </mesh>
        ))}
        {/* Lámpara de pie minimalista (libre de doorSwing X>=-2.38) */}
        <group position={[xMin + 0.19, 0, 1.95]}>
          {/* Base circular negro mate */}
          <mesh position={[0, 0.014, 0]} receiveShadow>
            <cylinderGeometry args={[0.115, 0.12, 0.028, 20]} />
            <meshStandardMaterial color="#1a1d24" metalness={0.65} roughness={0.35} />
          </mesh>
          {/* Asta cepillada gris plata */}
          <mesh position={[0, 0.76, 0]}>
            <cylinderGeometry args={[0.012, 0.014, 1.48, 12]} />
            <meshStandardMaterial color="#b8c0ce" metalness={0.85} roughness={0.26} />
          </mesh>
          {/* Pantalla cilíndrica cálida con tapas negras */}
          <mesh position={[0, 1.5, 0]}>
            <cylinderGeometry args={[0.075, 0.075, 0.014, 18]} />
            <meshStandardMaterial color="#181a20" roughness={0.5} />
          </mesh>
          <mesh position={[0, 1.62, 0]}>
            <cylinderGeometry args={[0.072, 0.072, 0.22, 18]} />
            <meshStandardMaterial
              color={lamps ? '#fff3dd' : '#646974'}
              emissive="#ffbe6b"
              emissiveIntensity={lamps ? 1.45 : 0.02}
              roughness={0.45}
              toneMapped={!lamps}
            />
          </mesh>
          <mesh position={[0, 1.736, 0]}>
            <cylinderGeometry args={[0.075, 0.075, 0.014, 18]} />
            <meshStandardMaterial color="#181a20" roughness={0.5} />
          </mesh>
        </group>
      </group>

      {/* PARED TRASERA (Z = -2.65): gris oscuro detrás del clóset y neutro claro detrás de buró y cama */}
      <mesh
        position={[backLeftX, height / 2, zMin - wallThickness / 2]}
        receiveShadow
        name="back-wall-wardrobe"
      >
        <boxGeometry args={[backLeftW, height, wallThickness]} />
        <meshStandardMaterial color="#22252c" roughness={0.86} />
      </mesh>
      <mesh
        position={[backRightX, height / 2, zMin - wallThickness / 2]}
        receiveShadow
        name="back-wall-living"
      >
        <boxGeometry args={[backRightW, height, wallThickness]} />
        <meshStandardMaterial color="#cfd5e2" roughness={0.86} metalness={0.02} />
      </mesh>

      {/* PARED DERECHA (X = +2.85): gris rata oscuro */}
      <mesh position={[xMax + wallThickness / 2, height / 2, 0]} receiveShadow name="right-wall">
        <boxGeometry args={[wallThickness, height, depth]} />
        <meshStandardMaterial color="#23262e" roughness={0.86} metalness={0.05} />
      </mesh>

      {/* PARED FRONTAL (Z = +2.65): 5 segmentos que enmarcan puerta principal, puerta de baño y pared TV 98" */}
      <mesh position={[frontLeftSpanX, height / 2, frontWallZ]} receiveShadow name="front-wall-left">
        <boxGeometry args={[frontLeftSpanW, height, wallThickness]} />
        <meshStandardMaterial color="#252830" roughness={0.86} />
      </mesh>
      <mesh
        position={[doorZone.center[0], (height + doorZone.max[1]) / 2, frontWallZ]}
        receiveShadow
        name="front-wall-main-lintel"
      >
        <boxGeometry args={[doorZone.size[0], height - doorZone.max[1], wallThickness]} />
        <meshStandardMaterial color="#252830" roughness={0.86} />
      </mesh>
      <mesh
        position={[frontCenterPierX, height / 2, frontWallZ]}
        receiveShadow
        name="front-wall-center-pier"
      >
        <boxGeometry args={[frontCenterPierW, height, wallThickness]} />
        <meshStandardMaterial color="#252830" roughness={0.86} />
      </mesh>
      <mesh
        position={[bathDoorZone.center[0], (height + bathDoorZone.max[1]) / 2, frontWallZ]}
        receiveShadow
        name="front-wall-bath-lintel"
      >
        <boxGeometry args={[bathDoorZone.size[0], height - bathDoorZone.max[1], wallThickness]} />
        <meshStandardMaterial color="#252830" roughness={0.86} />
      </mesh>
      <mesh position={[frontRightSpanX, height / 2, frontWallZ]} receiveShadow name="front-wall-right">
        <boxGeometry args={[frontRightSpanW, height, wallThickness]} />
        <meshStandardMaterial color="#252830" roughness={0.86} />
      </mesh>

      {/* Zócalos gris plata satinado */}
      <mesh position={[xMin + 0.006, 0.038, 0]} receiveShadow>
        <boxGeometry args={[0.012, 0.076, depth]} />
        <meshStandardMaterial color="#9aa3b2" roughness={0.45} metalness={0.35} />
      </mesh>
      <mesh position={[xMax - 0.006, 0.038, 0]} receiveShadow>
        <boxGeometry args={[0.012, 0.076, depth]} />
        <meshStandardMaterial color="#9aa3b2" roughness={0.45} metalness={0.35} />
      </mesh>
      <mesh position={[(xMin + doorZone.min[0]) / 2, 0.038, zMax - 0.006]} receiveShadow>
        <boxGeometry args={[doorZone.min[0] - xMin, 0.076, 0.012]} />
        <meshStandardMaterial color="#9aa3b2" roughness={0.45} metalness={0.35} />
      </mesh>
      <mesh position={[frontCenterPierX, 0.038, zMax - 0.006]} receiveShadow>
        <boxGeometry args={[frontCenterPierW, 0.076, 0.012]} />
        <meshStandardMaterial color="#9aa3b2" roughness={0.45} metalness={0.35} />
      </mesh>
      <mesh position={[(bathDoorZone.max[0] + xMax) / 2, 0.038, zMax - 0.006]} receiveShadow>
        <boxGeometry args={[xMax - bathDoorZone.max[0], 0.076, 0.012]} />
        <meshStandardMaterial color="#9aa3b2" roughness={0.45} metalness={0.35} />
      </mesh>

      {/* ESPEJO DE CUERPO COMPLETO en pared derecha con marco metálico gris plata */}
      <group
        position={[mirrorZone.max[0] - 0.012, mirrorZone.center[1], mirrorZone.center[2]]}
        name="frameless-mirror"
        onClick={(e) => {
          e.stopPropagation();
          selectItem('mirror');
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          hoverItem('mirror');
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          hoverItem(null);
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh position={[0.007, 0, 0]}>
          <boxGeometry args={[0.012, mirrorZone.size[1], mirrorZone.size[2]]} />
          <meshStandardMaterial
            color={isMirrorHighlighted ? '#38bdf8' : '#2b303a'}
            metalness={0.85}
            roughness={0.3}
          />
        </mesh>

        {[
          {
            pos: [-0.002, mirrorZone.size[1] / 2 - 0.005, 0] as const,
            args: [0.014, 0.01, mirrorZone.size[2]] as const,
          },
          {
            pos: [-0.002, -mirrorZone.size[1] / 2 + 0.005, 0] as const,
            args: [0.014, 0.01, mirrorZone.size[2]] as const,
          },
          {
            pos: [-0.002, 0, mirrorZone.size[2] / 2 - 0.005] as const,
            args: [0.014, mirrorZone.size[1], 0.01] as const,
          },
          {
            pos: [-0.002, 0, -mirrorZone.size[2] / 2 + 0.005] as const,
            args: [0.014, mirrorZone.size[1], 0.01] as const,
          },
        ].map((trim, idx) => (
          <mesh key={idx} position={trim.pos}>
            <boxGeometry args={trim.args} />
            <meshStandardMaterial
              color={isMirrorHighlighted ? '#38bdf8' : '#b8c0ce'}
              metalness={0.86}
              roughness={0.24}
            />
          </mesh>
        ))}

        <mesh rotation={[0, -Math.PI / 2, 0]} position={[-0.001, 0, 0]}>
          <planeGeometry args={[mirrorZone.size[2] - 0.018, mirrorZone.size[1] - 0.018]} />
          {useDesktopMirrorReflector ? (
            <MeshReflectorMaterial
              mirror={0.9}
              blur={[0, 0]}
              resolution={256}
              mixBlur={0}
              mixStrength={1}
              roughness={0.04}
              metalness={0.92}
              color="#e2e8f4"
            />
          ) : (
            <meshPhysicalMaterial
              color="#dbe4f2"
              metalness={0.94}
              roughness={0.04}
              envMapIntensity={1.5}
            />
          )}
        </mesh>
      </group>
    </group>
  );
}

import { useMemo } from 'react';
import * as THREE from 'three';
import { MeshReflectorMaterial } from '@react-three/drei';
import { ROOM_DIMENSIONS, ROOM_ZONES } from '../../types/room';
import { useRoomStore } from '../../state/roomStore';
import { getRoomTextures } from '../../textures/proceduralTextures';

export interface RoomShellProps {
  /** Activa reflejos sutiles en el piso de losetas negras. */
  reflectiveFloor?: boolean;
}

/**
 * Envolvente arquitectónica principal del dormitorio gamer:
 * - Piso de losetas negras mate con textura PBR (color, normal, rugosidad) y reflejo sutil
 * - Pasillo/vestíbulo de entrada exterior (ROOM_ZONES.hallway)
 * - Alfombra gris acanalada con mapa de normales y rugosidad
 * - Pared izquierda (azul cobalto detrás del setup + neutro claro detrás de clóset/cama)
 * - Pared trasera (carbón detrás de cortinas) y pared derecha (carbón TV + espejo con marco fino)
 * - Pared frontal (Z=2.75) con DOS vanos reales: puerta principal y puerta del baño en suite
 */
export function RoomShell({ reflectiveFloor = true }: RoomShellProps) {
  const textures = useMemo(() => getRoomTextures(), []);
  const floorNormalScale = useMemo(() => new THREE.Vector2(0.55, 0.55), []);
  const rugNormalScale = useMemo(() => new THREE.Vector2(0.5, 0.5), []);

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

  const isMirrorHighlighted = selectedItem === 'mirror' || hoveredItem === 'mirror';

  const frontWallZ = zMax + wallThickness / 2;
  const leftOuterX = xMin - wallThickness;
  const rightOuterX = xMax + wallThickness;

  // Segmentos de pared frontal alrededor de puerta principal y puerta de baño
  const frontLeftSpanW = doorZone.min[0] - leftOuterX;
  const frontLeftSpanX = (leftOuterX + doorZone.min[0]) / 2;
  const frontCenterPierW = bathDoorZone.min[0] - doorZone.max[0];
  const frontCenterPierX = (doorZone.max[0] + bathDoorZone.min[0]) / 2;
  const frontRightSpanW = rightOuterX - bathDoorZone.max[0];
  const frontRightSpanX = (bathDoorZone.max[0] + rightOuterX) / 2;

  // División azul/neutro en pared izquierda alineada con borde frontal del clóset (Z = 0.94)
  const leftBlueSplitZ = 0.94;
  const leftBlueDepth = zMax - leftBlueSplitZ;
  const leftBlueCenterZ = (leftBlueSplitZ + zMax) / 2;
  const leftNeutralDepth = leftBlueSplitZ - zMin;
  const leftNeutralCenterZ = (zMin + leftBlueSplitZ) / 2;

  return (
    <group name="room-shell">
      {/* Piso principal del dormitorio: losetas negras mate con reflejo sutil (Y = 0) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[roomCenterX, 0, 0]}
        receiveShadow
        name="tiled-floor"
      >
        <planeGeometry args={[width, depth]} />
        {reflectiveFloor ? (
          <MeshReflectorMaterial
            mirror={0.32}
            blur={[240, 80]}
            resolution={512}
            mixBlur={1}
            mixStrength={13}
            roughness={0.68}
            metalness={0.2}
            depthScale={1}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color="#1c1e26"
            map={textures.floorTile.map}
            normalMap={textures.floorTile.normalMap}
            normalScale={floorNormalScale}
            roughnessMap={textures.floorTile.roughnessMap}
          />
        ) : (
          <meshStandardMaterial
            color="#1c1e26"
            map={textures.floorTile.map}
            normalMap={textures.floorTile.normalMap}
            normalScale={floorNormalScale}
            roughnessMap={textures.floorTile.roughnessMap}
            roughness={0.54}
            metalness={0.22}
          />
        )}
      </mesh>

      {/* Pasillo / vestíbulo exterior de entrada (ROOM_ZONES.hallway) */}
      <group name="entrance-hallway">
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[hallwayZone.center[0], -0.001, hallwayZone.center[2]]}
          receiveShadow
        >
          <planeGeometry args={[hallwayZone.size[0], hallwayZone.size[2]]} />
          <meshStandardMaterial
            color="#1a1c24"
            map={textures.floorTile.map}
            normalMap={textures.floorTile.normalMap}
            normalScale={floorNormalScale}
            roughnessMap={textures.floorTile.roughnessMap}
            roughness={0.6}
            metalness={0.18}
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
          <meshStandardMaterial color="#181a22" roughness={0.86} />
        </mesh>
        {/* Pared derecha del pasillo (X=-0.45..-0.37, sin invadir el baño X>=-0.05) */}
        <mesh
          position={[
            hallwayZone.max[0] + 0.04,
            height / 2,
            (zMax + wallThickness + hallwayZone.max[2]) / 2,
          ]}
          receiveShadow
        >
          <boxGeometry args={[0.08, height, hallwayZone.size[2] - wallThickness]} />
          <meshStandardMaterial color="#181a22" roughness={0.86} />
        </mesh>
        {/* Pared trasera del pasillo */}
        <mesh position={[hallwayZone.center[0], height / 2, hallwayZone.max[2] + 0.04]} receiveShadow>
          <boxGeometry args={[hallwayZone.size[0] + 0.16, height, 0.08]} />
          <meshStandardMaterial color="#161820" roughness={0.88} />
        </mesh>
        {/* Techo del pasillo */}
        <mesh position={[hallwayZone.center[0], height + 0.05, (zMax + hallwayZone.max[2]) / 2]}>
          <boxGeometry args={[hallwayZone.size[0] + 0.16, 0.1, hallwayZone.size[2]]} />
          <meshStandardMaterial color="#14161c" roughness={0.88} />
        </mesh>
        {/* Luminaria sutil de pasillo */}
        <mesh position={[hallwayZone.center[0], height - 0.004, zMax + 0.65]}>
          <cylinderGeometry args={[0.045, 0.045, 0.01, 20]} />
          <meshStandardMaterial color="#fff3e0" emissive="#ffd8a8" emissiveIntensity={1.6} />
        </mesh>
        <pointLight
          position={[hallwayZone.center[0], height - 0.18, zMax + 0.65]}
          color="#ffe0ba"
          intensity={0.55}
          distance={3.2}
          decay={2}
        />
      </group>

      {/* Alfombra gris acanalada con mapas de normales y rugosidad */}
      <group position={rugZone.center} name="area-rug">
        <mesh receiveShadow castShadow>
          <boxGeometry args={[rugZone.size[0], rugZone.size[1], rugZone.size[2]]} />
          <meshStandardMaterial
            map={textures.rug.map}
            normalMap={textures.rug.normalMap}
            normalScale={rugNormalScale}
            roughnessMap={textures.rug.roughnessMap}
            color="#828791"
            roughness={0.94}
            metalness={0.02}
          />
        </mesh>
        <mesh position={[0, -0.002, 0]} receiveShadow>
          <boxGeometry
            args={[rugZone.size[0] + 0.014, rugZone.size[1] * 0.72, rugZone.size[2] + 0.014]}
          />
          <meshStandardMaterial color="#32353d" roughness={0.95} />
        </mesh>
      </group>

      {/* PARED IZQUIERDA (X = -2.1) */}
      <mesh
        position={[xMin - wallThickness / 2, height / 2, leftBlueCenterZ]}
        receiveShadow
        name="left-wall-blue"
      >
        <boxGeometry args={[wallThickness, height, leftBlueDepth]} />
        <meshStandardMaterial color="#1f4a94" roughness={0.82} metalness={0.03} />
      </mesh>

      <mesh
        position={[xMin - wallThickness / 2, height / 2, leftNeutralCenterZ]}
        receiveShadow
        name="left-wall-neutral"
      >
        <boxGeometry args={[wallThickness, height, leftNeutralDepth]} />
        <meshStandardMaterial color="#cfd5e2" roughness={0.86} metalness={0.02} />
      </mesh>

      {/* PARED TRASERA (Z = -2.75): carbón oscuro detrás de cortinas */}
      <mesh
        position={[roomCenterX, height / 2, zMin - wallThickness / 2]}
        receiveShadow
        name="back-wall"
      >
        <boxGeometry args={[width + wallThickness * 2, height, wallThickness]} />
        <meshStandardMaterial color="#171920" roughness={0.88} metalness={0.04} />
      </mesh>

      {/* PARED DERECHA (X = +2.0): carbón oscuro zona TV y espejo */}
      <mesh
        position={[xMax + wallThickness / 2, height / 2, 0]}
        receiveShadow
        name="right-wall"
      >
        <boxGeometry args={[wallThickness, height, depth]} />
        <meshStandardMaterial color="#171920" roughness={0.86} metalness={0.05} />
      </mesh>

      {/* PARED FRONTAL (Z = +2.75): 5 segmentos que enmarcan puerta principal y puerta del baño */}
      <mesh position={[frontLeftSpanX, height / 2, frontWallZ]} receiveShadow name="front-wall-left">
        <boxGeometry args={[frontLeftSpanW, height, wallThickness]} />
        <meshStandardMaterial color="#1a1c24" roughness={0.86} />
      </mesh>
      <mesh
        position={[doorZone.center[0], (height + doorZone.max[1]) / 2, frontWallZ]}
        receiveShadow
        name="front-wall-main-lintel"
      >
        <boxGeometry args={[doorZone.size[0], height - doorZone.max[1], wallThickness]} />
        <meshStandardMaterial color="#1a1c24" roughness={0.86} />
      </mesh>
      <mesh
        position={[frontCenterPierX, height / 2, frontWallZ]}
        receiveShadow
        name="front-wall-center-pier"
      >
        <boxGeometry args={[frontCenterPierW, height, wallThickness]} />
        <meshStandardMaterial color="#1a1c24" roughness={0.86} />
      </mesh>
      <mesh
        position={[bathDoorZone.center[0], (height + bathDoorZone.max[1]) / 2, frontWallZ]}
        receiveShadow
        name="front-wall-bath-lintel"
      >
        <boxGeometry args={[bathDoorZone.size[0], height - bathDoorZone.max[1], wallThickness]} />
        <meshStandardMaterial color="#1a1c24" roughness={0.86} />
      </mesh>
      <mesh position={[frontRightSpanX, height / 2, frontWallZ]} receiveShadow name="front-wall-right">
        <boxGeometry args={[frontRightSpanW, height, wallThickness]} />
        <meshStandardMaterial color="#1a1c24" roughness={0.86} />
      </mesh>

      {/* Zócalos negro mate sin invadir los dos vanos de puerta */}
      <mesh position={[xMin + 0.006, 0.038, leftBlueCenterZ]} receiveShadow>
        <boxGeometry args={[0.012, 0.076, leftBlueDepth]} />
        <meshStandardMaterial color="#0d0e12" roughness={0.7} />
      </mesh>
      <mesh position={[xMax - 0.006, 0.038, 0]} receiveShadow>
        <boxGeometry args={[0.012, 0.076, depth]} />
        <meshStandardMaterial color="#0d0e12" roughness={0.7} />
      </mesh>
      <mesh position={[(xMin + doorZone.min[0]) / 2, 0.038, zMax - 0.006]} receiveShadow>
        <boxGeometry args={[doorZone.min[0] - xMin, 0.076, 0.012]} />
        <meshStandardMaterial color="#0d0e12" roughness={0.7} />
      </mesh>
      <mesh position={[frontCenterPierX, 0.038, zMax - 0.006]} receiveShadow>
        <boxGeometry args={[frontCenterPierW, 0.076, 0.012]} />
        <meshStandardMaterial color="#0d0e12" roughness={0.7} />
      </mesh>
      <mesh position={[(bathDoorZone.max[0] + xMax) / 2, 0.038, zMax - 0.006]} receiveShadow>
        <boxGeometry args={[xMax - bathDoorZone.max[0], 0.076, 0.012]} />
        <meshStandardMaterial color="#0d0e12" roughness={0.7} />
      </mesh>

      {/* ESPEJO DE CUERPO COMPLETO con marco metálico delgado */}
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
        <mesh position={[0.007, 0, 0]} castShadow>
          <boxGeometry args={[0.012, mirrorZone.size[1], mirrorZone.size[2]]} />
          <meshStandardMaterial
            color={isMirrorHighlighted ? '#38bdf8' : '#1b1e26'}
            metalness={0.85}
            roughness={0.32}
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
              color={isMirrorHighlighted ? '#38bdf8' : '#14171f'}
              metalness={0.88}
              roughness={0.28}
            />
          </mesh>
        ))}

        <mesh rotation={[0, -Math.PI / 2, 0]} position={[-0.001, 0, 0]}>
          <planeGeometry args={[mirrorZone.size[2] - 0.018, mirrorZone.size[1] - 0.018]} />
          <MeshReflectorMaterial
            mirror={0.92}
            blur={[36, 36]}
            resolution={512}
            mixBlur={0.18}
            mixStrength={1}
            roughness={0.04}
            metalness={0.92}
            color="#e2e8f4"
          />
        </mesh>
      </group>
    </group>
  );
}

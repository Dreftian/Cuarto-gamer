import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { ROOM_DIMENSIONS, ROOM_ZONES } from '../../types/room';
import { useRoomStore } from '../../state/roomStore';
import { getRoomTextures } from '../../textures/proceduralTextures';

export interface CurtainsAndDoorProps {
  /** Activa movimiento sutil en las cortinas. */
  animateCurtainSway?: boolean;
}

/**
 * Genera geometría de cortina plisada de piso a techo con densidad optimizada para 60 FPS.
 */
function createPleatedCurtainGeometry(
  width: number,
  height: number,
  folds: number,
  pleatDepth = 0.046,
): THREE.BufferGeometry {
  const segX = folds * 8;
  const segY = 10;
  const geo = new THREE.PlaneGeometry(width, height, segX, segY);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = (x + width / 2) / width;
    const v = (y + height / 2) / height;

    const headerEase = THREE.MathUtils.smoothstep(v, 0.9, 1.0);
    const floorGather = (1 - THREE.MathUtils.smoothstep(v, 0, 0.14)) * 0.007;
    const depthScale = 1 - headerEase * 0.42;

    const primaryFold = Math.sin(u * Math.PI * 2 * folds) * pleatDepth;
    const secondaryCrease = Math.sin(u * Math.PI * 2 * folds * 0.5 + 0.6) * (pleatDepth * 0.22);
    const zOffset = (primaryFold + secondaryCrease) * depthScale + floorGather;
    pos.setZ(i, zOffset);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Cortinas largas gris oscuro en la PARED DERECHA junto a la cama (ROOM_ZONES.curtains X:[2.20,2.34] Z:[-2.60,-0.52])
 * mirando hacia -X, más la puerta principal de nogal oscuro en el vano X:[-1.35,-0.35] Z:2.65
 * con más de 2m de espacio libre respecto al escritorio.
 */
export function CurtainsAndDoor({ animateCurtainSway = false }: CurtainsAndDoorProps) {
  const textures = useMemo(() => getRoomTextures(), []);
  const woodNormalScale = useMemo(() => new THREE.Vector2(0.45, 0.45), []);

  const bedBacklight = useRoomStore((s) => s.bedBacklight);
  const doorOpen = useRoomStore((s) => s.doorOpen);
  const selectedItem = useRoomStore((s) => s.selectedItem);
  const hoveredItem = useRoomStore((s) => s.hoveredItem);
  const toggle = useRoomStore((s) => s.toggle);
  const selectItem = useRoomStore((s) => s.selectItem);
  const hoverItem = useRoomStore((s) => s.hoverItem);

  const { zMax } = ROOM_DIMENSIONS;
  const curtainZone = ROOM_ZONES.curtains;
  const doorZone = ROOM_ZONES.doorway;

  // Paños en pared derecha: Z:[-2.60, -0.52] (largo total 2.08m)
  const panelAWidth = 1.04;
  const panelBWidth = 1.04;
  const curtainGeos = useMemo(
    () => ({
      panelA: createPleatedCurtainGeometry(panelAWidth, 2.81, 11, 0.044),
      panelB: createPleatedCurtainGeometry(panelBWidth, 2.81, 11, 0.044),
    }),
    [],
  );

  const doorPivotRef = useRef<THREE.Group>(null);
  const curtainsGroupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }, delta) => {
    if (doorPivotRef.current) {
      // Bisagra en [-0.35, 0, 2.65]; hoja hacia -X (0.98m de ancho).
      // Al rotar -2.18 rad (~125°) abre limpia hacia el pilar central sin acercarse al escritorio.
      const targetRot = doorOpen ? -2.18 : 0;
      doorPivotRef.current.rotation.y = THREE.MathUtils.damp(
        doorPivotRef.current.rotation.y,
        targetRot,
        7.5,
        delta,
      );
    }

    if (animateCurtainSway && curtainsGroupRef.current) {
      curtainsGroupRef.current.rotation.z = Math.sin(clock.getElapsedTime() * 0.6) * 0.0015;
    }
  });

  const isDoorHighlighted = selectedItem === 'door' || hoveredItem === 'door';

  const leafWidth = 0.98;
  const leafHeight = 2.15;
  const leafThick = 0.046;
  const doorFrameZ = zMax + 0.03;

  return (
    <group name="curtains-and-door">
      {/* CORTINAS GRIS OSCURO DE PISO A TECHO EN PARED DERECHA (mirando hacia -X junto a la cama) */}
      <group ref={curtainsGroupRef} name="right-wall-curtains">
        {/* Riel negro mate de techo (sin castShadow para máxima fluidez) */}
        <mesh position={[curtainZone.center[0], 2.832, curtainZone.center[2]]}>
          <boxGeometry args={[0.048, 0.022, curtainZone.size[2]]} />
          <meshStandardMaterial color="#0e1015" roughness={0.55} metalness={0.5} />
        </mesh>

        {/* Paño trasero (Z:[-2.60, -1.56]) */}
        <mesh
          geometry={curtainGeos.panelA}
          position={[curtainZone.center[0], 1.41, curtainZone.min[2] + panelAWidth / 2]}
          rotation={[0, -Math.PI / 2, 0]}
          receiveShadow
        >
          <meshStandardMaterial
            color="#242730"
            roughness={0.9}
            metalness={0.03}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Paño delantero (Z:[-1.56, -0.52]) */}
        <mesh
          geometry={curtainGeos.panelB}
          position={[curtainZone.center[0], 1.41, curtainZone.min[2] + panelAWidth + panelBWidth / 2]}
          rotation={[0, -Math.PI / 2, 0]}
          receiveShadow
        >
          <meshStandardMaterial
            color="#20232b"
            roughness={0.9}
            metalness={0.03}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Sutil halo púrpura de ventana detrás de las cortinas */}
        <mesh position={[curtainZone.max[0] - 0.002, 1.45, curtainZone.center[2]]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[curtainZone.size[2] - 0.12, 2.55]} />
          <meshBasicMaterial
            color="#9333ea"
            transparent
            opacity={bedBacklight ? 0.18 : 0}
          />
        </mesh>
      </group>

      {/* PUERTA PRINCIPAL DE NOGAL OSCURO EN EL VANO X:[-1.35, -0.35], Z:2.65 */}
      <group name="entrance-door-assembly">
        <mesh position={[doorZone.min[0] + 0.01, doorZone.max[1] / 2, doorFrameZ]} receiveShadow>
          <boxGeometry args={[0.036, doorZone.max[1], 0.16]} />
          <meshStandardMaterial
            map={textures.woodDoor.map}
            normalMap={textures.woodDoor.normalMap}
            normalScale={woodNormalScale}
            roughnessMap={textures.woodDoor.roughnessMap}
            color="#73533c"
            roughness={0.6}
          />
        </mesh>
        <mesh position={[doorZone.max[0] - 0.01, doorZone.max[1] / 2, doorFrameZ]} receiveShadow>
          <boxGeometry args={[0.036, doorZone.max[1], 0.16]} />
          <meshStandardMaterial
            map={textures.woodDoor.map}
            normalMap={textures.woodDoor.normalMap}
            normalScale={woodNormalScale}
            roughnessMap={textures.woodDoor.roughnessMap}
            color="#73533c"
            roughness={0.6}
          />
        </mesh>
        <mesh position={[doorZone.center[0], doorZone.max[1] + 0.012, doorFrameZ]} receiveShadow>
          <boxGeometry args={[doorZone.size[0] + 0.06, 0.055, 0.165]} />
          <meshStandardMaterial
            map={textures.woodDoor.map}
            normalMap={textures.woodDoor.normalMap}
            normalScale={woodNormalScale}
            roughnessMap={textures.woodDoor.roughnessMap}
            color="#73533c"
            roughness={0.6}
          />
        </mesh>

        {/* Hoja animada pivotando desde la bisagra derecha [-0.35, 0, 2.65] */}
        <group
          ref={doorPivotRef}
          position={[doorZone.max[0], 0, zMax]}
          onClick={(e) => {
            e.stopPropagation();
            toggle('doorOpen');
            selectItem('door');
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            hoverItem('door');
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            hoverItem(null);
            document.body.style.cursor = 'auto';
          }}
        >
          <mesh
            position={[-leafWidth / 2 - 0.01, leafHeight / 2 + 0.008, 0]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[leafWidth, leafHeight, leafThick]} />
            <meshStandardMaterial
              map={textures.woodDoor.map}
              normalMap={textures.woodDoor.normalMap}
              normalScale={woodNormalScale}
              roughnessMap={textures.woodDoor.roughnessMap}
              color={isDoorHighlighted ? '#ba8b68' : '#8a6448'}
              roughness={0.56}
              metalness={0.05}
            />
          </mesh>

          {[-1, 1].map((faceSign) => (
            <group
              key={faceSign}
              position={[-leafWidth / 2 - 0.01, 0, faceSign * (leafThick / 2 + 0.002)]}
            >
              <mesh position={[0, 1.48, 0]}>
                <boxGeometry args={[0.68, 1.04, 0.012]} />
                <meshStandardMaterial
                  map={textures.woodDoor.map}
                  normalMap={textures.woodDoor.normalMap}
                  normalScale={woodNormalScale}
                  color="#644530"
                  roughness={0.62}
                />
              </mesh>
              <mesh position={[0, 1.48, faceSign * 0.006]}>
                <boxGeometry args={[0.56, 0.92, 0.008]} />
                <meshStandardMaterial
                  map={textures.woodDoor.map}
                  normalMap={textures.woodDoor.normalMap}
                  normalScale={woodNormalScale}
                  color="#876144"
                  roughness={0.56}
                />
              </mesh>

              <mesh position={[0, 0.48, 0]}>
                <boxGeometry args={[0.68, 0.64, 0.012]} />
                <meshStandardMaterial
                  map={textures.woodDoor.map}
                  normalMap={textures.woodDoor.normalMap}
                  normalScale={woodNormalScale}
                  color="#644530"
                  roughness={0.62}
                />
              </mesh>
              <mesh position={[0, 0.48, faceSign * 0.006]}>
                <boxGeometry args={[0.56, 0.52, 0.008]} />
                <meshStandardMaterial
                  map={textures.woodDoor.map}
                  normalMap={textures.woodDoor.normalMap}
                  normalScale={woodNormalScale}
                  color="#876144"
                  roughness={0.56}
                />
              </mesh>

              <group position={[-0.39, 1.02, faceSign * 0.008]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.026, 0.028, 0.01, 14]} />
                  <meshStandardMaterial color="#d4a64a" metalness={0.9} roughness={0.24} />
                </mesh>
                <mesh position={[0, 0, faceSign * 0.022]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.01, 0.01, 0.044, 12]} />
                  <meshStandardMaterial color="#ddb158" metalness={0.92} roughness={0.22} />
                </mesh>
                <mesh position={[0.052, 0, faceSign * 0.042]}>
                  <boxGeometry args={[0.115, 0.018, 0.014]} />
                  <meshStandardMaterial color="#e5bc68" metalness={0.92} roughness={0.22} />
                </mesh>
                <mesh position={[0, -0.075, faceSign * 0.004]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.016, 0.016, 0.008, 12]} />
                  <meshStandardMaterial color="#cca044" metalness={0.9} roughness={0.26} />
                </mesh>
              </group>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}

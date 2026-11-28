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
 * Genera geometría de cortina plisada de piso a techo con doble frecuencia orgánica
 * y suavizado en el cabezal superior para simular caída textil realista.
 */
function createPleatedCurtainGeometry(
  width: number,
  height: number,
  folds: number,
  pleatDepth = 0.052,
): THREE.BufferGeometry {
  const segX = folds * 14;
  const segY = 18;
  const geo = new THREE.PlaneGeometry(width, height, segX, segY);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = (x + width / 2) / width;
    const v = (y + height / 2) / height;

    const headerEase = THREE.MathUtils.smoothstep(v, 0.9, 1.0);
    const floorGather = (1 - THREE.MathUtils.smoothstep(v, 0, 0.14)) * 0.008;
    const depthScale = 1 - headerEase * 0.42;

    const primaryFold = Math.sin(u * Math.PI * 2 * folds) * pleatDepth;
    const secondaryCrease = Math.sin(u * Math.PI * 2 * folds * 0.5 + 0.6) * (pleatDepth * 0.24);
    const zOffset = (primaryFold + secondaryCrease) * depthScale + floorGather;
    pos.setZ(i, zOffset);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Cortinas de 3 paños en pared trasera (carbón / blanco / carbón) con luz púrpura trasera,
 * y puerta principal de nogal oscuro con molduras talladas en el vano X:[-1.62,-0.62] Z:2.75
 * abriendo suavemente -2.18 rad hacia adentro sin obstruir el escritorio ni el tiro de entrada.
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

  // Cortinas cubren ROOM_ZONES.curtains X:[-2.08, 1.50] (ancho 3.58m)
  const leftW = 1.26;
  const centerW = 1.16;
  const rightW = 1.16;
  const leftX = curtainZone.min[0] + leftW / 2;
  const centerX = curtainZone.min[0] + leftW + centerW / 2;
  const rightX = curtainZone.min[0] + leftW + centerW + rightW / 2;
  const curtainZ = curtainZone.center[2];

  const curtainGeos = useMemo(
    () => ({
      left: createPleatedCurtainGeometry(leftW, 2.81, 14, 0.05),
      center: createPleatedCurtainGeometry(centerW, 2.81, 13, 0.044),
      right: createPleatedCurtainGeometry(rightW, 2.81, 13, 0.05),
    }),
    [centerW, leftW, rightW],
  );

  const doorPivotRef = useRef<THREE.Group>(null);
  const curtainsGroupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }, delta) => {
    if (doorPivotRef.current) {
      // Bisagra en [-0.62, 0, 2.75]; hoja hacia -X (0.98m de ancho).
      // Al rotar -2.18 rad (~125°) la hoja se repliega hacia el pilar frontal sin bloquear TV, consola ni planta.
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

  // Dimensiones dentro del vano X[-1.62, -0.62], Y[0, 2.18]
  const leafWidth = 0.98;
  const leafHeight = 2.15;
  const leafThick = 0.046;
  const doorFrameZ = zMax + 0.03;

  return (
    <group name="curtains-and-door">
      {/* CORTINAS DE 3 PAÑOS DE PISO A TECHO */}
      <group ref={curtainsGroupRef} name="back-wall-curtains">
        {/* Riel negro mate de techo */}
        <mesh position={[curtainZone.center[0], 2.832, curtainZ]}>
          <boxGeometry args={[curtainZone.size[0], 0.022, 0.048]} />
          <meshStandardMaterial color="#0e1015" roughness={0.55} metalness={0.5} />
        </mesh>

        {/* Paño izquierdo gris carbón oscuro */}
        <mesh
          geometry={curtainGeos.left}
          position={[leftX, 1.41, curtainZ]}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial
            color="#22252d"
            roughness={0.92}
            sheen={0.45}
            sheenRoughness={0.75}
            sheenColor="#3f4454"
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Paño central blanco traslúcido */}
        <mesh
          geometry={curtainGeos.center}
          position={[centerX, 1.41, curtainZ - 0.008]}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial
            color="#f2f5fb"
            emissive="#6d28d9"
            emissiveIntensity={bedBacklight ? 0.16 : 0}
            roughness={0.86}
            sheen={0.35}
            sheenColor="#ddd6fe"
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Paño derecho gris carbón oscuro */}
        <mesh
          geometry={curtainGeos.right}
          position={[rightX, 1.41, curtainZ]}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial
            color="#22252d"
            roughness={0.92}
            sheen={0.45}
            sheenRoughness={0.75}
            sheenColor="#3f4454"
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Retroiluminación púrpura ambiental detrás del paño blanco */}
        <mesh position={[centerX, 1.48, curtainZone.min[2] - 0.004]}>
          <planeGeometry args={[1.38, 2.58]} />
          <meshBasicMaterial
            color="#9333ea"
            transparent
            opacity={bedBacklight ? 0.25 : 0}
          />
        </mesh>
        <pointLight
          position={[centerX, 1.65, curtainZone.max[2] + 0.12]}
          color="#a855f7"
          intensity={bedBacklight ? 0.58 : 0}
          distance={3.3}
          decay={2}
        />
      </group>

      {/* PUERTA PRINCIPAL DE NOGAL OSCURO EN EL VANO X:[-1.62, -0.62] */}
      <group name="entrance-door-assembly">
        <mesh position={[doorZone.min[0] + 0.01, doorZone.max[1] / 2, doorFrameZ]} castShadow receiveShadow>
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
        <mesh position={[doorZone.max[0] - 0.01, doorZone.max[1] / 2, doorFrameZ]} castShadow receiveShadow>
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
        <mesh position={[doorZone.center[0], doorZone.max[1] + 0.012, doorFrameZ]} castShadow receiveShadow>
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

        {/* Hoja animada pivotando desde la bisagra derecha [-0.62, 0, 2.75] */}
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
                  <cylinderGeometry args={[0.026, 0.028, 0.01, 20]} />
                  <meshStandardMaterial color="#d4a64a" metalness={0.9} roughness={0.24} />
                </mesh>
                <mesh position={[0, 0, faceSign * 0.022]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.01, 0.01, 0.044, 14]} />
                  <meshStandardMaterial color="#ddb158" metalness={0.92} roughness={0.22} />
                </mesh>
                <mesh position={[0.052, 0, faceSign * 0.042]}>
                  <boxGeometry args={[0.115, 0.018, 0.014]} />
                  <meshStandardMaterial color="#e5bc68" metalness={0.92} roughness={0.22} />
                </mesh>
                <mesh position={[0, -0.075, faceSign * 0.004]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.016, 0.016, 0.008, 16]} />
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

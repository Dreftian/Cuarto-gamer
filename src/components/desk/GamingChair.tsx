import * as THREE from 'three';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { useRoomStore } from '../../state/roomStore';
import { AVATAR_ANCHORS } from '../../types/room';
import { getRoomTextures } from '../../textures/proceduralTextures';
import { useDeskItemHandlers } from './deskInteraction';

export interface GamingChairProps {
  /** Optional override for swivel state (defaults to roomStore.chairSwivel). */
  swiveled?: boolean;
}

const { origin, baseRotationY, swivelDeltaY } = AVATAR_ANCHORS.chair;

/**
 * Contoured racing backrest silhouette matching frame_018/frame_019.
 */
function createRacingBackrestGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.155, -0.34);
  shape.lineTo(0.155, -0.34);
  shape.quadraticCurveTo(0.19, -0.26, 0.195, -0.05);
  shape.quadraticCurveTo(0.205, 0.14, 0.165, 0.24);
  shape.quadraticCurveTo(0.13, 0.31, 0.115, 0.36);
  shape.quadraticCurveTo(0.095, 0.43, 0, 0.435);
  shape.quadraticCurveTo(-0.095, 0.43, -0.115, 0.36);
  shape.quadraticCurveTo(-0.13, 0.31, -0.165, 0.24);
  shape.quadraticCurveTo(-0.205, 0.14, -0.195, -0.05);
  shape.quadraticCurveTo(-0.19, -0.26, -0.155, -0.34);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.058,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 4,
    curveSegments: 20,
  });
  geo.center();
  return geo;
}

/**
 * Ergonomic white/light-grey/black racing gaming chair aligned to AVATAR_ANCHORS.chair,
 * featuring 'DOPEGAMINGSETUP' branding, black racing stripes & piping, neck/lumbar pillows,
 * white contoured armrests, and 5-star caster swivel base.
 */
export function GamingChair({ swiveled: swiveledProp }: GamingChairProps) {
  const storeSwiveled = useRoomStore((s) => s.chairSwivel);
  const avatarPose = useRoomStore((s) => s.avatarPose);
  const toggle = useRoomStore((s) => s.toggle);
  const swiveled = swiveledProp ?? storeSwiveled;

  const textures = useMemo(() => getRoomTextures(), []);
  const backrestGeo = useMemo(() => createRacingBackrestGeometry(), []);

  const chair = useDeskItemHandlers('gaming-chair', () => {
    if (swiveledProp === undefined && avatarPose !== 'seated') {
      toggle('chairSwivel');
    }
  });

  const swivelRef = useRef<THREE.Group>(null);
  const currentAngle = useRef(baseRotationY);

  useFrame((_, delta) => {
    const effectiveSwivel = avatarPose === 'seated' ? false : swiveled;
    const target = effectiveSwivel ? baseRotationY + swivelDeltaY : baseRotationY;
    currentAngle.current = THREE.MathUtils.damp(currentAngle.current, target, 6.5, delta);
    if (swivelRef.current) {
      swivelRef.current.rotation.y = currentAngle.current;
    }
  });

  const baseArmAngles = useMemo(
    () => [0, 1, 2, 3, 4].map((i) => (i * Math.PI * 2) / 5),
    [],
  );

  return (
    <group position={[origin[0], origin[1], origin[2]]} {...chair.bind}>
      {/* === 5-STAR CASTER BASE (FIXED ON FLOOR) === */}
      <group>
        <mesh position={[0, 0.105, 0]} castShadow>
          <cylinderGeometry args={[0.042, 0.054, 0.05, 20]} />
          <meshStandardMaterial color="#181a20" roughness={0.42} metalness={0.45} />
        </mesh>
        {baseArmAngles.map((ang, idx) => (
          <group key={idx} rotation={[0, ang, 0]}>
            <RoundedBox
              args={[0.036, 0.024, 0.27]}
              radius={0.01}
              smoothness={3}
              position={[0, 0.085, 0.15]}
              rotation={[0.15, 0, 0]}
              castShadow
            >
              <meshStandardMaterial color="#1b1d24" roughness={0.45} metalness={0.4} />
            </RoundedBox>
            {/* Subtle silver-white top accent plate on star leg */}
            <RoundedBox
              args={[0.018, 0.005, 0.18]}
              radius={0.002}
              smoothness={2}
              position={[0, 0.097, 0.16]}
              rotation={[0.15, 0, 0]}
            >
              <meshStandardMaterial color="#d4d8e0" roughness={0.35} metalness={0.4} />
            </RoundedBox>
            <mesh position={[0, 0.046, 0.275]} castShadow>
              <cylinderGeometry args={[0.008, 0.008, 0.038, 10]} />
              <meshStandardMaterial color="#4b5563" roughness={0.35} metalness={0.7} />
            </mesh>
            {[-0.014, 0.014].map((wx, wIdx) => (
              <mesh
                key={wIdx}
                position={[wx, 0.025, 0.275]}
                rotation={[0, 0, Math.PI / 2]}
                castShadow
              >
                <cylinderGeometry args={[0.025, 0.025, 0.013, 16]} />
                <meshStandardMaterial color="#111317" roughness={0.75} />
              </mesh>
            ))}
          </group>
        ))}
        <mesh position={[0, 0.23, 0]} castShadow>
          <cylinderGeometry args={[0.024, 0.026, 0.23, 18]} />
          <meshStandardMaterial color="#15171c" roughness={0.3} metalness={0.7} />
        </mesh>
      </group>

      {/* === SWIVELING UPPER SEAT ASSEMBLY === */}
      <group ref={swivelRef} rotation={[0, baseRotationY, 0]}>
        <RoundedBox args={[0.17, 0.04, 0.21]} radius={0.01} smoothness={3} position={[0, 0.36, 0]} castShadow>
          <meshStandardMaterial color="#181a20" roughness={0.45} metalness={0.5} />
        </RoundedBox>

        {/* === CONTOURED SEAT CUSHION (TOP AT Y = 0.46) === */}
        <group position={[0, 0.415, 0.02]}>
          <RoundedBox args={[0.36, 0.088, 0.46]} radius={0.032} smoothness={4} castShadow receiveShadow>
            <meshStandardMaterial
              color="#cfd4dc"
              roughness={0.68}
              metalness={0.04}
              emissive={chair.isHighlighted ? '#38bdf8' : '#000000'}
              emissiveIntensity={chair.isHighlighted ? 0.12 : 0}
            />
          </RoundedBox>
          {/* Subtle seat seam lines */}
          {[-0.09, 0.09].map((sx, idx) => (
            <mesh key={idx} position={[sx, 0.0445, 0]}>
              <boxGeometry args={[0.005, 0.002, 0.4]} />
              <meshStandardMaterial color="#9aa1ad" roughness={0.8} />
            </mesh>
          ))}
          {[-0.195, 0.195].map((bx, idx) => (
            <group key={idx} position={[bx, 0.024, 0.01]} rotation={[0, 0, idx === 0 ? -0.2 : 0.2]}>
              <RoundedBox args={[0.088, 0.1, 0.44]} radius={0.035} smoothness={4} castShadow receiveShadow>
                <meshStandardMaterial color="#eef1f6" roughness={0.62} metalness={0.04} />
              </RoundedBox>
              <RoundedBox
                args={[0.014, 0.016, 0.42]}
                radius={0.005}
                smoothness={2}
                position={[idx === 0 ? 0.038 : -0.038, 0.042, 0]}
              >
                <meshStandardMaterial color="#15171d" roughness={0.5} />
              </RoundedBox>
            </group>
          ))}
        </group>

        {/* === ADJUSTABLE ARMRESTS === */}
        {[-0.275, 0.275].map((ax, idx) => (
          <group key={idx} position={[ax, 0.465, 0]}>
            <RoundedBox
              args={[0.1, 0.022, 0.04]}
              radius={0.008}
              smoothness={3}
              position={[idx === 0 ? 0.045 : -0.045, -0.085, 0]}
              castShadow
            >
              <meshStandardMaterial color="#1b1d24" roughness={0.4} metalness={0.6} />
            </RoundedBox>
            <RoundedBox args={[0.034, 0.21, 0.044]} radius={0.01} smoothness={3} position={[0, 0.02, 0]} castShadow>
              <meshStandardMaterial color="#1b1d24" roughness={0.45} metalness={0.45} />
            </RoundedBox>
            <RoundedBox
              args={[0.082, 0.03, 0.24]}
              radius={0.012}
              smoothness={4}
              position={[0, 0.13, 0.03]}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial color="#eef1f6" roughness={0.5} metalness={0.05} />
            </RoundedBox>
          </group>
        ))}

        {/* === SLEEK CONTOURED RACING BACKREST === */}
        <group position={[0, 0.81, -0.18]} rotation={[-0.1, 0, 0]}>
          <mesh geometry={backrestGeo} castShadow receiveShadow>
            <meshStandardMaterial
              color="#cfd4dc"
              roughness={0.68}
              metalness={0.04}
              emissive={chair.isHighlighted ? '#38bdf8' : '#000000'}
              emissiveIntensity={chair.isHighlighted ? 0.12 : 0}
            />
          </mesh>

          {/* Twin vertical black racing stripes on front face (matching frame_019) */}
          {[-0.088, 0.088].map((sx, idx) => (
            <mesh key={idx} position={[sx, -0.04, 0.049]}>
              <boxGeometry args={[0.024, 0.56, 0.004]} />
              <meshStandardMaterial color="#17191f" roughness={0.55} />
            </mesh>
          ))}

          {/* Rear stitched spine detail */}
          <RoundedBox args={[0.18, 0.56, 0.018]} radius={0.008} smoothness={3} position={[0, -0.04, -0.045]}>
            <meshStandardMaterial color="#dfe3ea" roughness={0.6} />
          </RoundedBox>

          {/* Harness cutout grommets */}
          {[-0.062, 0.062].map((hx, idx) => (
            <RoundedBox
              key={idx}
              args={[0.062, 0.034, 0.098]}
              radius={0.01}
              smoothness={3}
              position={[hx, 0.23, 0]}
            >
              <meshStandardMaterial color="#17191f" roughness={0.45} />
            </RoundedBox>
          ))}

          {/* Contoured white side wing bolsters + black piping */}
          {[-0.185, 0.185].map((wx, idx) => (
            <group key={idx} position={[wx, -0.06, 0.025]} rotation={[0, idx === 0 ? 0.26 : -0.26, idx === 0 ? 0.04 : -0.04]}>
              <RoundedBox args={[0.088, 0.54, 0.094]} radius={0.036} smoothness={4} castShadow receiveShadow>
                <meshStandardMaterial color="#eef1f6" roughness={0.62} metalness={0.04} />
              </RoundedBox>
              <RoundedBox
                args={[0.014, 0.5, 0.018]}
                radius={0.005}
                smoothness={2}
                position={[idx === 0 ? 0.038 : -0.038, 0, 0.04]}
              >
                <meshStandardMaterial color="#15171d" roughness={0.5} />
              </RoundedBox>
            </group>
          ))}

          {/* === ROUNDED WHITE LUMBAR PILLOW WITH 'DOPEGAMINGSETUP' === */}
          <group position={[0, -0.18, 0.068]}>
            <RoundedBox args={[0.255, 0.115, 0.062]} radius={0.026} smoothness={4} castShadow receiveShadow>
              <meshStandardMaterial color="#eef1f6" roughness={0.65} />
            </RoundedBox>
            <mesh position={[0, 0, 0.032]}>
              <planeGeometry args={[0.22, 0.084]} />
              <meshStandardMaterial map={textures.chairLogoLight} roughness={0.68} />
            </mesh>
          </group>

          {/* === ROUNDED WHITE NECK PILLOW + BLACK SIDE CAPS === */}
          <group position={[0, 0.325, 0.062]}>
            <RoundedBox args={[0.225, 0.1, 0.058]} radius={0.025} smoothness={4} castShadow receiveShadow>
              <meshStandardMaterial color="#eef1f6" roughness={0.62} />
            </RoundedBox>
            {[-0.105, 0.105].map((cx, idx) => (
              <RoundedBox
                key={idx}
                args={[0.024, 0.082, 0.054]}
                radius={0.008}
                smoothness={2}
                position={[cx, 0, -0.004]}
              >
                <meshStandardMaterial color="#15171d" roughness={0.6} />
              </RoundedBox>
            ))}
            {[-0.062, 0.062].map((sx, idx) => (
              <mesh key={idx} position={[sx, -0.05, -0.026]} rotation={[0.25, 0, 0]}>
                <boxGeometry args={[0.022, 0.095, 0.008]} />
                <meshStandardMaterial color="#14161b" roughness={0.7} />
              </mesh>
            ))}
          </group>
        </group>
      </group>
    </group>
  );
}

export default GamingChair;

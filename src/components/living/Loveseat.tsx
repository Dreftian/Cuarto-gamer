import { RoundedBox } from '@react-three/drei';
import { AVATAR_ANCHORS, ROOM_ZONES } from '../../types/room';
import { useLivingInteraction } from './useLivingInteraction';

export interface LoveseatProps {
  castShadow?: boolean;
  receiveShadow?: boolean;
}

/**
 * Mini Sofá Tipo Pareja (`ROOM_ZONES.loveseat` X:[0.58,2.02] Z:[0.58,1.34]) facing +Z
 * directly toward the 80" TV & PlayStation/Nintendo console collection.
 * Upholstered in gris rata with gris plata legs/piping and negro/blanco throw pillows.
 */
export function Loveseat({ castShadow = true, receiveShadow = true }: LoveseatProps) {
  const { isHovered, isSelected, handlers } = useLivingInteraction({ itemId: 'loveseat' });

  const bounds = ROOM_ZONES.loveseat;
  const centerX = bounds.center[0]; // 0.94 (centered in front of 98" TV & AVATAR_ANCHORS.sofa)
  const centerZ = bounds.center[2]; // 0.96
  const widthX = bounds.size[0]; // 1.56
  const depthZ = bounds.size[2]; // 0.76
  const seatTopY = AVATAR_ANCHORS.sofa.seatTopY; // 0.42

  const innerWidth = widthX - 0.28; // 1.28 between armrests
  const cushionWidth = innerWidth / 2 - 0.015; // ~0.625
  const cushionOffsetX = cushionWidth / 2 + 0.01;
  const pillowOffsetX = widthX / 2 - 0.25; // ~0.53

  const highlightEmissive = isHovered || isSelected ? '#312e81' : '#000000';
  const highlightInt = isSelected ? 0.14 : isHovered ? 0.08 : 0;

  return (
    <group name="loveseat" position={[centerX, 0, centerZ]} {...handlers}>
      {/* 4 Tapered gris plata metal legs */}
      {[
        [-widthX / 2 + 0.09, 0.06, -depthZ / 2 + 0.08],
        [widthX / 2 - 0.09, 0.06, -depthZ / 2 + 0.08],
        [-widthX / 2 + 0.09, 0.06, depthZ / 2 - 0.08],
        [widthX / 2 - 0.09, 0.06, depthZ / 2 - 0.08],
      ].map(([lx, ly, lz], idx) => (
        <mesh key={idx} position={[lx, ly, lz]} receiveShadow={receiveShadow}>
          <cylinderGeometry args={[0.02, 0.013, 0.12, 10]} />
          <meshStandardMaterial color="#b8bec9" roughness={0.35} metalness={0.65} />
        </mesh>
      ))}

      {/* Lower upholstered base deck in gris rata */}
      <RoundedBox
        args={[widthX - 0.04, 0.16, depthZ - 0.04]}
        radius={0.025}
        smoothness={2}
        position={[0, 0.2, 0]}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      >
        <meshStandardMaterial
          color="#4f535b"
          roughness={0.86}
          emissive={highlightEmissive}
          emissiveIntensity={highlightInt}
        />
      </RoundedBox>

      {/* Gris plata metallic accent trim along front base */}
      <mesh position={[0, 0.135, depthZ / 2 - 0.022]}>
        <boxGeometry args={[widthX - 0.12, 0.014, 0.012]} />
        <meshStandardMaterial color="#cbd1db" roughness={0.32} metalness={0.65} />
      </mesh>

      {/* Twin plush gris rata seat cushions (top surface at Y = seatTopY = 0.42) */}
      {[-cushionOffsetX, cushionOffsetX].map((cx, idx) => (
        <RoundedBox
          key={idx}
          args={[cushionWidth, 0.14, depthZ - 0.16]}
          radius={0.036}
          smoothness={2}
          position={[cx, seatTopY - 0.07, 0.03]}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        >
          <meshStandardMaterial
            color="#5c6069"
            roughness={0.85}
            emissive={highlightEmissive}
            emissiveIntensity={highlightInt}
          />
        </RoundedBox>
      ))}

      {/* Backrest frame at -Z */}
      <RoundedBox
        args={[widthX - 0.04, 0.56, 0.14]}
        radius={0.03}
        smoothness={2}
        position={[0, 0.52, -depthZ / 2 + 0.08]}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      >
        <meshStandardMaterial
          color="#4a4e56"
          roughness={0.88}
          emissive={highlightEmissive}
          emissiveIntensity={highlightInt}
        />
      </RoundedBox>

      {/* Twin plush backrest cushions facing +Z */}
      {[-cushionOffsetX, cushionOffsetX].map((cx, idx) => (
        <RoundedBox
          key={idx}
          args={[cushionWidth - 0.01, 0.38, 0.14]}
          radius={0.04}
          smoothness={2}
          position={[cx, 0.58, -depthZ / 2 + 0.18]}
          rotation={[-0.14, 0, 0]}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        >
          <meshStandardMaterial color="#61656f" roughness={0.84} />
        </RoundedBox>
      ))}

      {/* Left & Right sculpted armrests with gris plata piping */}
      {[-widthX / 2 + 0.08, widthX / 2 - 0.08].map((ax, idx) => (
        <group key={idx} position={[ax, 0.42, 0.01]}>
          <RoundedBox
            args={[0.13, 0.34, depthZ - 0.05]}
            radius={0.032}
            smoothness={2}
            castShadow={castShadow}
            receiveShadow={receiveShadow}
          >
            <meshStandardMaterial color="#52565f" roughness={0.86} />
          </RoundedBox>
          <mesh position={[0, 0.172, 0]}>
            <boxGeometry args={[0.012, 0.008, depthZ - 0.14]} />
            <meshStandardMaterial color="#b8bec9" roughness={0.4} metalness={0.45} />
          </mesh>
        </group>
      ))}

      {/* Decorative negro & blanco throw pillows at the left/right corners */}
      <RoundedBox
        args={[0.24, 0.22, 0.09]}
        radius={0.032}
        smoothness={2}
        position={[-pillowOffsetX, 0.52, -0.06]}
        rotation={[-0.22, 0.38, -0.1]}
      >
        <meshStandardMaterial color="#16181d" roughness={0.82} />
      </RoundedBox>
      <RoundedBox
        args={[0.22, 0.2, 0.085]}
        radius={0.03}
        smoothness={2}
        position={[pillowOffsetX, 0.51, -0.06]}
        rotation={[-0.22, -0.38, 0.1]}
      >
        <meshStandardMaterial color="#f1f3f6" roughness={0.8} />
      </RoundedBox>
    </group>
  );
}

export default Loveseat;

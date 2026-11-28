import { RoundedBox } from '@react-three/drei';
import type { ThreeElements } from '@react-three/fiber';

const SKIN_COLOR = '#d7a180';
const HAIR_COLOR = '#181a22';
const HOODIE_COLOR = '#1f232c';
const HOODIE_DARK = '#151820';
const HOODIE_ACCENT_CYAN = '#06b6d4';
const HOODIE_ACCENT_WHITE = '#e5e9f0';
const JOGGER_COLOR = '#15171e';
const SNEAKER_UPPER = '#1b1f28';
const SNEAKER_SOLE = '#edf1f7';

/**
 * Articulated stylized-realistic head, face, neck, and layered dark hair.
 * Hidden automatically in first-person view so the camera never clips inside the skull.
 */
export function AvatarHead({
  visible = true,
  ...groupProps
}: { visible?: boolean } & ThreeElements['group']) {
  if (!visible) return null;

  return (
    <group name="avatar-head-group" {...groupProps}>
      {/* Neck */}
      <mesh position={[0, -0.095, -0.006]} castShadow receiveShadow>
        <cylinderGeometry args={[0.042, 0.048, 0.09, 18]} />
        <meshStandardMaterial color={SKIN_COLOR} roughness={0.64} metalness={0.02} />
      </mesh>

      {/* Cranium */}
      <mesh position={[0, 0.008, -0.004]} scale={[0.088, 0.102, 0.096]} castShadow receiveShadow>
        <sphereGeometry args={[1, 24, 20]} />
        <meshStandardMaterial color={SKIN_COLOR} roughness={0.62} metalness={0.02} />
      </mesh>

      {/* Sculpted jaw & chin */}
      <RoundedBox
        args={[0.118, 0.095, 0.115]}
        radius={0.038}
        smoothness={4}
        position={[0, -0.036, 0.015]}
        rotation={[0.14, 0, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={SKIN_COLOR} roughness={0.62} metalness={0.02} />
      </RoundedBox>

      {/* Nose bridge */}
      <RoundedBox
        args={[0.02, 0.038, 0.026]}
        radius={0.008}
        smoothness={3}
        position={[0, -0.012, 0.086]}
        rotation={[-0.22, 0, 0]}
        castShadow
      >
        <meshStandardMaterial color="#ce9472" roughness={0.64} />
      </RoundedBox>

      {/* Ears */}
      {[-0.086, 0.086].map((ex, idx) => (
        <mesh
          key={idx}
          position={[ex, -0.006, -0.008]}
          rotation={[0, idx === 0 ? -0.2 : 0.2, 0]}
          scale={[0.014, 0.028, 0.02]}
          castShadow
        >
          <sphereGeometry args={[1, 12, 10]} />
          <meshStandardMaterial color="#cb906e" roughness={0.65} />
        </mesh>
      ))}

      {/* Eyes & Eyebrows */}
      {[-0.031, 0.031].map((ex, idx) => (
        <group key={idx} position={[ex, 0.005, 0.078]}>
          {/* Sclera */}
          <mesh scale={[0.013, 0.0085, 0.006]}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshStandardMaterial color="#f5f7fa" roughness={0.25} />
          </mesh>
          {/* Dark brown iris */}
          <mesh position={[0, 0, 0.0038]} scale={[0.0068, 0.0068, 0.004]}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshStandardMaterial color="#2a1d17" roughness={0.2} />
          </mesh>
          {/* Pupil */}
          <mesh position={[0, 0, 0.0062]} scale={[0.0036, 0.0036, 0.003]}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshStandardMaterial color="#090a0d" roughness={0.15} />
          </mesh>
          {/* Eyebrow */}
          <RoundedBox
            args={[0.03, 0.007, 0.012]}
            radius={0.003}
            smoothness={2}
            position={[0, 0.019, 0.002]}
            rotation={[0, 0, idx === 0 ? 0.07 : -0.07]}
          >
            <meshStandardMaterial color={HAIR_COLOR} roughness={0.8} />
          </RoundedBox>
        </group>
      ))}

      {/* Subtle relaxed mouth */}
      <RoundedBox
        args={[0.034, 0.0055, 0.008]}
        radius={0.0025}
        smoothness={2}
        position={[0, -0.048, 0.078]}
      >
        <meshStandardMaterial color="#b3725b" roughness={0.7} />
      </RoundedBox>

      {/* === STYLED LAYERED DARK HAIR === */}
      <group position={[0, 0.02, -0.006]}>
        {/* Main crown hair cap */}
        <mesh position={[0, 0.025, -0.006]} scale={[0.094, 0.088, 0.104]} castShadow>
          <sphereGeometry args={[1, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
          <meshStandardMaterial color={HAIR_COLOR} roughness={0.82} metalness={0.05} />
        </mesh>
        {/* Back taper */}
        <RoundedBox
          args={[0.156, 0.115, 0.075]}
          radius={0.032}
          smoothness={3}
          position={[0, -0.02, -0.062]}
          rotation={[0.18, 0, 0]}
          castShadow
        >
          <meshStandardMaterial color={HAIR_COLOR} roughness={0.84} />
        </RoundedBox>
        {/* Side temple tapers */}
        {[-0.082, 0.082].map((sx, idx) => (
          <RoundedBox
            key={idx}
            args={[0.024, 0.085, 0.082]}
            radius={0.01}
            smoothness={3}
            position={[sx, 0.005, -0.01]}
            rotation={[0, 0, idx === 0 ? -0.1 : 0.1]}
            castShadow
          >
            <meshStandardMaterial color={HAIR_COLOR} roughness={0.84} />
          </RoundedBox>
        ))}
        {/* Textured swept front quiff / fringe */}
        {(
          [
            { x: -0.035, y: 0.075, z: 0.048, rot: [-0.25, -0.2, 0.18], s: [0.065, 0.044, 0.075] },
            { x: 0.012, y: 0.082, z: 0.052, rot: [-0.3, 0.12, -0.14], s: [0.072, 0.048, 0.082] },
            { x: 0.048, y: 0.068, z: 0.044, rot: [-0.22, 0.28, -0.24], s: [0.055, 0.04, 0.068] },
          ] satisfies Array<{
            x: number;
            y: number;
            z: number;
            rot: [number, number, number];
            s: [number, number, number];
          }>
        ).map((lock, idx) => (
          <RoundedBox
            key={idx}
            args={lock.s}
            radius={0.018}
            smoothness={3}
            position={[lock.x, lock.y, lock.z]}
            rotation={lock.rot}
            castShadow
          >
            <meshStandardMaterial color="#1f222d" roughness={0.8} metalness={0.06} />
          </RoundedBox>
        ))}
      </group>
    </group>
  );
}

/**
 * Casual dark-charcoal gamer hoodie/jacket with subtle cyan & white accents,
 * front kangaroo pocket, drawstrings, and collar hood resting behind the neck.
 * Origin is at the pelvis center; torso extends upward along +Y (~0.42m to shoulders).
 */
export function AvatarHoodieTorso({
  showHead = true,
}: {
  showHead?: boolean;
}) {
  return (
    <group name="avatar-hoodie-torso">
      {/* Pelvis / hoodie ribbed bottom hem */}
      <RoundedBox
        args={[0.29, 0.135, 0.175]}
        radius={0.048}
        smoothness={4}
        position={[0, 0.01, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={HOODIE_DARK} roughness={0.85} metalness={0.03} />
      </RoundedBox>

      {/* Main abdomen & chest jacket body */}
      <RoundedBox
        args={[0.325, 0.34, 0.185]}
        radius={0.058}
        smoothness={4}
        position={[0, 0.21, 0.004]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={HOODIE_COLOR} roughness={0.84} metalness={0.04} />
      </RoundedBox>

      {/* Upper shoulder yoke */}
      <RoundedBox
        args={[0.37, 0.115, 0.172]}
        radius={0.048}
        smoothness={4}
        position={[0, 0.365, -0.002]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={HOODIE_COLOR} roughness={0.84} metalness={0.04} />
      </RoundedBox>

      {/* Subtle crisp white & cyan chest accent stripe + zip line */}
      <RoundedBox
        args={[0.01, 0.31, 0.012]}
        radius={0.003}
        smoothness={2}
        position={[0, 0.22, 0.095]}
      >
        <meshStandardMaterial color="#12141a" roughness={0.5} metalness={0.35} />
      </RoundedBox>
      <RoundedBox
        args={[0.28, 0.014, 0.01]}
        radius={0.004}
        smoothness={2}
        position={[0, 0.285, 0.093]}
      >
        <meshStandardMaterial color={HOODIE_ACCENT_WHITE} roughness={0.5} />
      </RoundedBox>
      <RoundedBox
        args={[0.14, 0.009, 0.011]}
        radius={0.003}
        smoothness={2}
        position={[0.07, 0.273, 0.094]}
      >
        <meshStandardMaterial
          color={HOODIE_ACCENT_CYAN}
          emissive={HOODIE_ACCENT_CYAN}
          emissiveIntensity={0.35}
          roughness={0.4}
        />
      </RoundedBox>

      {/* Kangaroo front pocket */}
      <RoundedBox
        args={[0.23, 0.125, 0.025]}
        radius={0.012}
        smoothness={3}
        position={[0, 0.12, 0.088]}
        castShadow
      >
        <meshStandardMaterial color="#191c24" roughness={0.86} />
      </RoundedBox>

      {/* Drawstrings with white/cyan tips */}
      {[-0.032, 0.032].map((dx, idx) => (
        <group key={idx} position={[dx, 0.31, 0.098]} rotation={[0.04, 0, idx === 0 ? 0.04 : -0.04]}>
          <mesh position={[0, -0.05, 0]}>
            <cylinderGeometry args={[0.0035, 0.0035, 0.1, 8]} />
            <meshStandardMaterial color={HOODIE_ACCENT_WHITE} roughness={0.65} />
          </mesh>
          <mesh position={[0, -0.102, 0]}>
            <cylinderGeometry args={[0.004, 0.004, 0.016, 8]} />
            <meshStandardMaterial color={HOODIE_ACCENT_CYAN} roughness={0.35} />
          </mesh>
        </group>
      ))}

      {/* Folded hood collar resting behind shoulders (kept low in first-person) */}
      <RoundedBox
        args={[0.195, 0.075, 0.115]}
        radius={0.032}
        smoothness={4}
        position={[0, showHead ? 0.415 : 0.39, -0.065]}
        rotation={[-0.25, 0, 0]}
        castShadow
      >
        <meshStandardMaterial color="#191c24" roughness={0.86} />
      </RoundedBox>
    </group>
  );
}

/**
 * Single articulated arm segment (sleeve or forearm) oriented along local -Y from 0 to -length.
 */
export function ArmSegment({
  length,
  topRadius,
  bottomRadius,
  isForearm = false,
}: {
  length: number;
  topRadius: number;
  bottomRadius: number;
  isForearm?: boolean;
}) {
  return (
    <group>
      {/* Joint cap at origin */}
      <mesh castShadow receiveShadow>
        <sphereGeometry args={[topRadius * 0.98, 16, 14]} />
        <meshStandardMaterial color={HOODIE_COLOR} roughness={0.84} />
      </mesh>
      {/* Sleeve tube along -Y */}
      <mesh position={[0, -length / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[topRadius, bottomRadius, length, 18]} />
        <meshStandardMaterial color={HOODIE_COLOR} roughness={0.84} metalness={0.04} />
      </mesh>
      {/* Subtle cyan/white sleeve stripe on upper arm or ribbed cuff on forearm */}
      {isForearm ? (
        <mesh position={[0, -length + 0.02, 0]} castShadow>
          <cylinderGeometry args={[bottomRadius + 0.003, bottomRadius + 0.001, 0.034, 16]} />
          <meshStandardMaterial color={HOODIE_DARK} roughness={0.88} />
        </mesh>
      ) : (
        <mesh position={[0, -length * 0.42, 0]}>
          <cylinderGeometry args={[topRadius * 0.95, bottomRadius * 1.05, 0.012, 16]} />
          <meshStandardMaterial color={HOODIE_ACCENT_CYAN} roughness={0.45} />
        </mesh>
      )}
    </group>
  );
}

/**
 * Sculpted relaxed hand extending along -Y (wrist at 0, fingertips around -0.088),
 * palm facing -Z (downward when forearm points forward).
 */
export function AvatarHand({ side }: { side: 'left' | 'right' }) {
  const thumbX = side === 'left' ? -0.026 : 0.026;
  return (
    <group>
      {/* Wrist */}
      <mesh castShadow>
        <sphereGeometry args={[0.024, 12, 10]} />
        <meshStandardMaterial color={SKIN_COLOR} roughness={0.64} />
      </mesh>
      {/* Palm */}
      <RoundedBox
        args={[0.056, 0.058, 0.022]}
        radius={0.009}
        smoothness={3}
        position={[0, -0.032, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={SKIN_COLOR} roughness={0.64} />
      </RoundedBox>
      {/* Four softly curled fingers (curl toward palmar -Z side) */}
      {[-0.02, -0.007, 0.006, 0.019].map((fx, idx) => (
        <group key={idx} position={[fx, -0.06, -0.002]} rotation={[0.32, 0, 0]}>
          <RoundedBox args={[0.011, 0.034, 0.011]} radius={0.0045} smoothness={2} position={[0, -0.014, 0]} castShadow>
            <meshStandardMaterial color={SKIN_COLOR} roughness={0.64} />
          </RoundedBox>
        </group>
      ))}
      {/* Thumb (angled outward on medial side, curled slightly toward -Z) */}
      <group position={[thumbX, -0.028, -0.006]} rotation={[0.28, 0, side === 'left' ? -0.45 : 0.45]}>
        <RoundedBox args={[0.012, 0.028, 0.012]} radius={0.005} smoothness={2} position={[0, -0.012, 0]} castShadow>
          <meshStandardMaterial color={SKIN_COLOR} roughness={0.64} />
        </RoundedBox>
      </group>
    </group>
  );
}

/**
 * Tapered jogger leg segment oriented along local -Y from 0 to -length.
 */
export function LegSegment({
  length,
  topRadius,
  bottomRadius,
  isCalf = false,
}: {
  length: number;
  topRadius: number;
  bottomRadius: number;
  isCalf?: boolean;
}) {
  return (
    <group>
      <mesh castShadow receiveShadow>
        <sphereGeometry args={[topRadius * 0.96, 16, 14]} />
        <meshStandardMaterial color={JOGGER_COLOR} roughness={0.86} />
      </mesh>
      <mesh position={[0, -length / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[topRadius, bottomRadius, length, 18]} />
        <meshStandardMaterial color={JOGGER_COLOR} roughness={0.86} metalness={0.03} />
      </mesh>
      {isCalf && (
        <mesh position={[0, -length + 0.024, 0]} castShadow>
          <cylinderGeometry args={[bottomRadius + 0.004, bottomRadius + 0.002, 0.038, 16]} />
          <meshStandardMaterial color="#101218" roughness={0.9} />
        </mesh>
      )}
    </group>
  );
}

/**
 * Low-top gamer sneaker with ankle at (0, 0, 0), sole bottom at y = -0.076,
 * toe pointing toward +Z.
 */
export function AvatarSneaker() {
  return (
    <group name="avatar-sneaker">
      {/* Ankle collar */}
      <mesh position={[0, -0.018, -0.008]} castShadow>
        <cylinderGeometry args={[0.042, 0.045, 0.044, 16]} />
        <meshStandardMaterial color={SNEAKER_UPPER} roughness={0.72} />
      </mesh>
      {/* Main sneaker upper */}
      <RoundedBox
        args={[0.088, 0.052, 0.215]}
        radius={0.022}
        smoothness={4}
        position={[0, -0.04, 0.042]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={SNEAKER_UPPER} roughness={0.68} metalness={0.06} />
      </RoundedBox>
      {/* White sculpted midsole */}
      <RoundedBox
        args={[0.092, 0.024, 0.224]}
        radius={0.01}
        smoothness={3}
        position={[0, -0.062, 0.042]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={SNEAKER_SOLE} roughness={0.42} metalness={0.04} />
      </RoundedBox>
      {/* Dark outsole tread bottom (bottom face at y = -0.076) */}
      <RoundedBox
        args={[0.09, 0.008, 0.22]}
        radius={0.003}
        smoothness={2}
        position={[0, -0.072, 0.042]}
      >
        <meshStandardMaterial color="#101216" roughness={0.85} />
      </RoundedBox>
      {/* Cyan heel tab & side accent */}
      <RoundedBox
        args={[0.092, 0.016, 0.042]}
        radius={0.005}
        smoothness={2}
        position={[0, -0.04, -0.045]}
      >
        <meshStandardMaterial color={HOODIE_ACCENT_CYAN} roughness={0.42} />
      </RoundedBox>
      {/* White laces / tongue */}
      <RoundedBox
        args={[0.048, 0.018, 0.075]}
        radius={0.007}
        smoothness={2}
        position={[0, -0.014, 0.045]}
        rotation={[0.28, 0, 0]}
      >
        <meshStandardMaterial color={HOODIE_ACCENT_WHITE} roughness={0.55} />
      </RoundedBox>
    </group>
  );
}

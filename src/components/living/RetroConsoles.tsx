import { RoundedBox } from '@react-three/drei';
import { useLivingInteraction } from './useLivingInteraction';

export interface RetroConsolesProps {
  consoleTopY: number;
  consoleCenterZ: number;
  maxX: number;
  receiveShadow?: boolean;
}

/**
 * Historical PlayStation (PS1, PS2, PS3, PS4) & docked Nintendo Switch lineup
 * arranged side-by-side along the 1.76m media console (`clickable` as `'retro-consoles'`).
 */
export function RetroConsoles({
  consoleTopY,
  consoleCenterZ,
  maxX,
  receiveShadow = true,
}: RetroConsolesProps) {
  const { isHovered, isSelected, handlers } = useLivingInteraction({ itemId: 'retro-consoles' });

  const hoverEmissive = isHovered || isSelected ? '#1d4ed8' : '#000000';
  const hoverInt = isSelected ? 0.2 : isHovered ? 0.12 : 0;
  const z = consoleCenterZ + 0.01;

  // Positioned left-to-right alongside PS5 (0.56), DualSense (0.75), and lamps (1.98, 2.10)
  const ps4X = maxX - 1.22; // 0.96
  const ps3X = maxX - 0.96; // 1.22
  const ps2X = maxX - 0.78; // 1.40
  const ps1X = maxX - 0.60; // 1.58
  const switchX = maxX - 0.37; // 1.81

  return (
    <group name="retro-consoles" {...handlers}>
      {/* ==================== PS4 (Matte/Gloss Black Dual-Slab w/ Blue LED Strip) ==================== */}
      <group position={[ps4X, consoleTopY, z]}>
        {/* Lower matte chassis */}
        <RoundedBox args={[0.21, 0.022, 0.19]} radius={0.003} smoothness={1} position={[0, 0.011, 0]} receiveShadow={receiveShadow}>
          <meshStandardMaterial color="#181a20" roughness={0.55} emissive={hoverEmissive} emissiveIntensity={hoverInt} />
        </RoundedBox>
        {/* Upper slanted glossy/matte split top */}
        <RoundedBox args={[0.21, 0.02, 0.184]} radius={0.003} smoothness={1} position={[0, 0.032, 0.003]}>
          <meshStandardMaterial color="#111318" roughness={0.22} metalness={0.18} emissive={hoverEmissive} emissiveIntensity={hoverInt} />
        </RoundedBox>
        {/* Signature PS4 glowing blue light line */}
        <mesh position={[0, 0.022, -0.092]}>
          <boxGeometry args={[0.17, 0.003, 0.004]} />
          <meshStandardMaterial color="#60a5fa" emissive="#2563eb" emissiveIntensity={1.5} />
        </mesh>
      </group>

      {/* ==================== PS3 (Curved Glossy Black Top w/ Gris Plata Trim) ==================== */}
      <group position={[ps3X, consoleTopY, z]}>
        <RoundedBox args={[0.21, 0.042, 0.185]} radius={0.006} smoothness={1} position={[0, 0.021, 0]} receiveShadow={receiveShadow}>
          <meshStandardMaterial color="#101217" roughness={0.18} metalness={0.22} emissive={hoverEmissive} emissiveIntensity={hoverInt} />
        </RoundedBox>
        {/* Curved glossy upper dome */}
        <mesh position={[0, 0.046, 0.006]} scale={[1, 0.38, 0.9]}>
          <cylinderGeometry args={[0.095, 0.104, 0.038, 12]} />
          <meshStandardMaterial color="#0b0d11" roughness={0.14} metalness={0.25} emissive={hoverEmissive} emissiveIntensity={hoverInt} />
        </mesh>
        {/* Gris plata front chrome accent strip */}
        <mesh position={[0, 0.034, -0.092]}>
          <boxGeometry args={[0.175, 0.008, 0.004]} />
          <meshStandardMaterial color="#cbd1db" roughness={0.28} metalness={0.75} />
        </mesh>
      </group>

      {/* ==================== PS2 (Vertical Matte-Black Ribbed Monolith w/ Blue LED) ==================== */}
      <group position={[ps2X, consoleTopY, z]}>
        {/* Vertical base stand */}
        <mesh position={[0, 0.007, 0]}>
          <boxGeometry args={[0.072, 0.014, 0.17]} />
          <meshStandardMaterial color="#181a20" roughness={0.5} />
        </mesh>
        {/* Main black monolithic tower */}
        <RoundedBox args={[0.056, 0.21, 0.155]} radius={0.003} smoothness={1} position={[0, 0.118, 0]} receiveShadow={receiveShadow}>
          <meshStandardMaterial color="#14161b" roughness={0.58} emissive={hoverEmissive} emissiveIntensity={hoverInt} />
        </RoundedBox>
        {/* Offset slim upper wing */}
        <mesh position={[-0.014, 0.118, 0.006]}>
          <boxGeometry args={[0.032, 0.21, 0.14]} />
          <meshStandardMaterial color="#1a1d24" roughness={0.62} />
        </mesh>
        {/* Signature blue/green power & eject LED dots */}
        <mesh position={[0.018, 0.175, -0.079]}>
          <boxGeometry args={[0.006, 0.012, 0.003]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={1.5} />
        </mesh>
      </group>

      {/* ==================== PS1 (1994 Classic Gris Plata / Grey Square w/ Circular Disc Lid) ==================== */}
      <group position={[ps1X, consoleTopY, z]}>
        <RoundedBox args={[0.175, 0.036, 0.155]} radius={0.004} smoothness={1} position={[0, 0.018, 0]} receiveShadow={receiveShadow}>
          <meshStandardMaterial color="#c4c8d0" roughness={0.52} emissive={hoverEmissive} emissiveIntensity={hoverInt} />
        </RoundedBox>
        {/* Circular top disc lid */}
        <mesh position={[0, 0.037, 0]}>
          <cylinderGeometry args={[0.058, 0.06, 0.005, 16]} />
          <meshStandardMaterial color="#b4b9c2" roughness={0.48} />
        </mesh>
        {/* Power & Open circular buttons */}
        <mesh position={[-0.064, 0.037, -0.04]}>
          <cylinderGeometry args={[0.012, 0.012, 0.004, 10]} />
          <meshStandardMaterial color="#949aa4" roughness={0.5} />
        </mesh>
        <mesh position={[0.064, 0.037, -0.04]}>
          <cylinderGeometry args={[0.012, 0.012, 0.004, 10]} />
          <meshStandardMaterial color="#949aa4" roughness={0.5} />
        </mesh>
        {/* Front controller ports strip */}
        <mesh position={[0, 0.015, -0.078]}>
          <boxGeometry args={[0.13, 0.014, 0.004]} />
          <meshStandardMaterial color="#4b505a" roughness={0.6} />
        </mesh>
      </group>

      {/* ==================== NINTENDO SWITCH (Docked w/ Neon Blue & Red Joy-Cons) ==================== */}
      <group position={[switchX, consoleTopY, z]}>
        {/* Dock front & back shell */}
        <RoundedBox args={[0.135, 0.082, 0.048]} radius={0.004} smoothness={1} position={[0, 0.041, 0]} receiveShadow={receiveShadow}>
          <meshStandardMaterial color="#1b1d23" roughness={0.48} emissive={hoverEmissive} emissiveIntensity={hoverInt} />
        </RoundedBox>
        {/* Tablet screen peeking above dock */}
        <mesh position={[0, 0.062, -0.002]}>
          <boxGeometry args={[0.125, 0.078, 0.012]} />
          <meshStandardMaterial color="#0b0d11" roughness={0.2} />
        </mesh>
        {/* Subtle white Switch emblem on dock front */}
        <mesh position={[0, 0.044, -0.025]}>
          <boxGeometry args={[0.022, 0.022, 0.002]} />
          <meshStandardMaterial color="#e5e7eb" roughness={0.4} />
        </mesh>
        {/* Left Joy-Con (Neon Blue - viewer's right when facing -Z, or left side) */}
        <RoundedBox args={[0.026, 0.088, 0.014]} radius={0.007} smoothness={1} position={[0.074, 0.056, -0.002]}>
          <meshStandardMaterial color="#0ea5e9" roughness={0.35} />
        </RoundedBox>
        {/* Right Joy-Con (Neon Red) */}
        <RoundedBox args={[0.026, 0.088, 0.014]} radius={0.007} smoothness={1} position={[-0.074, 0.056, -0.002]}>
          <meshStandardMaterial color="#ef4444" roughness={0.35} />
        </RoundedBox>
        {/* Tiny black Joy-Con thumbsticks */}
        {[0.074, -0.074].map((jx, idx) => (
          <mesh key={idx} position={[jx, idx === 0 ? 0.074 : 0.05, -0.011]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.005, 0.005, 0.006, 8]} />
            <meshStandardMaterial color="#111318" roughness={0.5} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export default RetroConsoles;

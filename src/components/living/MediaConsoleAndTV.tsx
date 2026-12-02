import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import { useRoomStore } from '../../state/roomStore';
import { getRoomTextures } from '../../textures/proceduralTextures';
import { ROOM_ZONES } from '../../types/room';
import { useLivingInteraction } from './useLivingInteraction';

export interface MediaConsoleAndTVProps {
  castShadow?: boolean;
  receiveShadow?: boolean;
}

/**
 * Front-Right Wall entertainment zone (`Z=+2.65`, facing `-Z` directly toward the bed):
 * 85" OLED wall-mounted TV (`ROOM_ZONES.tvScreen`), white 3-drawer media console on 4 block feet
 * (`ROOM_ZONES.tvConsole`), twin amber lamps with black faceted caps, DualSense, and curved-fin PS5.
 */
export function MediaConsoleAndTV({
  castShadow = true,
  receiveShadow = true,
}: MediaConsoleAndTVProps) {
  const tvPower = useRoomStore((s) => s.tvPower);
  const lamps = useRoomStore((s) => s.lamps);
  const toggle = useRoomStore((s) => s.toggle);

  const textures = useMemo(() => getRoomTextures(), []);

  const tvHit = useLivingInteraction({ itemId: 'tv' });
  const lampsHit = useLivingInteraction({
    itemId: 'lamps',
    onActivate: () => toggle('lamps'),
  });
  const ps5Hit = useLivingInteraction({ itemId: 'ps5' });

  // Sculpted flared PS5 side plate geometry matching curved real-world fins
  const ps5PlateGeom = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.115, 0.0);
    shape.lineTo(0.115, 0.0);
    shape.bezierCurveTo(0.122, 0.14, 0.132, 0.28, 0.135, 0.39);
    shape.quadraticCurveTo(0.0, 0.402, -0.135, 0.388);
    shape.bezierCurveTo(-0.126, 0.26, -0.118, 0.12, -0.115, 0.0);
    const extrude = new THREE.ExtrudeGeometry(shape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 1,
    });
    extrude.center();
    return extrude;
  }, []);

  useEffect(() => {
    return () => {
      ps5PlateGeom.dispose();
    };
  }, [ps5PlateGeom]);

  const tvBounds = ROOM_ZONES.tvScreen;
  const conBounds = ROOM_ZONES.tvConsole;

  // TV mounted on Front-Right Wall (Z=+2.65), facing -Z toward bed
  const tvCenterX = tvBounds.center[0]; // 1.18
  const tvCenterY = tvBounds.center[1]; // 1.48
  const tvCenterZ = tvBounds.center[2]; // 2.575
  const tvWidth = tvBounds.size[0] - 0.02; // 1.22
  const tvHeight = Math.min(tvBounds.size[1] - 0.02, (tvWidth * 9) / 16 + 0.06); // ~0.75 widescreen inside bounds

  // Console along Front-Right Wall (X:[0.48, 1.88], Z:[2.18, 2.63]), front face at -Z (2.18)
  const conCenterX = conBounds.center[0]; // 1.18
  const conCenterZ = conBounds.center[2]; // 2.405
  const conLengthX = conBounds.size[0] - 0.02; // 1.38
  const conDepthZ = conBounds.size[2] - 0.02; // 0.43
  const conTopY = 0.48;
  const conFrontZ = conBounds.min[2]; // 2.18

  const drawerWidth = conLengthX * 0.54; // ~0.745
  const sideDoorWidth = (conLengthX - drawerWidth - 0.04) / 2; // ~0.298
  const sideDoorOffset = drawerWidth / 2 + 0.02 + sideDoorWidth / 2;

  const tvHighlight = tvHit.isHovered || tvHit.isSelected ? 0.12 : 0;

  return (
    <group name="media-console-and-tv">
      {/* ==================== 85" OLED WALL-MOUNTED TV (Front-Right Wall, facing -Z) ==================== */}
      <group name="wall-tv" position={[tvCenterX, tvCenterY, tvCenterZ]} {...tvHit.handlers}>
        {/* Subtle purple ambient backlight halo behind the TV (+Z toward wall/hex panels) */}
        <mesh position={[0, 0, 0.048]}>
          <boxGeometry args={[tvWidth - 0.06, tvHeight - 0.06, 0.008]} />
          <meshStandardMaterial
            color={tvPower ? '#7c3aed' : '#18181b'}
            emissive={tvPower ? '#8b5cf6' : '#000000'}
            emissiveIntensity={tvPower ? 1.35 : 0}
            roughness={0.5}
          />
        </mesh>
        {tvPower && (
          <pointLight
            position={[0, 0, -0.25]}
            color="#a78bfa"
            intensity={1.1}
            distance={2.5}
            decay={2}
          />
        )}

        {/* Slim rear VESA mount bracket */}
        <mesh position={[0, 0, 0.03]}>
          <boxGeometry args={[0.42, 0.3, 0.04]} />
          <meshStandardMaterial color="#111216" roughness={0.55} metalness={0.45} />
        </mesh>

        {/* Ultra-thin matte-black OLED bezel & chassis */}
        <RoundedBox
          args={[tvWidth, tvHeight, 0.024]}
          radius={0.005}
          smoothness={1}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        >
          <meshStandardMaterial
            color="#0b0c10"
            roughness={0.32}
            metalness={0.55}
            emissive={tvHighlight > 0 ? '#6366f1' : '#000000'}
            emissiveIntensity={tvHighlight}
          />
        </RoundedBox>

        {/* OLED Display surface facing -Z toward bed */}
        <mesh position={[0, 0, -0.013]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[tvWidth - 0.022, tvHeight - 0.022]} />
          {tvPower ? (
            <meshPhysicalMaterial
              map={textures.tvGameplay}
              emissiveMap={textures.tvGameplay}
              emissive="#ffffff"
              emissiveIntensity={0.88}
              roughness={0.18}
              metalness={0.04}
              clearcoat={0.38}
              clearcoatRoughness={0.14}
            />
          ) : (
            <meshPhysicalMaterial
              color="#050608"
              roughness={0.08}
              metalness={0.2}
              clearcoat={0.75}
              clearcoatRoughness={0.08}
            />
          )}
        </mesh>
      </group>

      {/* ==================== WHITE MEDIA CONSOLE (facing -Z, 4 short block feet) ==================== */}
      <group name="media-console">
        {/* 4 short white block feet */}
        {[
          [conCenterX - conLengthX / 2 + 0.055, 0.022, conCenterZ - conDepthZ / 2 + 0.045],
          [conCenterX + conLengthX / 2 - 0.055, 0.022, conCenterZ - conDepthZ / 2 + 0.045],
          [conCenterX - conLengthX / 2 + 0.055, 0.022, conCenterZ + conDepthZ / 2 - 0.045],
          [conCenterX + conLengthX / 2 - 0.055, 0.022, conCenterZ + conDepthZ / 2 - 0.045],
        ].map(([fx, fy, fz], idx) => (
          <mesh key={idx} position={[fx, fy, fz]} receiveShadow={receiveShadow}>
            <boxGeometry args={[0.085, 0.044, 0.06]} />
            <meshStandardMaterial color="#e6e8ee" roughness={0.45} />
          </mesh>
        ))}

        {/* Sleek white main console cabinet */}
        <RoundedBox
          args={[conLengthX, conTopY - 0.044, conDepthZ]}
          radius={0.007}
          smoothness={1}
          position={[conCenterX, 0.044 + (conTopY - 0.044) / 2, conCenterZ]}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        >
          <meshStandardMaterial color="#f2f3f6" roughness={0.38} metalness={0.03} />
        </RoundedBox>

        {/* Subtle top-trim shadow groove across front (-Z) face */}
        <mesh position={[conCenterX, conTopY - 0.028, conFrontZ + 0.004]}>
          <boxGeometry args={[conLengthX - 0.01, 0.005, 0.008]} />
          <meshStandardMaterial color="#9ca3af" roughness={0.5} />
        </mesh>

        {/* 3 wide horizontal center drawers + slim metallic handle bars on -Z face */}
        {[0.125, 0.255, 0.385].map((drawerY, idx) => (
          <group key={idx} position={[conCenterX, drawerY, conFrontZ + 0.007]}>
            <RoundedBox
              args={[drawerWidth, 0.118, 0.016]}
              radius={0.004}
              smoothness={1}
              receiveShadow={receiveShadow}
            >
              <meshStandardMaterial color="#f6f7fa" roughness={0.38} />
            </RoundedBox>
            <mesh position={[0, 0.022, -0.009]}>
              <boxGeometry args={[0.36, 0.007, 0.006]} />
              <meshStandardMaterial color="#64748b" roughness={0.4} metalness={0.6} />
            </mesh>
            <mesh position={[0, 0.062, -0.004]}>
              <boxGeometry args={[drawerWidth, 0.006, 0.01]} />
              <meshStandardMaterial color="#252932" roughness={0.85} />
            </mesh>
          </group>
        ))}

        {/* Flanking clean white side doors/panels */}
        {[conCenterX - sideDoorOffset, conCenterX + sideDoorOffset].map((sideX, idx) => (
          <RoundedBox
            key={idx}
            args={[sideDoorWidth, 0.38, 0.016]}
            radius={0.004}
            smoothness={1}
            position={[sideX, 0.25, conFrontZ + 0.007]}
            receiveShadow={receiveShadow}
          >
            <meshStandardMaterial color="#f5f6f9" roughness={0.38} />
          </RoundedBox>
        ))}
      </group>

      {/* ==================== TWIN AMBER PILLAR LAMPS (left side when facing +Z -> +X near shelf) ==================== */}
      <group name="console-amber-lamps" {...lampsHit.handlers}>
        {[conBounds.max[0] - 0.18, conBounds.max[0] - 0.33].map((lampX, idx) => (
          <group key={idx} position={[lampX, conTopY, conCenterZ - 0.03]}>
            {/* Black hexagonal faceted bottom cap */}
            <mesh position={[0, 0.015, 0]}>
              <cylinderGeometry args={[0.044, 0.046, 0.03, 6]} />
              <meshStandardMaterial color="#14161b" roughness={0.42} metalness={0.45} />
            </mesh>

            {/* Warm amber/gold glowing frosted cylinder */}
            <mesh position={[0, 0.132, 0]}>
              <cylinderGeometry args={[0.037, 0.037, 0.205, 16]} />
              <meshStandardMaterial
                color={lamps ? '#ffbe55' : '#e5e0d5'}
                emissive={lamps ? '#ff9918' : '#000000'}
                emissiveIntensity={lamps ? 2.05 : 0}
                roughness={0.28}
              />
            </mesh>

            {/* Black hexagonal faceted top cap */}
            <mesh position={[0, 0.247, 0]}>
              <cylinderGeometry args={[0.044, 0.044, 0.028, 6]} />
              <meshStandardMaterial color="#14161b" roughness={0.42} metalness={0.45} />
            </mesh>
          </group>
        ))}

        {lamps && (
          <pointLight
            position={[conBounds.max[0] - 0.26, conTopY + 0.26, conCenterZ - 0.14]}
            color="#ffaa38"
            intensity={1.45}
            distance={2.3}
            decay={2}
          />
        )}
      </group>

      {/* ==================== PS5 DUALSENSE & CURVED-FIN PS5 ==================== */}
      <group name="ps5-and-dualsense" {...ps5Hit.handlers}>
        {/* White & black PS5 DualSense controller on console */}
        <group
          position={[conBounds.max[0] - 0.56, conTopY + 0.016, conCenterZ - 0.09]}
          rotation={[0, Math.PI + 0.22, 0]}
        >
          <RoundedBox args={[0.108, 0.024, 0.068]} radius={0.008} smoothness={1}>
            <meshStandardMaterial
              color="#f3f4f6"
              roughness={0.38}
              emissive={ps5Hit.isHovered || ps5Hit.isSelected ? '#2563eb' : '#000000'}
              emissiveIntensity={ps5Hit.isSelected ? 0.25 : ps5Hit.isHovered ? 0.15 : 0}
            />
          </RoundedBox>
          {[-0.044, 0.044].map((gx, idx) => (
            <mesh
              key={idx}
              position={[gx, -0.005, 0.025]}
              rotation={[0.35, 0, idx === 0 ? 0.22 : -0.22]}
            >
              <capsuleGeometry args={[0.015, 0.034, 4, 8]} />
              <meshStandardMaterial color="#f3f4f6" roughness={0.4} />
            </mesh>
          ))}
          <mesh position={[0, -0.002, 0.015]}>
            <boxGeometry args={[0.058, 0.022, 0.042]} />
            <meshStandardMaterial color="#14161b" roughness={0.32} />
          </mesh>
          {[-0.018, 0.018].map((sx, idx) => (
            <mesh key={idx} position={[sx, 0.014, 0.014]}>
              <cylinderGeometry args={[0.008, 0.009, 0.01, 10]} />
              <meshStandardMaterial color="#181b21" roughness={0.5} />
            </mesh>
          ))}
          <mesh position={[0, 0.013, -0.014]}>
            <boxGeometry args={[0.042, 0.004, 0.026]} />
            <meshStandardMaterial color="#e5e7eb" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.013, -0.028]}>
            <boxGeometry args={[0.044, 0.003, 0.004]} />
            <meshStandardMaterial
              color="#60a5fa"
              emissive="#3b82f6"
              emissiveIntensity={tvPower ? 1.6 : 0.2}
            />
          </mesh>
        </group>

        {/* Vertical PlayStation 5 (PS5) on right side (-X side) facing -Z into room */}
        <group
          position={[conBounds.min[0] + 0.2, conTopY, conCenterZ - 0.02]}
          rotation={[0, -Math.PI / 2 - 0.22, 0]}
        >
          <mesh position={[0, 0.008, 0]} receiveShadow={receiveShadow}>
            <cylinderGeometry args={[0.072, 0.078, 0.016, 18]} />
            <meshStandardMaterial color="#111318" roughness={0.45} metalness={0.2} />
          </mesh>

          <RoundedBox
            args={[0.22, 0.365, 0.064]}
            radius={0.012}
            smoothness={1}
            position={[0, 0.198, 0]}
            castShadow={castShadow}
            receiveShadow={receiveShadow}
          >
            <meshStandardMaterial color="#0b0d12" roughness={0.14} metalness={0.25} />
          </RoundedBox>

          {[-0.042, 0.042].map((plateZ, idx) => (
            <mesh
              key={idx}
              geometry={ps5PlateGeom}
              position={[0, 0.208, plateZ]}
              rotation={[idx === 0 ? -0.045 : 0.045, 0, 0]}
              castShadow={castShadow}
              receiveShadow={receiveShadow}
            >
              <meshStandardMaterial
                color="#f4f5f8"
                roughness={0.32}
                metalness={0.04}
                emissive={ps5Hit.isHovered || ps5Hit.isSelected ? '#2563eb' : '#000000'}
                emissiveIntensity={ps5Hit.isSelected ? 0.18 : ps5Hit.isHovered ? 0.1 : 0}
              />
            </mesh>
          ))}

          {[-0.031, 0.031].map((ledZ, idx) => (
            <mesh key={idx} position={[-0.112, 0.215, ledZ]}>
              <boxGeometry args={[0.005, 0.31, 0.005]} />
              <meshStandardMaterial color="#93c5fd" emissive="#3b82f6" emissiveIntensity={1.65} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

export default MediaConsoleAndTV;

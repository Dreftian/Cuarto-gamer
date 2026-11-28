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
 * Forward Right-Wall entertainment zone: 85" OLED wall-mounted TV (`ROOM_ZONES.tvScreen`),
 * white 3-drawer media console on 4 block feet (`ROOM_ZONES.tvConsole`), twin amber lamps with
 * black hexagonal faceted caps, DualSense controller, and curved-fin PlayStation 5 console.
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

  const tvX = tvBounds.center[0]; // 2.275 (flush against X=2.35 right wall)
  const tvCenterY = tvBounds.center[1]; // 1.48
  const tvCenterZ = tvBounds.center[2]; // 0.94
  const tvWidth = tvBounds.size[2] - 0.02; // 1.58
  const tvHeight = tvBounds.size[1] - 0.02; // 1.10

  const conCenterX = conBounds.center[0]; // 2.105
  const conCenterZ = conBounds.center[2]; // 0.94
  const conDepth = conBounds.size[0] - 0.02; // 0.43
  const conLength = conBounds.size[2] - 0.02; // 1.78
  const conTopY = 0.48;

  const drawerWidth = conLength * 0.54; // ~0.96
  const sideDoorWidth = (conLength - drawerWidth - 0.04) / 2; // ~0.39
  const sideDoorOffset = drawerWidth / 2 + 0.02 + sideDoorWidth / 2;

  const tvHighlight = tvHit.isHovered || tvHit.isSelected ? 0.12 : 0;

  return (
    <group name="media-console-and-tv">
      {/* ==================== 85" OLED WALL-MOUNTED TV ==================== */}
      <group name="wall-tv" position={[tvX, tvCenterY, tvCenterZ]} {...tvHit.handlers}>
        {/* Subtle purple ambient backlight halo behind the TV */}
        <mesh position={[0.056, 0, 0]}>
          <boxGeometry args={[0.008, tvHeight - 0.08, tvWidth - 0.08]} />
          <meshStandardMaterial
            color={tvPower ? '#7c3aed' : '#18181b'}
            emissive={tvPower ? '#8b5cf6' : '#000000'}
            emissiveIntensity={tvPower ? 1.35 : 0}
            roughness={0.5}
          />
        </mesh>
        {tvPower && (
          <pointLight
            position={[-0.25, 0, 0]}
            color="#a78bfa"
            intensity={1.1}
            distance={2.5}
            decay={2}
          />
        )}

        {/* Slim rear VESA mount bracket */}
        <mesh position={[0.036, 0, 0]}>
          <boxGeometry args={[0.044, 0.34, 0.44]} />
          <meshStandardMaterial color="#111216" roughness={0.55} metalness={0.45} />
        </mesh>

        {/* Ultra-thin matte-black OLED bezel & chassis */}
        <RoundedBox
          args={[0.024, tvHeight, tvWidth]}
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

        {/* OLED Display surface with subtle glass clearcoat reflection */}
        <mesh position={[-0.013, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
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

      {/* ==================== WHITE MEDIA CONSOLE (4 short block feet) ==================== */}
      <group name="media-console">
        {/* 4 short white block feet */}
        {[
          [conCenterX - conDepth / 2 + 0.045, 0.022, conCenterZ - conLength / 2 + 0.055],
          [conCenterX - conDepth / 2 + 0.045, 0.022, conCenterZ + conLength / 2 - 0.055],
          [conCenterX + conDepth / 2 - 0.045, 0.022, conCenterZ - conLength / 2 + 0.055],
          [conCenterX + conDepth / 2 - 0.045, 0.022, conCenterZ + conLength / 2 - 0.055],
        ].map(([fx, fy, fz], idx) => (
          <mesh key={idx} position={[fx, fy, fz]} receiveShadow={receiveShadow}>
            <boxGeometry args={[0.06, 0.044, 0.085]} />
            <meshStandardMaterial color="#e6e8ee" roughness={0.45} />
          </mesh>
        ))}

        {/* Sleek white main console cabinet */}
        <RoundedBox
          args={[conDepth, conTopY - 0.044, conLength]}
          radius={0.007}
          smoothness={1}
          position={[conCenterX, 0.044 + (conTopY - 0.044) / 2, conCenterZ]}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        >
          <meshStandardMaterial color="#f2f3f6" roughness={0.38} metalness={0.03} />
        </RoundedBox>

        {/* Subtle top-trim shadow groove across front face */}
        <mesh position={[conBounds.min[0] + 0.004, conTopY - 0.028, conCenterZ]}>
          <boxGeometry args={[0.008, 0.005, conLength - 0.01]} />
          <meshStandardMaterial color="#9ca3af" roughness={0.5} />
        </mesh>

        {/* 3 wide horizontal center drawers + slim metallic handle bars */}
        {[0.125, 0.255, 0.385].map((drawerY, idx) => (
          <group key={idx} position={[conBounds.min[0] + 0.007, drawerY, conCenterZ]}>
            <RoundedBox
              args={[0.016, 0.118, drawerWidth]}
              radius={0.004}
              smoothness={1}
              receiveShadow={receiveShadow}
            >
              <meshStandardMaterial color="#f6f7fa" roughness={0.38} />
            </RoundedBox>
            <mesh position={[-0.009, 0.022, 0]}>
              <boxGeometry args={[0.006, 0.007, 0.42]} />
              <meshStandardMaterial color="#64748b" roughness={0.4} metalness={0.6} />
            </mesh>
            <mesh position={[-0.004, 0.062, 0]}>
              <boxGeometry args={[0.01, 0.006, drawerWidth]} />
              <meshStandardMaterial color="#252932" roughness={0.85} />
            </mesh>
          </group>
        ))}

        {/* Flanking clean white side doors/panels */}
        {[conCenterZ - sideDoorOffset, conCenterZ + sideDoorOffset].map((sideZ, idx) => (
          <RoundedBox
            key={idx}
            args={[0.016, 0.38, sideDoorWidth]}
            radius={0.004}
            smoothness={1}
            position={[conBounds.min[0] + 0.007, 0.25, sideZ]}
            receiveShadow={receiveShadow}
          >
            <meshStandardMaterial color="#f5f6f9" roughness={0.38} />
          </RoundedBox>
        ))}
      </group>

      {/* ==================== TWIN AMBER PILLAR LAMPS (black faceted caps) ==================== */}
      <group name="console-amber-lamps" {...lampsHit.handlers}>
        {[conBounds.min[2] + 0.22, conBounds.min[2] + 0.37].map((lampZ, idx) => (
          <group key={idx} position={[conCenterX - 0.03, conTopY, lampZ]}>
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
            position={[conCenterX - 0.13, conTopY + 0.26, conBounds.min[2] + 0.3]}
            color="#ffaa38"
            intensity={1.45}
            distance={2.3}
            decay={2}
          />
        )}
      </group>

      {/* ==================== PS5 DUALSENSE & CURVED-FIN PS5 ==================== */}
      <group name="ps5-and-dualsense" {...ps5Hit.handlers}>
        {/* White & black PS5 DualSense controller */}
        <group
          position={[conCenterX - 0.09, conTopY + 0.016, conBounds.min[2] + 0.68]}
          rotation={[0, -1.28, 0]}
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

        {/* Vertical PlayStation 5 (PS5) with sculpted curved outer fins */}
        <group
          position={[conCenterX - 0.01, conTopY, conBounds.max[2] - 0.24]}
          rotation={[0, -0.24, 0]}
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

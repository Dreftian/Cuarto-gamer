import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  CEILING_SPOTLIGHT_POSITIONS,
  CONTINUOUS_RGB_STRIPS,
  ROOM_DIMENSIONS,
  ROOM_ZONES,
} from '../../types/room';
import { LIGHTING_PRESET_PROFILES, useRoomStore } from '../../state/roomStore';
import { getRoomTextures } from '../../textures/proceduralTextures';
import { applyDynamicStripColor } from './stripColor';

export interface CeilingAndLightsProps {
  /** Multiplicador opcional para balance de luces del techo. */
  lightScale?: number;
}

const tempColor = new THREE.Color();

/**
 * Techo e iluminación arquitectónica V4:
 * - Losas de techo gris carbón sobre X:[-2.35, 2.35] Z:[-2.65, 2.65]
 * - Panel Techo Galaxia (ROOM_ZONES.starfieldPanel X:[-1.85,0.15] Z:[-2.20,-0.25]) sobre clóset y silla gamer
 * - 3 canales LED RGB paralelos continuos (cian x=0.78, violeta x=1.25, magenta x=1.72)
 *   cruzando desde la pared del fondo (Z=-2.65) hasta Z=+0.35 sobre la cama
 * - 4 focos empotrados redondos (CEILING_SPOTLIGHT_POSITIONS)
 */
export function CeilingAndLights({ lightScale = 1 }: CeilingAndLightsProps) {
  const textures = useMemo(() => getRoomTextures(), []);

  const lightingPreset = useRoomStore((s) => s.lightingPreset);
  const starfield = useRoomStore((s) => s.starfield);
  const ceilingStrips = useRoomStore((s) => s.ceilingStrips);
  const spotlights = useRoomStore((s) => s.spotlights);
  const rgbHueShift = useRoomStore((s) => s.rgbHueShift);
  const selectedItem = useRoomStore((s) => s.selectedItem);
  const hoveredItem = useRoomStore((s) => s.hoveredItem);
  const selectItem = useRoomStore((s) => s.selectItem);
  const hoverItem = useRoomStore((s) => s.hoverItem);

  const profile = LIGHTING_PRESET_PROFILES[lightingPreset];
  const isParty = lightingPreset === 'rgb-party';

  const starZone = ROOM_ZONES.starfieldPanel;
  const { width, xMin, xMax, zMin, zMax, yMax, wallThickness } = ROOM_DIMENSIONS;
  const roomCenterX = (xMin + xMax) / 2;
  const slabThickness = 0.12;
  const recessHeight = 0.055;
  const recessTopY = yMax + recessHeight;

  const leftOuterX = xMin - wallThickness;
  const rightOuterX = xMax + wallThickness;
  const backOuterZ = zMin - wallThickness;
  const frontOuterZ = zMax + wallThickness;

  // 3 tiras continuas en el techo corriendo a lo largo de Z desde -2.65 hasta +0.35
  const ceilingStripMinZ = zMin;
  const ceilingStripMaxZ = 0.35;
  const ceilingStripLenZ = ceilingStripMaxZ - ceilingStripMinZ;
  const ceilingStripCenterZ = (ceilingStripMinZ + ceilingStripMaxZ) / 2;

  const starGeo = useMemo(() => {
    const count = 180;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    let seed = 4049;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0xffffffff;
    };

    const cyan = new THREE.Color('#7df9ff');
    const white = new THREE.Color('#ffffff');
    const violet = new THREE.Color('#d8b4fe');

    for (let i = 0; i < count; i++) {
      positions[i * 3] = starZone.min[0] + 0.08 + nextRand() * (starZone.size[0] - 0.16);
      positions[i * 3 + 1] = recessTopY - 0.008;
      positions[i * 3 + 2] = starZone.min[2] + 0.08 + nextRand() * (starZone.size[2] - 0.16);

      const pick = nextRand();
      const c = pick > 0.65 ? cyan : pick > 0.3 ? white : violet;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [recessTopY, starZone]);

  const starPointsRef = useRef<THREE.Points>(null);
  const starPointsSecondaryRef = useRef<THREE.Points>(null);
  const perimeterMatRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const stripMatRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const stripFillLightRef = useRef<THREE.PointLight>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    if (starPointsRef.current) {
      const mat = starPointsRef.current.material as THREE.PointsMaterial;
      mat.opacity = starfield ? 0.58 + Math.sin(t * 2.1) * 0.34 : 0;
    }
    if (starPointsSecondaryRef.current) {
      const mat = starPointsSecondaryRef.current.material as THREE.PointsMaterial;
      mat.opacity = starfield ? 0.52 + Math.cos(t * 1.65 + 1.1) * 0.36 : 0;
    }

    const perimeterColor = applyDynamicStripColor(tempColor, '#00f0ff', rgbHueShift, t, isParty, 2);
    perimeterMatRefs.current.forEach((mat) => {
      if (!mat) return;
      mat.color.copy(perimeterColor);
      mat.emissive.copy(perimeterColor);
      mat.emissiveIntensity = starfield ? 2.2 : 0.03;
    });

    CONTINUOUS_RGB_STRIPS.forEach((strip, idx) => {
      const mat = stripMatRefs.current[idx];
      const colorIdx = strip.id === 'cyan' ? 2 : strip.id === 'violet' ? 1 : 0;
      const baseHex = profile.stripColors[colorIdx];
      const c = applyDynamicStripColor(tempColor, baseHex, rgbHueShift, t, isParty, colorIdx);

      if (mat) {
        mat.color.copy(c);
        mat.emissive.copy(c);
        mat.emissiveIntensity = ceilingStrips ? profile.stripIntensity : 0.04;
      }

      if (idx === 1 && stripFillLightRef.current) {
        stripFillLightRef.current.color.copy(c);
        stripFillLightRef.current.intensity = ceilingStrips
          ? profile.stripIntensity * 0.45 * lightScale
          : 0;
      }
    });
  });

  const isStarHighlighted = selectedItem === 'starfield' || hoveredItem === 'starfield';

  return (
    <group name="ceiling-and-lights">
      {/* Losas de techo gris carbón alrededor del cajón galaxia */}
      <mesh
        position={[roomCenterX, yMax + slabThickness / 2, (backOuterZ + starZone.min[2]) / 2]}
        receiveShadow
      >
        <boxGeometry args={[width + wallThickness * 2, slabThickness, starZone.min[2] - backOuterZ]} />
        <meshStandardMaterial color="#14161c" roughness={0.88} metalness={0.04} />
      </mesh>
      <mesh
        position={[roomCenterX, yMax + slabThickness / 2, (starZone.max[2] + frontOuterZ) / 2]}
        receiveShadow
      >
        <boxGeometry args={[width + wallThickness * 2, slabThickness, frontOuterZ - starZone.max[2]]} />
        <meshStandardMaterial color="#14161c" roughness={0.88} metalness={0.04} />
      </mesh>
      <mesh
        position={[(leftOuterX + starZone.min[0]) / 2, yMax + slabThickness / 2, starZone.center[2]]}
        receiveShadow
      >
        <boxGeometry args={[starZone.min[0] - leftOuterX, slabThickness, starZone.size[2]]} />
        <meshStandardMaterial color="#14161c" roughness={0.88} metalness={0.04} />
      </mesh>
      <mesh
        position={[(starZone.max[0] + rightOuterX) / 2, yMax + slabThickness / 2, starZone.center[2]]}
        receiveShadow
      >
        <boxGeometry args={[rightOuterX - starZone.max[0], slabThickness, starZone.size[2]]} />
        <meshStandardMaterial color="#14161c" roughness={0.88} metalness={0.04} />
      </mesh>

      {/* PANEL TECHO GALAXIA EMPOTRADO (sobre clóset y silla gamer) */}
      <group
        name="starfield-ceiling"
        onClick={(e) => {
          e.stopPropagation();
          selectItem('starfield');
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          hoverItem('starfield');
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          hoverItem(null);
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh
          rotation={[Math.PI / 2, 0, 0]}
          position={[starZone.center[0], recessTopY, starZone.center[2]]}
        >
          <planeGeometry args={[starZone.size[0], starZone.size[2]]} />
          <meshStandardMaterial
            map={textures.starfield}
            emissiveMap={textures.starfield}
            emissive="#ffffff"
            emissiveIntensity={starfield ? (isStarHighlighted ? 1.45 : 1.15) : 0.06}
            roughness={0.85}
          />
        </mesh>

        {/* Paredes verticales del cajón empotrado */}
        <mesh position={[starZone.center[0], yMax + recessHeight / 2, starZone.min[2]]}>
          <boxGeometry args={[starZone.size[0], recessHeight, 0.018]} />
          <meshStandardMaterial color="#0c0e14" roughness={0.85} />
        </mesh>
        <mesh position={[starZone.center[0], yMax + recessHeight / 2, starZone.max[2]]}>
          <boxGeometry args={[starZone.size[0], recessHeight, 0.018]} />
          <meshStandardMaterial color="#0c0e14" roughness={0.85} />
        </mesh>
        <mesh position={[starZone.min[0], yMax + recessHeight / 2, starZone.center[2]]}>
          <boxGeometry args={[0.018, recessHeight, starZone.size[2]]} />
          <meshStandardMaterial color="#0c0e14" roughness={0.85} />
        </mesh>
        <mesh position={[starZone.max[0], yMax + recessHeight / 2, starZone.center[2]]}>
          <boxGeometry args={[0.018, recessHeight, starZone.size[2]]} />
          <meshStandardMaterial color="#0c0e14" roughness={0.85} />
        </mesh>

        {/* Moldura exterior oscura */}
        {[
          {
            pos: [starZone.center[0], yMax - 0.004, starZone.min[2] - 0.012] as const,
            args: [starZone.size[0] + 0.048, 0.012, 0.024] as const,
          },
          {
            pos: [starZone.center[0], yMax - 0.004, starZone.max[2] + 0.012] as const,
            args: [starZone.size[0] + 0.048, 0.012, 0.024] as const,
          },
          {
            pos: [starZone.min[0] - 0.012, yMax - 0.004, starZone.center[2]] as const,
            args: [0.024, 0.012, starZone.size[2]] as const,
          },
          {
            pos: [starZone.max[0] + 0.012, yMax - 0.004, starZone.center[2]] as const,
            args: [0.024, 0.012, starZone.size[2]] as const,
          },
        ].map((trim, idx) => (
          <mesh key={`trim-${idx}`} position={trim.pos}>
            <boxGeometry args={trim.args} />
            <meshStandardMaterial color="#181b24" roughness={0.55} metalness={0.35} />
          </mesh>
        ))}

        {/* Marco LED cian luminoso */}
        {[
          {
            pos: [starZone.center[0], yMax - 0.004, starZone.min[2] + 0.014] as const,
            args: [starZone.size[0], 0.014, 0.024] as const,
          },
          {
            pos: [starZone.center[0], yMax - 0.004, starZone.max[2] - 0.014] as const,
            args: [starZone.size[0], 0.014, 0.024] as const,
          },
          {
            pos: [starZone.min[0] + 0.014, yMax - 0.004, starZone.center[2]] as const,
            args: [0.024, 0.014, starZone.size[2]] as const,
          },
          {
            pos: [starZone.max[0] - 0.014, yMax - 0.004, starZone.center[2]] as const,
            args: [0.024, 0.014, starZone.size[2]] as const,
          },
        ].map((bar, idx) => (
          <mesh key={idx} position={bar.pos}>
            <boxGeometry args={bar.args} />
            <meshStandardMaterial
              ref={(el) => {
                perimeterMatRefs.current[idx] = el;
              }}
              color="#00f0ff"
              emissive="#00f0ff"
              emissiveIntensity={starfield ? 2.2 : 0.04}
              toneMapped={!starfield}
            />
          </mesh>
        ))}

        <points ref={starPointsRef} geometry={starGeo}>
          <pointsMaterial
            size={0.024}
            vertexColors
            transparent
            opacity={starfield ? 0.85 : 0}
            sizeAttenuation
            depthWrite={false}
          />
        </points>
        <points ref={starPointsSecondaryRef} geometry={starGeo} position={[0.05, -0.002, -0.04]}>
          <pointsMaterial
            size={0.017}
            vertexColors
            transparent
            opacity={starfield ? 0.72 : 0}
            sizeAttenuation
            depthWrite={false}
          />
        </points>

        <pointLight
          position={[starZone.center[0], yMax - 0.16, starZone.center[2]]}
          color="#22d3ee"
          intensity={starfield ? 0.44 * lightScale : 0}
          distance={3.8}
          decay={2}
        />
      </group>

      {/* 3 CANALES LED RGB PARALELOS EN EL TECHO (cian x=0.78, violeta x=1.25, magenta x=1.72, Z:[-2.65,0.35]) */}
      {CONTINUOUS_RGB_STRIPS.map((strip, idx) => {
        const colorIdx = strip.id === 'cyan' ? 2 : strip.id === 'violet' ? 1 : 0;
        return (
          <group
            key={strip.id}
            position={[strip.x, yMax - 0.004, ceilingStripCenterZ]}
            name={`ceiling-strip-${strip.id}`}
          >
            <mesh position={[0, 0.003, 0]}>
              <boxGeometry args={[strip.width + 0.016, 0.01, ceilingStripLenZ - 0.004]} />
              <meshStandardMaterial color="#0b0c10" roughness={0.68} metalness={0.5} />
            </mesh>
            <mesh>
              <boxGeometry args={[strip.width, 0.008, ceilingStripLenZ - 0.008]} />
              <meshStandardMaterial
                ref={(el) => {
                  stripMatRefs.current[idx] = el;
                }}
                color={profile.stripColors[colorIdx]}
                emissive={profile.stripColors[colorIdx]}
                emissiveIntensity={ceilingStrips ? profile.stripIntensity : 0.04}
                toneMapped={!ceilingStrips}
              />
            </mesh>
          </group>
        );
      })}

      {/* Luz de relleno única compartida para las 3 tiras sobre la cama */}
      <pointLight
        ref={stripFillLightRef}
        position={[1.25, yMax - 0.25, ceilingStripCenterZ]}
        color={profile.stripColors[1]}
        intensity={ceilingStrips ? profile.stripIntensity * 0.45 * lightScale : 0}
        distance={4.0}
        decay={2}
      />

      {/* 4 FOCOS EMPOTRADOS REDONDOS CON BISEL METÁLICO ESCALONADO */}
      {CEILING_SPOTLIGHT_POSITIONS.map((pos, idx) => (
        <group key={idx} position={[pos[0], pos[1], pos[2]]} name={`ceiling-spotlight-${idx}`}>
          <mesh>
            <cylinderGeometry args={[0.062, 0.066, 0.01, 18]} />
            <meshStandardMaterial color="#1d2028" roughness={0.42} metalness={0.68} />
          </mesh>
          <mesh position={[0, 0.002, 0]}>
            <cylinderGeometry args={[0.044, 0.048, 0.014, 16]} />
            <meshStandardMaterial color="#0c0e12" roughness={0.8} metalness={0.3} />
          </mesh>
          <mesh position={[0, -0.004, 0]}>
            <cylinderGeometry args={[0.036, 0.036, 0.006, 16]} />
            <meshStandardMaterial
              color={spotlights ? '#fff8ef' : '#262932'}
              emissive={profile.spotlightColor}
              emissiveIntensity={spotlights ? 2.4 : 0.02}
              toneMapped={!spotlights}
            />
          </mesh>
          <pointLight
            position={[0, -0.14, 0]}
            color={profile.spotlightColor}
            intensity={spotlights ? profile.spotlightIntensity * lightScale : 0}
            distance={5.6}
            decay={1.8}
          />
        </group>
      ))}
    </group>
  );
}

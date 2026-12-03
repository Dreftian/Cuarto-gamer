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
 * Techo e iluminación arquitectónica V6:
 * - Losas de techo gris carbón sobre X:[-2.65, 2.65] Z:[-2.65, 2.65]
 * - Panel Techo Galaxia (ROOM_ZONES.starfieldPanel) sobre clóset y silla gamer
 * - 3 canales LED RGB paralelos continuos (cian x=0.95, violeta x=1.45, magenta x=1.95) sobre la cama de 2 plazas
 * - 4 focos empotrados redondos (CEILING_SPOTLIGHT_POSITIONS)
 * - Ventilador de techo interactivo con lámpara LED central en ROOM_ZONES.ceilingFan ([0.05, 2.84, 1.15])
 */
export function CeilingAndLights({ lightScale = 1 }: CeilingAndLightsProps) {
  const textures = useMemo(() => getRoomTextures(), []);

  const lightingPreset = useRoomStore((s) => s.lightingPreset);
  const starfield = useRoomStore((s) => s.starfield);
  const ceilingStrips = useRoomStore((s) => s.ceilingStrips);
  const spotlights = useRoomStore((s) => s.spotlights);
  const ceilingFanOn = useRoomStore((s) => s.ceilingFanOn);
  const ceilingLampOn = useRoomStore((s) => s.ceilingLampOn);
  const rgbHueShift = useRoomStore((s) => s.rgbHueShift);
  const selectedItem = useRoomStore((s) => s.selectedItem);
  const hoveredItem = useRoomStore((s) => s.hoveredItem);
  const selectItem = useRoomStore((s) => s.selectItem);
  const hoverItem = useRoomStore((s) => s.hoverItem);

  const profile = LIGHTING_PRESET_PROFILES[lightingPreset];
  const isParty = lightingPreset === 'rgb-party';

  const starZone = ROOM_ZONES.starfieldPanel;
  const fanZone = ROOM_ZONES.ceilingFan;
  const { width, xMin, xMax, zMin, zMax, yMax, wallThickness } = ROOM_DIMENSIONS;
  const roomCenterX = (xMin + xMax) / 2;
  const slabThickness = 0.12;
  const recessHeight = 0.055;
  const recessTopY = yMax + recessHeight;

  const leftOuterX = xMin - wallThickness;
  const rightOuterX = xMax + wallThickness;
  const backOuterZ = zMin - wallThickness;
  const frontOuterZ = zMax + wallThickness;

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
  const fanRotorRef = useRef<THREE.Group>(null);
  const fanSpeedRef = useRef(ceilingFanOn ? 5.2 : 0);

  useFrame(({ clock }, delta) => {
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

    // Giro suave del ventilador de techo con aceleración/frenado amortiguado
    const targetSpeed = ceilingFanOn ? 5.2 : 0;
    fanSpeedRef.current = THREE.MathUtils.damp(fanSpeedRef.current, targetSpeed, 2.8, delta);
    if (fanRotorRef.current && fanSpeedRef.current > 0.002) {
      fanRotorRef.current.rotation.y += fanSpeedRef.current * delta;
    }
  });

  const isStarHighlighted = selectedItem === 'starfield' || hoveredItem === 'starfield';
  const isFanHighlighted = selectedItem === 'ceiling-fan' || hoveredItem === 'ceiling-fan';

  return (
    <group name="ceiling-and-lights">
      {/* Losas de techo gris carbón alrededor del cajón galaxia */}
      <mesh
        position={[roomCenterX, yMax + slabThickness / 2, (backOuterZ + starZone.min[2]) / 2]}
        receiveShadow
      >
        <boxGeometry args={[width + wallThickness * 2, slabThickness, starZone.min[2] - backOuterZ]} />
        <meshStandardMaterial color="#181a22" roughness={0.88} metalness={0.04} />
      </mesh>
      <mesh
        position={[roomCenterX, yMax + slabThickness / 2, (starZone.max[2] + frontOuterZ) / 2]}
        receiveShadow
      >
        <boxGeometry args={[width + wallThickness * 2, slabThickness, frontOuterZ - starZone.max[2]]} />
        <meshStandardMaterial color="#181a22" roughness={0.88} metalness={0.04} />
      </mesh>
      <mesh
        position={[(leftOuterX + starZone.min[0]) / 2, yMax + slabThickness / 2, starZone.center[2]]}
        receiveShadow
      >
        <boxGeometry args={[starZone.min[0] - leftOuterX, slabThickness, starZone.size[2]]} />
        <meshStandardMaterial color="#181a22" roughness={0.88} metalness={0.04} />
      </mesh>
      <mesh
        position={[(starZone.max[0] + rightOuterX) / 2, yMax + slabThickness / 2, starZone.center[2]]}
        receiveShadow
      >
        <boxGeometry args={[rightOuterX - starZone.max[0], slabThickness, starZone.size[2]]} />
        <meshStandardMaterial color="#181a22" roughness={0.88} metalness={0.04} />
      </mesh>

      {/* PANEL TECHO GALAXIA EMPOTRADO */}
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

      {/* 3 CANALES LED RGB PARALELOS EN EL TECHO (cian x=0.95, violeta x=1.45, magenta x=1.95) */}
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

      <pointLight
        ref={stripFillLightRef}
        position={[1.45, yMax - 0.25, ceilingStripCenterZ]}
        color={profile.stripColors[1]}
        intensity={ceilingStrips ? profile.stripIntensity * 0.45 * lightScale : 0}
        distance={4.2}
        decay={2}
      />

      {/* 4 FOCOS EMPOTRADOS REDONDOS */}
      {CEILING_SPOTLIGHT_POSITIONS.map((pos, idx) => (
        <group key={idx} position={[pos[0], pos[1], pos[2]]} name={`ceiling-spotlight-${idx}`}>
          <mesh>
            <cylinderGeometry args={[0.062, 0.066, 0.01, 18]} />
            <meshStandardMaterial color="#9aa3b2" roughness={0.35} metalness={0.72} />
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
            distance={5.8}
            decay={1.8}
          />
        </group>
      ))}

      {/* VENTILADOR DE TECHO CON LÁMPARA LED CENTRAL (ROOM_ZONES.ceilingFan [0.05, 2.84, 1.15]) */}
      <group
        position={[fanZone.center[0], yMax, fanZone.center[2]]}
        name="ceiling-fan-lamp"
        onClick={(e) => {
          e.stopPropagation();
          selectItem('ceiling-fan');
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          hoverItem('ceiling-fan');
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          hoverItem(null);
          document.body.style.cursor = 'auto';
        }}
      >
        {/* Florón superior de techo en gris plata cepillado */}
        <mesh position={[0, -0.014, 0]}>
          <cylinderGeometry args={[0.085, 0.095, 0.028, 20]} />
          <meshStandardMaterial
            color={isFanHighlighted ? '#38bdf8' : '#b8c0ce'}
            metalness={0.82}
            roughness={0.28}
          />
        </mesh>

        {/* Tija vertical negra mate */}
        <mesh position={[0, -0.095, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.14, 14]} />
          <meshStandardMaterial color="#181a20" metalness={0.7} roughness={0.35} />
        </mesh>

        {/* Carcasa fija del motor */}
        <mesh position={[0, -0.175, 0]}>
          <cylinderGeometry args={[0.14, 0.145, 0.075, 22]} />
          <meshStandardMaterial
            color={isFanHighlighted ? '#60a5fa' : '#252832'}
            metalness={0.68}
            roughness={0.34}
          />
        </mesh>
        {/* Aro decorativo gris plata alrededor del motor */}
        <mesh position={[0, -0.175, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.144, 0.008, 10, 28]} />
          <meshStandardMaterial color="#c4ccd8" metalness={0.86} roughness={0.22} />
        </mesh>

        {/* Rotor animado de 5 aspas blanco/gris plata con ribete negro */}
        <group ref={fanRotorRef} position={[0, -0.175, 0]}>
          {[0, 1, 2, 3, 4].map((bladeIdx) => {
            const angle = (bladeIdx * Math.PI * 2) / 5;
            return (
              <group key={bladeIdx} rotation={[0, angle, 0]}>
                {/* Brazo metálico gris plata */}
                <mesh position={[0.17, 0, 0]}>
                  <boxGeometry args={[0.1, 0.01, 0.028]} />
                  <meshStandardMaterial color="#b4bcc8" metalness={0.8} roughness={0.28} />
                </mesh>
                {/* Aspa blanca/gris plata inclinada para flujo de aire */}
                <mesh position={[0.37, 0, 0]} rotation={[0.16, 0, 0]}>
                  <boxGeometry args={[0.36, 0.009, 0.115]} />
                  <meshStandardMaterial color="#e8ecf2" roughness={0.38} metalness={0.12} />
                </mesh>
                {/* Ribete negro mate en el borde exterior */}
                <mesh position={[0.37, 0, 0.056]} rotation={[0.16, 0, 0]}>
                  <boxGeometry args={[0.355, 0.011, 0.01]} />
                  <meshStandardMaterial color="#16181f" roughness={0.5} />
                </mesh>
              </group>
            );
          })}
        </group>

        {/* Lámpara LED integrada inferior (aro metálico + domo esmerilado luminoso) */}
        <mesh position={[0, -0.225, 0]}>
          <cylinderGeometry args={[0.132, 0.125, 0.026, 22]} />
          <meshStandardMaterial color="#1a1d24" metalness={0.72} roughness={0.32} />
        </mesh>
        <mesh position={[0, -0.242, 0]}>
          <cylinderGeometry args={[0.105, 0.095, 0.022, 22]} />
          <meshStandardMaterial
            color={ceilingLampOn ? '#fffaf0' : '#4a4f5a'}
            emissive="#fff2db"
            emissiveIntensity={ceilingLampOn ? 1.9 : 0.02}
            roughness={0.3}
            toneMapped={!ceilingLampOn}
          />
        </mesh>

        <pointLight
          position={[0, -0.34, 0]}
          color="#fff4e0"
          intensity={ceilingLampOn ? 1.65 * lightScale : 0}
          distance={6.2}
          decay={1.8}
        />
      </group>
    </group>
  );
}

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { CONTINUOUS_RGB_STRIPS, ROOM_DIMENSIONS, ROOM_ZONES } from '../../types/room';
import { LIGHTING_PRESET_PROFILES, useRoomStore } from '../../state/roomStore';
import { applyDynamicStripColor } from './stripColor';

export interface WallPanelsAndNanoleafProps {
  /** Escala opcional de intensidad para la luz de pared. */
  glowScale?: number;
}

interface TriangleSpec {
  row: number;
  col: number;
  isAmber: boolean;
}

const NANOLEAF_M_TRIANGLES: readonly TriangleSpec[] = [
  { row: 0, col: 0, isAmber: false },
  { row: 0, col: 1, isAmber: true },
  { row: 0, col: 9, isAmber: false },
  { row: 0, col: 10, isAmber: true },
  { row: 1, col: 1, isAmber: false },
  { row: 1, col: 2, isAmber: true },
  { row: 1, col: 5, isAmber: false },
  { row: 1, col: 8, isAmber: false },
  { row: 1, col: 9, isAmber: true },
  { row: 2, col: 2, isAmber: false },
  { row: 2, col: 3, isAmber: false },
  { row: 2, col: 4, isAmber: false },
  { row: 2, col: 5, isAmber: true },
  { row: 2, col: 6, isAmber: false },
  { row: 2, col: 7, isAmber: true },
  { row: 2, col: 8, isAmber: true },
  { row: 3, col: 3, isAmber: true },
  { row: 3, col: 7, isAmber: false },
];

function createNanoleafTriangleGeometry(sideLength: number, pointingUp: boolean): THREE.ExtrudeGeometry {
  const h = (sideLength * Math.sqrt(3)) / 2;
  const shape = new THREE.Shape();

  if (pointingUp) {
    shape.moveTo(-sideLength / 2, -h / 3);
    shape.lineTo(sideLength / 2, -h / 3);
    shape.lineTo(0, (2 * h) / 3);
  } else {
    shape.moveTo(-sideLength / 2, h / 3);
    shape.lineTo(sideLength / 2, h / 3);
    shape.lineTo(0, -(2 * h) / 3);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.015,
    bevelEnabled: true,
    bevelSegments: 1,
    steps: 1,
    bevelSize: 0.004,
    bevelThickness: 0.004,
  });
  geo.rotateY(Math.PI / 2);
  return geo;
}

function createFacetedReliefGeometry(widthZ: number, heightY: number, cols: number, rows: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const cellW = widthZ / cols;
  const cellH = heightY / rows;

  const pushTri = (a: [number, number, number], b: [number, number, number], c: [number, number, number]) => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const z0 = -widthZ / 2 + c * cellW;
      const z1 = z0 + cellW;
      const y0 = -heightY / 2 + r * cellH;
      const y1 = y0 + cellH;

      const cz = (z0 + z1) / 2;
      const cy = (y0 + y1) / 2;
      const peakX = 0.018 + (((r * 7 + c * 13) % 5) / 4) * 0.022;
      const baseX = 0.002;

      const bl: [number, number, number] = [baseX, y0, z0];
      const br: [number, number, number] = [baseX, y0, z1];
      const tr: [number, number, number] = [baseX, y1, z1];
      const tl: [number, number, number] = [baseX, y1, z0];
      const peak: [number, number, number] = [peakX, cy, cz];

      pushTri(bl, peak, br);
      pushTri(br, peak, tr);
      pushTri(tr, peak, tl);
      pushTri(tl, peak, bl);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

function createHexAcousticGeometry(radius: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3 + Math.PI / 6;
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 1,
    steps: 1,
    bevelSize: 0.004,
    bevelThickness: 0.004,
  });
  geo.rotateY(-Math.PI / 2);
  return geo;
}

/**
 * Crea un plano vertical con gradiente horizontal cian -> púrpura en vértices
 * para el baño de luz LED en el hueco central de la pared del fondo (X:[-0.28, 0.44]).
 */
function createCyanPurpleWashGeometry(width: number, height: number): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, 6, 1);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cLeft = new THREE.Color('#00f0ff');
  const cMid = new THREE.Color('#6366f1');
  const cRight = new THREE.Color('#9333ea');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const u = (pos.getX(i) + width / 2) / width;
    if (u < 0.5) {
      tmp.copy(cLeft).lerp(cMid, u * 2);
    } else {
      tmp.copy(cMid).lerp(cRight, (u - 0.5) * 2);
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

const tempColor = new THREE.Color();

/**
 * Tratamientos arquitectónicos de paredes V4 (optimizados para GPU / 60 FPS):
 * - Pared izquierda (X=-2.35): Nanoleaf 'M' + panel 3D negro de diamantes con marco LED dorado y luz roja inferior
 * - Pared del fondo (Z=-2.65):
 *   - Hueco centro-izquierdo X:[-0.28,0.44]: baño LED gradiente cian -> púrpura
 *   - Detrás de cama X:[0.48,2.02]: panel oscuro + 3 tiras RGB escalonadas (cian, violeta, magenta) hasta techo
 *   - Esquina derecha X:[2.08,2.34]: tira LED vertical púrpura
 * - Pared derecha (X=+2.35): paneles hexagonales 3D biselados flanqueando ROOM_ZONES.tvScreen
 */
export function WallPanelsAndNanoleaf({ glowScale = 1 }: WallPanelsAndNanoleafProps) {
  const lightingPreset = useRoomStore((s) => s.lightingPreset);
  const nanoleaf = useRoomStore((s) => s.nanoleaf);
  const nanoleafMode = useRoomStore((s) => s.nanoleafMode);
  const ceilingStrips = useRoomStore((s) => s.ceilingStrips);
  const bedBacklight = useRoomStore((s) => s.bedBacklight);
  const rgbHueShift = useRoomStore((s) => s.rgbHueShift);
  const selectedItem = useRoomStore((s) => s.selectedItem);
  const hoveredItem = useRoomStore((s) => s.hoveredItem);
  const cycleNanoleaf = useRoomStore((s) => s.cycleNanoleaf);
  const selectItem = useRoomStore((s) => s.selectItem);
  const hoverItem = useRoomStore((s) => s.hoverItem);

  const profile = LIGHTING_PRESET_PROFILES[lightingPreset];
  const isParty = lightingPreset === 'rgb-party';

  const { xMin, xMax, zMin, yMax } = ROOM_DIMENSIONS;
  const nanoleafZone = ROOM_ZONES.nanoleaf;
  const deskPanelZone = ROOM_ZONES.deskFeaturePanel;
  const bedZone = ROOM_ZONES.bed;
  const tvZone = ROOM_ZONES.tvScreen;

  const sideLen = 0.182;
  const panelGap = 0.009;
  const triH = (sideLen * Math.sqrt(3)) / 2;

  const triUpGeo = useMemo(
    () => createNanoleafTriangleGeometry(sideLen - panelGap, true),
    [],
  );
  const triDownGeo = useMemo(
    () => createNanoleafTriangleGeometry(sideLen - panelGap, false),
    [],
  );

  const mTotalWidthZ = 6 * sideLen;
  const mTotalHeightY = 4 * triH;
  const mOriginZ = nanoleafZone.center[2] + mTotalWidthZ / 2;
  const mOriginY = nanoleafZone.center[1] - mTotalHeightY / 2;

  const { triangleCoords, connectorJoints } = useMemo(() => {
    const coords = NANOLEAF_M_TRIANGLES.map((tri) => {
      const isUp = (tri.row + tri.col) % 2 === 0;
      const z = mOriginZ - (tri.col * 0.5 + 0.5) * sideLen;
      const y = mOriginY + tri.row * triH + (isUp ? triH / 3 : (2 * triH) / 3);
      return { ...tri, isUp, y, z };
    });

    const joints: { y: number; z: number }[] = [];
    for (let i = 0; i < coords.length; i++) {
      for (let j = i + 1; j < coords.length; j++) {
        const a = coords[i];
        const b = coords[j];
        const dist = Math.hypot(a.y - b.y, a.z - b.z);
        if (dist < sideLen * 0.72) {
          joints.push({ y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 });
        }
      }
    }
    return { triangleCoords: coords, connectorJoints: joints };
  }, [mOriginY, mOriginZ, triH]);

  const facetedGeo = useMemo(
    () =>
      createFacetedReliefGeometry(
        deskPanelZone.size[2] - 0.06,
        deskPanelZone.size[1] - 0.05,
        14,
        6,
      ),
    [deskPanelZone],
  );

  const cyanPurpleWashGeo = useMemo(() => createCyanPurpleWashGeometry(0.72, 2.74), []);

  const hexRadius = 0.118;
  const hexGeo = useMemo(() => createHexAcousticGeometry(hexRadius, 0.017), []);
  const hexPositions = useMemo(() => {
    const items: [number, number, number][] = [];
    const dx = Math.sqrt(3) * (hexRadius + 0.008);
    const dy = 1.5 * (hexRadius + 0.008);

    const addCluster = (zMinBound: number, zMaxBound: number) => {
      for (let row = 0; row < 11; row++) {
        const y = 0.7 + row * dy;
        if (y > 2.66) continue;
        const rowShift = (row % 2) * (dx / 2);
        for (let col = -1; col < 10; col++) {
          const z = zMinBound + col * dx + rowShift;
          if (z >= zMinBound && z <= zMaxBound) {
            items.push([xMax - 0.002, y, z]);
          }
        }
      }
    };

    // Flanco izquierdo del TV (entre vitrina Z<=-0.02 y borde TV Z=0.14)
    addCluster(0.02, 0.28);
    // Flanco derecho del TV (entre TV Z=1.74 y espejo Z=2.32)
    addCluster(1.64, 2.24);
    return items;
  }, [xMax]);

  const nanoleafMatRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const nanoleafLightRef = useRef<THREE.PointLight>(null);
  const backStripRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const active = nanoleaf && nanoleafMode !== 'off';

    NANOLEAF_M_TRIANGLES.forEach((tri, idx) => {
      const mat = nanoleafMatRefs.current[idx];
      if (!mat) return;

      if (!active) {
        mat.color.set('#d8dde6');
        mat.emissive.set('#000000');
        mat.emissiveIntensity = 0;
        return;
      }

      if (nanoleafMode === 'm-amber-white') {
        tempColor.set(tri.isAmber ? '#ff7020' : '#fff3e2');
      } else if (nanoleafMode === 'cyan-purple') {
        tempColor.set(tri.isAmber ? '#9333ea' : '#00f0ff');
      } else {
        const hue = (t * 0.14 + tri.col * 0.07 + tri.row * 0.05) % 1;
        tempColor.setHSL(hue, 0.92, 0.56);
      }

      if (rgbHueShift !== 0 || isParty) {
        const partyShift = isParty ? (t * 0.12) % 1 : 0;
        tempColor.offsetHSL((rgbHueShift / 360 + partyShift) % 1, 0, 0);
      }

      mat.color.copy(tempColor);
      mat.emissive.copy(tempColor);
      mat.emissiveIntensity = tri.isAmber || nanoleafMode !== 'm-amber-white' ? 1.85 : 1.45;
    });

    if (nanoleafLightRef.current) {
      nanoleafLightRef.current.intensity = active ? 0.72 * glowScale : 0;
      if (nanoleafMode === 'cyan-purple') {
        nanoleafLightRef.current.color.set('#38bdf8');
      } else if (nanoleafMode === 'rainbow') {
        nanoleafLightRef.current.color.setHSL((t * 0.14) % 1, 0.85, 0.6);
      } else {
        nanoleafLightRef.current.color.set('#ff9944');
      }
    }

    // 3 tiras RGB en la pared del fondo (orden izquierda->derecha: cyan=2, violet=1, magenta=0 en profile.stripColors)
    CONTINUOUS_RGB_STRIPS.forEach((strip, idx) => {
      const profileColorIdx = strip.id === 'cyan' ? 2 : strip.id === 'violet' ? 1 : 0;
      const baseHex = profile.stripColors[profileColorIdx];
      const c = applyDynamicStripColor(tempColor, baseHex, rgbHueShift, t, isParty, profileColorIdx);

      const backMat = backStripRefs.current[idx];
      if (backMat) {
        backMat.color.copy(c);
        backMat.emissive.copy(c);
        backMat.emissiveIntensity = ceilingStrips ? profile.stripIntensity : 0.04;
      }
    });
  });

  const isNanoleafHighlighted = selectedItem === 'nanoleaf' || hoveredItem === 'nanoleaf';
  const nanoleafActive = nanoleaf && nanoleafMode !== 'off';

  const bedPanelWidthX = bedZone.size[0]; // 1.54m (X:[0.48, 2.02])
  const bedPanelCenterX = bedZone.center[0]; // 1.25
  // Alturas escalonadas de las 3 tiras verticales subiendo al techo Y=2.85: cian más baja, violeta media, magenta más alta
  const backStripBottomY: readonly number[] = [0.98, 1.28, 1.58];

  return (
    <group name="wall-panels-and-nanoleaf">
      {/* 1. PARED IZQUIERDA (X=-2.35): NANOLEAF 'M' DE 18 TRIÁNGULOS + CONECTORES OSCUROS */}
      <group
        name="nanoleaf-m"
        onClick={(e) => {
          e.stopPropagation();
          cycleNanoleaf();
          selectItem('nanoleaf');
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          hoverItem('nanoleaf');
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          hoverItem(null);
          document.body.style.cursor = 'auto';
        }}
      >
        {connectorJoints.map((joint, idx) => (
          <mesh key={`joint-${idx}`} position={[xMin + 0.006, joint.y, joint.z]}>
            <boxGeometry args={[0.008, 0.014, 0.014]} />
            <meshStandardMaterial color="#181b24" roughness={0.6} />
          </mesh>
        ))}

        {triangleCoords.map((tri, idx) => (
          <mesh
            key={`${tri.row}-${tri.col}`}
            geometry={tri.isUp ? triUpGeo : triDownGeo}
            position={[xMin + 0.004, tri.y, tri.z]}
          >
            <meshStandardMaterial
              ref={(el) => {
                nanoleafMatRefs.current[idx] = el;
              }}
              color={tri.isAmber ? '#ff7020' : '#fff3e2'}
              emissive={tri.isAmber ? '#ff7020' : '#fff3e2'}
              emissiveIntensity={nanoleafActive ? (isNanoleafHighlighted ? 2.1 : 1.65) : 0}
              roughness={0.35}
              toneMapped={!nanoleafActive}
            />
          </mesh>
        ))}

        <pointLight
          ref={nanoleafLightRef}
          position={[xMin + 0.36, nanoleafZone.center[1], nanoleafZone.center[2]]}
          color="#ff9944"
          intensity={nanoleafActive ? 0.72 * glowScale : 0}
          distance={2.8}
          decay={2}
        />
      </group>

      {/* 2. PARED IZQUIERDA: PANEL 3D NEGRO DE DIAMANTES + MARCO DORADO + LUZ ROJA INFERIOR */}
      <group
        position={[xMin + 0.002, deskPanelZone.center[1], deskPanelZone.center[2]]}
        name="desk-faceted-panel"
      >
        <mesh position={[0.004, 0, 0]} receiveShadow>
          <boxGeometry args={[0.008, deskPanelZone.size[1], deskPanelZone.size[2]]} />
          <meshStandardMaterial color="#101217" roughness={0.65} metalness={0.2} />
        </mesh>

        <mesh geometry={facetedGeo} position={[0.006, 0, 0]} receiveShadow>
          <meshStandardMaterial color="#161820" roughness={0.38} metalness={0.32} />
        </mesh>

        {/* Moldura superior + tira LED oro cálido */}
        <mesh position={[0.022, deskPanelZone.size[1] / 2 - 0.008, 0]}>
          <boxGeometry args={[0.044, 0.018, deskPanelZone.size[2]]} />
          <meshStandardMaterial color="#14161c" roughness={0.5} />
        </mesh>
        <mesh position={[0.016, deskPanelZone.size[1] / 2 - 0.022, 0]}>
          <boxGeometry args={[0.014, 0.012, deskPanelZone.size[2] - 0.036]} />
          <meshStandardMaterial
            color="#ffae34"
            emissive="#ffa018"
            emissiveIntensity={2.05}
            toneMapped={false}
          />
        </mesh>

        {/* Molduras laterales izquierda/derecha + tiras LED oro cálido */}
        {[-1, 1].map((side) => (
          <group key={side} position={[0, 0, side * (deskPanelZone.size[2] / 2 - 0.01)]}>
            <mesh position={[0.022, 0, 0]}>
              <boxGeometry args={[0.044, deskPanelZone.size[1], 0.02]} />
              <meshStandardMaterial color="#14161c" roughness={0.5} />
            </mesh>
            <mesh position={[0.016, 0, -side * 0.014]}>
              <boxGeometry args={[0.014, deskPanelZone.size[1] - 0.03, 0.012]} />
              <meshStandardMaterial
                color="#ffae34"
                emissive="#ffa018"
                emissiveIntensity={1.9}
                toneMapped={false}
              />
            </mesh>
          </group>
        ))}

        {/* Resplandor LED rojo intenso inferior detrás de monitores */}
        <mesh position={[0.016, -deskPanelZone.size[1] / 2 + 0.018, 0]}>
          <boxGeometry args={[0.014, 0.016, deskPanelZone.size[2] - 0.08]} />
          <meshStandardMaterial
            color="#ff1a2e"
            emissive="#e11d48"
            emissiveIntensity={2.2}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* 3. PARED DEL FONDO (Z=-2.65): BAÑO CIAN->PÚRPURA + PANEL CAMA CON 3 TIRAS ESCALONADAS + ESQUINA PÚRPURA */}
      <group name="back-wall-bed-panels">
        {/* Hueco centro-izquierdo X:[-0.28, 0.44]: baño LED vertical con gradiente cian -> púrpura */}
        <mesh geometry={cyanPurpleWashGeo} position={[0.08, 1.44, zMin + 0.004]}>
          <meshBasicMaterial
            vertexColors
            transparent
            opacity={bedBacklight ? 0.55 : 0}
          />
        </mesh>
        <mesh position={[-0.27, 1.44, zMin + 0.006]}>
          <boxGeometry args={[0.02, 2.72, 0.008]} />
          <meshStandardMaterial
            color="#00f0ff"
            emissive="#00f0ff"
            emissiveIntensity={bedBacklight ? 2.1 : 0.02}
            toneMapped={!bedBacklight}
          />
        </mesh>
        <mesh position={[0.45, 1.44, zMin + 0.006]}>
          <boxGeometry args={[0.022, 2.72, 0.008]} />
          <meshStandardMaterial
            color="#a855f7"
            emissive="#9333ea"
            emissiveIntensity={bedBacklight ? 2.4 : 0.02}
            toneMapped={!bedBacklight}
          />
        </mesh>

        {/* Panel vertical negro/carbón detrás de la cama (X:[0.48, 2.02], Z=-2.65) */}
        <mesh position={[bedPanelCenterX, 1.675, zMin + 0.008]} receiveShadow>
          <boxGeometry args={[bedPanelWidthX, 2.35, 0.016]} />
          <meshStandardMaterial color="#181a22" roughness={0.84} metalness={0.05} />
        </mesh>

        {/* 3 tiras LED verticales escalonadas (cian x=0.78, violeta x=1.25, magenta x=1.72) hasta techo */}
        {CONTINUOUS_RGB_STRIPS.map((strip, idx) => {
          const bottomY = backStripBottomY[idx] ?? 1.0;
          const stripH = yMax - bottomY;
          const colorIdx = strip.id === 'cyan' ? 2 : strip.id === 'violet' ? 1 : 0;
          return (
            <mesh
              key={strip.id}
              position={[strip.x, bottomY + stripH / 2, zMin + 0.014]}
            >
              <boxGeometry args={[strip.width, stripH, 0.008]} />
              <meshStandardMaterial
                ref={(el) => {
                  backStripRefs.current[idx] = el;
                }}
                color={profile.stripColors[colorIdx]}
                emissive={profile.stripColors[colorIdx]}
                emissiveIntensity={ceilingStrips ? profile.stripIntensity : 0.04}
                toneMapped={!ceilingStrips}
              />
            </mesh>
          );
        })}

        {/* Esquina derecha X:[2.08, 2.34]: tira vertical LED púrpura */}
        <mesh position={[2.06, 1.44, zMin + 0.006]}>
          <boxGeometry args={[0.024, 2.72, 0.008]} />
          <meshStandardMaterial
            color="#c048ff"
            emissive="#a855f7"
            emissiveIntensity={bedBacklight ? 2.4 : 0.02}
            toneMapped={!bedBacklight}
          />
        </mesh>
        <mesh position={[2.21, 1.44, zMin + 0.004]}>
          <planeGeometry args={[0.26, 2.72]} />
          <meshBasicMaterial
            color="#9333ea"
            transparent
            opacity={bedBacklight ? 0.36 : 0}
          />
        </mesh>

        {/* 2 luces de relleno amplias (en lugar de múltiples pointLights pequeños) */}
        <pointLight
          position={[0.1, 1.48, zMin + 0.36]}
          color="#7c5cff"
          intensity={bedBacklight ? 1.15 * glowScale : 0}
          distance={3.0}
          decay={2}
        />
        <pointLight
          position={[2.08, 1.46, zMin + 0.32]}
          color="#a855f7"
          intensity={bedBacklight ? 0.9 * glowScale : 0}
          distance={2.6}
          decay={2}
        />
      </group>

      {/* 4. PARED DERECHA (X=+2.35): PANELES HEXAGONALES 3D BISELADOS FLANQUEANDO EL TV */}
      <group name="tv-wall-panels">
        <mesh position={[xMax - 0.005, 1.69, tvZone.center[2]]} receiveShadow>
          <boxGeometry args={[0.01, 2.31, tvZone.size[2]]} />
          <meshStandardMaterial color="#14161d" roughness={0.86} />
        </mesh>

        <mesh position={[xMax - 0.006, 1.7, tvZone.min[2] + 0.02]}>
          <boxGeometry args={[0.008, 2.18, 0.018]} />
          <meshStandardMaterial
            color="#a855f7"
            emissive="#a855f7"
            emissiveIntensity={bedBacklight ? 1.6 : 0.02}
            toneMapped={!bedBacklight}
          />
        </mesh>
        <mesh position={[xMax - 0.006, 1.7, tvZone.max[2] - 0.02]}>
          <boxGeometry args={[0.008, 2.18, 0.018]} />
          <meshStandardMaterial
            color="#a855f7"
            emissive="#a855f7"
            emissiveIntensity={bedBacklight ? 1.6 : 0.02}
            toneMapped={!bedBacklight}
          />
        </mesh>

        {hexPositions.map((pos, idx) => (
          <mesh key={idx} geometry={hexGeo} position={pos} receiveShadow>
            <meshStandardMaterial color="#171920" roughness={0.5} metalness={0.25} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

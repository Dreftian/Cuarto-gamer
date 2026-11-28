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

/**
 * Composición Nanoleaf 'M' de 18 paneles triangulares fiel a frame_016.png:
 * Mosaico alternado ámbar-naranja y blanco cálido con uniones oscuras delgadas.
 * Colores alternados idénticos al frame_016 (pico izquierdo naranja, pico derecho crema, centro V).
 */
const NANOLEAF_M_TRIANGLES: readonly TriangleSpec[] = [
  // Fila 0 (bases inferiores)
  { row: 0, col: 0, isAmber: false },
  { row: 0, col: 1, isAmber: true },
  { row: 0, col: 9, isAmber: false },
  { row: 0, col: 10, isAmber: true },
  // Fila 1 (piernas medias + punto inferior del centro V)
  { row: 1, col: 1, isAmber: false },
  { row: 1, col: 2, isAmber: true },
  { row: 1, col: 5, isAmber: false },
  { row: 1, col: 8, isAmber: false },
  { row: 1, col: 9, isAmber: true },
  // Fila 2 (hombros + puente central V)
  { row: 2, col: 2, isAmber: false },
  { row: 2, col: 3, isAmber: false },
  { row: 2, col: 4, isAmber: false },
  { row: 2, col: 5, isAmber: true },
  { row: 2, col: 6, isAmber: false },
  { row: 2, col: 7, isAmber: true },
  { row: 2, col: 8, isAmber: true },
  // Fila 3 (picos superiores)
  { row: 3, col: 3, isAmber: true },
  { row: 3, col: 7, isAmber: false },
];

/**
 * Construye un panel triangular equilátero biselado en el plano YZ (extruido hacia +X).
 */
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
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.004,
    bevelThickness: 0.004,
  });
  geo.rotateY(Math.PI / 2);
  return geo;
}

/**
 * Relieve geométrico 3D de diamantes/pirámides facetadas en negro carbón
 * con normales planas para capturar destellos dorados arriba y rojos abajo (frame_016.png).
 */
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

/**
 * Hexágono acústico 3D biselado extruido hacia -X para la pared derecha del TV.
 */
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
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.0045,
    bevelThickness: 0.0045,
  });
  geo.rotateY(-Math.PI / 2);
  return geo;
}

const tempColor = new THREE.Color();

/**
 * Tratamientos arquitectónicos de paredes:
 * - Pared izquierda sobre escritorio: Nanoleaf 'M' de 18 paneles triangulares + conectores oscuros
 * - Pared izquierda detrás de monitores: panel 3D negro de diamantes con marco LED dorado (izq/arr/der) y resplandor rojo inferior
 * - Pared izquierda detrás de cama: paneles verticales oscuros + 3 tiras RGB + baño de luz púrpura
 * - Pared derecha zona TV: paneles hexagonales 3D biselados + 3 tiras verticales RGB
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

  const { xMin, xMax, yMax } = ROOM_DIMENSIONS;
  const nanoleafZone = ROOM_ZONES.nanoleaf;
  const deskPanelZone = ROOM_ZONES.deskFeaturePanel;

  const sideLen = 0.172;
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

  // Centros de triángulos y uniones oscuras delgadas entre bordes adyacentes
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
    () => createFacetedReliefGeometry(deskPanelZone.size[2] - 0.06, deskPanelZone.size[1] - 0.05, 13, 6),
    [deskPanelZone],
  );

  const hexRadius = 0.118;
  const hexGeo = useMemo(() => createHexAcousticGeometry(hexRadius, 0.017), []);
  const hexPositions = useMemo(() => {
    const items: [number, number, number][] = [];
    const dx = Math.sqrt(3) * (hexRadius + 0.008);
    const dy = 1.5 * (hexRadius + 0.008);

    const addCluster = (zMinBound: number, zMaxBound: number) => {
      for (let row = 0; row < 11; row++) {
        const y = 0.72 + row * dy;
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

    addCluster(-2.02, -1.78);
    addCluster(0.08, 1.18);
    return items;
  }, [xMax]);

  const nanoleafMatRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const nanoleafLightRef = useRef<THREE.PointLight>(null);
  const leftStripRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const rightStripRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);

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
      nanoleafLightRef.current.intensity = active ? 0.65 * glowScale : 0;
      if (nanoleafMode === 'cyan-purple') {
        nanoleafLightRef.current.color.set('#38bdf8');
      } else if (nanoleafMode === 'rainbow') {
        nanoleafLightRef.current.color.setHSL((t * 0.14) % 1, 0.85, 0.6);
      } else {
        nanoleafLightRef.current.color.set('#ff9944');
      }
    }

    CONTINUOUS_RGB_STRIPS.forEach((_, idx) => {
      const baseHex = profile.stripColors[idx];
      const c = applyDynamicStripColor(tempColor, baseHex, rgbHueShift, t, isParty, idx);

      const leftMat = leftStripRefs.current[idx];
      if (leftMat) {
        leftMat.color.copy(c);
        leftMat.emissive.copy(c);
        leftMat.emissiveIntensity = ceilingStrips ? profile.stripIntensity : 0.04;
      }

      const rightMat = rightStripRefs.current[idx];
      if (rightMat) {
        rightMat.color.copy(c);
        rightMat.emissive.copy(c);
        rightMat.emissiveIntensity = ceilingStrips ? profile.stripIntensity : 0.04;
      }
    });
  });

  const isNanoleafHighlighted = selectedItem === 'nanoleaf' || hoveredItem === 'nanoleaf';
  const nanoleafActive = nanoleaf && nanoleafMode !== 'off';

  return (
    <group name="wall-panels-and-nanoleaf">
      {/* 1. PARED IZQUIERDA: NANOLEAF 'M' DE 18 TRIÁNGULOS + CONECTORES OSCUROS */}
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
        {/* Conectores rígidos oscuros entre paneles adyacentes */}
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
            castShadow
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
          position={[xMin + 0.34, nanoleafZone.center[1], nanoleafZone.center[2]]}
          color="#ff9944"
          intensity={nanoleafActive ? 0.65 * glowScale : 0}
          distance={2.6}
          decay={2}
        />
      </group>

      {/* 2. PARED IZQUIERDA: PANEL 3D NEGRO DE DIAMANTES + MARCO DORADO (ARR/IZQ/DER) + LUZ ROJA INFERIOR */}
      <group position={[xMin + 0.002, deskPanelZone.center[1], deskPanelZone.center[2]]} name="desk-faceted-panel">
        {/* Respaldo negro mate */}
        <mesh position={[0.004, 0, 0]} receiveShadow>
          <boxGeometry args={[0.008, deskPanelZone.size[1], deskPanelZone.size[2]]} />
          <meshStandardMaterial color="#101217" roughness={0.65} metalness={0.2} />
        </mesh>

        {/* Relieve geométrico 3D facetado */}
        <mesh geometry={facetedGeo} position={[0.006, 0, 0]} castShadow receiveShadow>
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

        {/* Resplandor LED rojo intenso inferior detrás de los monitores (frame_016.png) */}
        <mesh position={[0.016, -deskPanelZone.size[1] / 2 + 0.018, 0]}>
          <boxGeometry args={[0.014, 0.016, deskPanelZone.size[2] - 0.08]} />
          <meshStandardMaterial
            color="#ff1a2e"
            emissive="#e11d48"
            emissiveIntensity={2.2}
            toneMapped={false}
          />
        </mesh>
        <pointLight
          position={[0.24, -0.24, 0.15]}
          color="#ff1e38"
          intensity={0.75 * glowScale}
          distance={1.8}
          decay={2}
        />

        <pointLight
          position={[0.26, 0.28, 0]}
          color="#ffaa38"
          intensity={0.52 * glowScale}
          distance={2.1}
          decay={2}
        />
      </group>

      {/* 3. PARED IZQUIERDA (ZONA CAMA): PANELES CARBÓN VERTICALES + 3 TIRAS RGB + BAÑO PÚRPURA */}
      <group name="bed-wall-panels">
        {[
          { zCenter: -2.055, widthZ: 0.49 },
          { zCenter: -1.53, widthZ: 0.44 },
          { zCenter: -1.03, widthZ: 0.44 },
          { zCenter: -0.7, widthZ: 0.1 },
        ].map((panel, i) => (
          <mesh key={i} position={[xMin + 0.008, 1.705, panel.zCenter]} receiveShadow>
            <boxGeometry args={[0.016, 2.29, panel.widthZ]} />
            <meshStandardMaterial color="#1a1c24" roughness={0.84} metalness={0.05} />
          </mesh>
        ))}

        {CONTINUOUS_RGB_STRIPS.map((strip, idx) => (
          <group key={strip.id} position={[xMin + 0.009, 1.85, strip.z]}>
            <mesh>
              <boxGeometry args={[0.008, 1.99, strip.width]} />
              <meshStandardMaterial
                ref={(el) => {
                  leftStripRefs.current[idx] = el;
                }}
                color={profile.stripColors[idx]}
                emissive={profile.stripColors[idx]}
                emissiveIntensity={ceilingStrips ? profile.stripIntensity : 0.04}
                toneMapped={!ceilingStrips}
              />
            </mesh>
          </group>
        ))}

        {/* Baño púrpura/violeta detrás de buró y borde de cortina */}
        <mesh position={[xMin + 0.004, 1.44, -0.65]}>
          <boxGeometry args={[0.008, 2.68, 0.025]} />
          <meshStandardMaterial
            color="#c048ff"
            emissive="#a855f7"
            emissiveIntensity={bedBacklight ? 2.4 : 0.02}
            toneMapped={!bedBacklight}
          />
        </mesh>
        <mesh position={[xMin + 0.004, 1.44, -2.31]}>
          <boxGeometry args={[0.008, 2.68, 0.025]} />
          <meshStandardMaterial
            color="#c048ff"
            emissive="#a855f7"
            emissiveIntensity={bedBacklight ? 2.1 : 0.02}
            toneMapped={!bedBacklight}
          />
        </mesh>
        <mesh position={[xMin + 0.006, 0.94, -1.78]}>
          <boxGeometry args={[0.01, 0.022, 1.18]} />
          <meshStandardMaterial
            color="#a855f7"
            emissive="#a855f7"
            emissiveIntensity={bedBacklight ? 1.8 : 0.02}
            toneMapped={!bedBacklight}
          />
        </mesh>

        <pointLight
          position={[xMin + 0.28, 1.42, -0.66]}
          color="#b84dff"
          intensity={bedBacklight ? 0.95 * glowScale : 0}
          distance={2.5}
          decay={2}
        />
        <pointLight
          position={[xMin + 0.28, 1.38, -2.28]}
          color="#a855f7"
          intensity={bedBacklight ? 0.72 * glowScale : 0}
          distance={2.4}
          decay={2}
        />
      </group>

      {/* 4. PARED DERECHA (ZONA TV): 3 TIRAS VERTICALES RGB + PANELES HEXAGONALES 3D BISELADOS */}
      <group name="tv-wall-panels">
        {CONTINUOUS_RGB_STRIPS.map((strip, idx) => (
          <group key={strip.id} position={[xMax - 0.008, (0.54 + yMax) / 2, strip.z]}>
            <mesh position={[0.003, 0, 0]}>
              <boxGeometry args={[0.01, yMax - 0.54, strip.width + 0.014]} />
              <meshStandardMaterial color="#0b0c10" roughness={0.7} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.008, yMax - 0.54, strip.width]} />
              <meshStandardMaterial
                ref={(el) => {
                  rightStripRefs.current[idx] = el;
                }}
                color={profile.stripColors[idx]}
                emissive={profile.stripColors[idx]}
                emissiveIntensity={ceilingStrips ? profile.stripIntensity : 0.04}
                toneMapped={!ceilingStrips}
              />
            </mesh>
          </group>
        ))}

        {hexPositions.map((pos, idx) => (
          <mesh key={idx} geometry={hexGeo} position={pos} castShadow receiveShadow>
            <meshStandardMaterial color="#171920" roughness={0.5} metalness={0.25} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

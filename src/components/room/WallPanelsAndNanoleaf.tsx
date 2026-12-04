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

function createFrontWallHexAcousticGeometry(radius: number, depth: number): THREE.ExtrudeGeometry {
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
  geo.rotateY(Math.PI);
  return geo;
}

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
 * Tratamientos arquitectónicos de paredes V7:
 * - Pared izquierda (X=-2.75): Nanoleaf 'M' (ROOM_ZONES.nanoleaf) + panel 3D negro con marco dorado (ROOM_ZONES.deskFeaturePanel)
 * - Pared del fondo (Z=-2.65):
 *   - Hueco centro-izquierdo X:[-1.40,0.40] detrás del buró: listones verticales carbón oscuro sobre sutil cornisa LED cian->púrpura
 *     + repisa flotante gris plata/negra y cuadro geométrico minimalista sobre la mesa de noche
 *   - Detrás de cama King Size X:[0.45,2.45]: panel oscuro + 3 tiras RGB escalonadas (cian x=0.85, violeta x=1.45, magenta x=2.05)
 *   - Esquina derecha X:[2.52,2.84]: tira LED vertical púrpura
 * - Pared frente-derecha (Z=+2.65): respaldo TV 98" + hexágonos 3D acotados estrictamente dentro de X:[-0.18, 2.28]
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

  const { xMin, xMax, zMin, zMax, yMax } = ROOM_DIMENSIONS;
  const nanoleafZone = ROOM_ZONES.nanoleaf;
  const deskPanelZone = ROOM_ZONES.deskFeaturePanel;
  const bedZone = ROOM_ZONES.bed;
  const tvZone = ROOM_ZONES.tvScreen;
  const nightstandZone = ROOM_ZONES.nightstand;

  const sideLen = 0.188;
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
        15,
        6,
      ),
    [deskPanelZone],
  );

  // Hueco centro-izquierdo entre clóset (-1.43) y cama King (+0.45): X:[-1.40, 0.40]
  const washMinX = -1.4;
  const washMaxX = 0.4;
  const washWidth = washMaxX - washMinX;
  const washCenterX = (washMinX + washMaxX) / 2;
  const cyanPurpleWashGeo = useMemo(
    () => createCyanPurpleWashGeometry(washWidth, 2.74),
    [washWidth],
  );

  // Listones arquitectónicos verticales carbón oscuro sobre el hueco del buró
  const backSlatXs = useMemo(() => {
    const xs: number[] = [];
    const count = 13;
    const step = (washWidth - 0.14) / (count - 1);
    for (let i = 0; i < count; i++) {
      xs.push(washMinX + 0.07 + i * step);
    }
    return xs;
  }, [washMinX, washWidth]);

  // Paneles hexagonales 3D acotados estrictamente dentro de X:[-0.18, 2.28] (cero invasión a baño ni vitrina)
  const hexRadius = 0.105;
  const hexHalfW = hexRadius * 0.88;
  const hexGeo = useMemo(() => createFrontWallHexAcousticGeometry(hexRadius, 0.017), []);
  const frontTvHexPositions = useMemo(() => {
    const items: [number, number, number][] = [];
    const dx = Math.sqrt(3) * (hexRadius + 0.008);
    const dy = 1.5 * (hexRadius + 0.008);
    const minCenterX = -0.18 + hexHalfW;
    const maxCenterX = 2.28 - hexHalfW;

    const addCluster = (xMinBound: number, xMaxBound: number, yMinBound: number, yMaxBound: number) => {
      const clampedMin = Math.max(minCenterX, xMinBound);
      const clampedMax = Math.min(maxCenterX, xMaxBound);
      for (let row = 0; row < 12; row++) {
        const y = yMinBound + row * dy;
        if (y > yMaxBound) continue;
        const rowShift = (row % 2) * (dx / 2);
        for (let col = -1; col < 16; col++) {
          const x = clampedMin + col * dx + rowShift;
          if (x >= clampedMin && x <= clampedMax) {
            items.push([x, y, zMax - 0.002]);
          }
        }
      }
    };

    // Flanco izquierdo del TV 98" dentro de [-0.18, 0.02]
    addCluster(-0.08, 0.02, 0.72, 2.62);
    // Flanco derecho del TV 98" dentro de [1.98, 2.28] (lejos de vitrina X>=2.40)
    addCluster(1.98, 2.18, 0.72, 2.62);
    // Franja superior sobre el TV 98" dentro de [-0.18, 2.28]
    addCluster(-0.08, 2.18, 2.18, 2.62);

    return items;
  }, [hexHalfW, zMax]);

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

  const bedPanelWidthX = bedZone.size[0];
  const bedPanelCenterX = bedZone.center[0];
  const backStripBottomY: readonly number[] = [0.98, 1.28, 1.58];
  const shelfCenterX = nightstandZone.center[0];

  return (
    <group name="wall-panels-and-nanoleaf">
      {/* 1. PARED IZQUIERDA (X=-2.75): NANOLEAF 'M' DE 18 TRIÁNGULOS + CONECTORES OSCUROS */}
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

      {/* 3. PARED DEL FONDO (Z=-2.65): LISTONES VERTICALES + CORNISA SUTIL + REPISA Y ARTE + PANEL CAMA KING */}
      <group name="back-wall-bed-panels">
        {/* Cornisa LED cian->púrpura suave detrás de los listones */}
        <mesh geometry={cyanPurpleWashGeo} position={[washCenterX, 1.44, zMin + 0.004]}>
          <meshBasicMaterial vertexColors transparent opacity={bedBacklight ? 0.24 : 0} />
        </mesh>
        <mesh position={[washMinX + 0.01, 1.44, zMin + 0.006]}>
          <boxGeometry args={[0.016, 2.72, 0.008]} />
          <meshStandardMaterial
            color="#00f0ff"
            emissive="#00f0ff"
            emissiveIntensity={bedBacklight ? 1.15 : 0.02}
            toneMapped={!bedBacklight}
          />
        </mesh>
        <mesh position={[washMaxX - 0.01, 1.44, zMin + 0.006]}>
          <boxGeometry args={[0.018, 2.72, 0.008]} />
          <meshStandardMaterial
            color="#a855f7"
            emissive="#9333ea"
            emissiveIntensity={bedBacklight ? 1.25 : 0.02}
            toneMapped={!bedBacklight}
          />
        </mesh>

        {/* Listones arquitectónicos verticales en carbón oscuro sobre el hueco del buró */}
        {backSlatXs.map((sx, idx) => (
          <mesh key={`slat-${idx}`} position={[sx, 1.44, zMin + 0.022]} receiveShadow>
            <boxGeometry args={[0.036, 2.72, 0.026]} />
            <meshStandardMaterial color="#1f222a" roughness={0.62} metalness={0.14} />
          </mesh>
        ))}

        {/* Repisa flotante gris plata / negro + decoración minimalista sobre el buró */}
        <group position={[shelfCenterX, 1.32, zMin + 0.1]} name="nightstand-floating-shelf">
          <mesh receiveShadow>
            <boxGeometry args={[0.74, 0.028, 0.16]} />
            <meshStandardMaterial color="#1b1e26" roughness={0.48} metalness={0.22} />
          </mesh>
          <mesh position={[0, -0.012, 0.075]}>
            <boxGeometry args={[0.74, 0.006, 0.01]} />
            <meshStandardMaterial color="#b4bcc8" metalness={0.82} roughness={0.26} />
          </mesh>
          {/* Pequeño adorno geométrico plateado + maceta negra minimalista */}
          <mesh position={[-0.2, 0.065, 0]}>
            <octahedronGeometry args={[0.048, 0]} />
            <meshStandardMaterial color="#c4ccd8" metalness={0.85} roughness={0.24} />
          </mesh>
          <mesh position={[0.2, 0.055, 0]}>
            <cylinderGeometry args={[0.036, 0.028, 0.085, 14]} />
            <meshStandardMaterial color="#16181f" roughness={0.65} />
          </mesh>
        </group>

        {/* Cuadro minimalista enmarcado en gris plata sobre la repisa */}
        <group position={[shelfCenterX, 1.82, zMin + 0.044]} name="nightstand-minimalist-art">
          {/* Marco gris plata cepillado */}
          <mesh>
            <boxGeometry args={[0.56, 0.68, 0.018]} />
            <meshStandardMaterial color="#b4bcc8" metalness={0.84} roughness={0.26} />
          </mesh>
          {/* Paspartú blanco */}
          <mesh position={[0, 0, 0.006]}>
            <boxGeometry args={[0.52, 0.64, 0.008]} />
            <meshStandardMaterial color="#eceff4" roughness={0.85} />
          </mesh>
          {/* Lámina monocromática geométrica gris rata / negro */}
          <mesh position={[0, 0, 0.011]}>
            <boxGeometry args={[0.38, 0.5, 0.004]} />
            <meshStandardMaterial color="#1f232b" roughness={0.78} />
          </mesh>
          <mesh position={[-0.05, 0.06, 0.014]}>
            <circleGeometry args={[0.1, 24]} />
            <meshStandardMaterial color="#d8dde6" roughness={0.6} />
          </mesh>
          <mesh position={[0.06, -0.09, 0.014]} rotation={[0, 0, Math.PI / 4]}>
            <planeGeometry args={[0.14, 0.14]} />
            <meshStandardMaterial color="#6e737d" roughness={0.65} />
          </mesh>
        </group>

        {/* Panel vertical oscuro detrás de la cama King Size (X:[0.45, 2.45]) */}
        <mesh position={[bedPanelCenterX, 1.675, zMin + 0.008]} receiveShadow>
          <boxGeometry args={[bedPanelWidthX, 2.35, 0.016]} />
          <meshStandardMaterial color="#1d2028" roughness={0.84} metalness={0.05} />
        </mesh>

        {/* 3 tiras LED verticales escalonadas (cian x=0.85, violeta x=1.45, magenta x=2.05) */}
        {CONTINUOUS_RGB_STRIPS.map((strip, idx) => {
          const bottomY = backStripBottomY[idx] ?? 1.0;
          const stripH = yMax - bottomY;
          const colorIdx = strip.id === 'cyan' ? 2 : strip.id === 'violet' ? 1 : 0;
          return (
            <mesh key={strip.id} position={[strip.x, bottomY + stripH / 2, zMin + 0.014]}>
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

        {/* Esquina derecha X:[2.52, 2.84]: tira vertical LED púrpura */}
        <mesh position={[bedZone.max[0] + 0.05, 1.44, zMin + 0.006]}>
          <boxGeometry args={[0.024, 2.72, 0.008]} />
          <meshStandardMaterial
            color="#c048ff"
            emissive="#a855f7"
            emissiveIntensity={bedBacklight ? 2.4 : 0.02}
            toneMapped={!bedBacklight}
          />
        </mesh>
        <mesh position={[(bedZone.max[0] + xMax) / 2, 1.44, zMin + 0.004]}>
          <planeGeometry args={[xMax - bedZone.max[0] - 0.04, 2.72]} />
          <meshBasicMaterial color="#9333ea" transparent opacity={bedBacklight ? 0.36 : 0} />
        </mesh>

        <pointLight
          position={[washCenterX, 1.48, zMin + 0.44]}
          color="#7c5cff"
          intensity={bedBacklight ? 0.72 * glowScale : 0}
          distance={3.1}
          decay={2}
        />
        <pointLight
          position={[bedZone.max[0] + 0.05, 1.46, zMin + 0.34]}
          color="#a855f7"
          intensity={bedBacklight ? 0.85 * glowScale : 0}
          distance={2.7}
          decay={2}
        />
      </group>

      {/* 4. PARED FRENTE-DERECHA (Z=+2.65): RESPALDO TV 98" + HEXÁGONOS 3D ACOTADOS DENTRO DE X:[-0.18,2.28] */}
      <group name="front-right-tv-wall-panels">
        <mesh position={[tvZone.center[0], 1.69, zMax - 0.005]} receiveShadow>
          <boxGeometry args={[tvZone.size[0] + 0.08, 2.31, 0.01]} />
          <meshStandardMaterial color="#181a22" roughness={0.86} />
        </mesh>

        <mesh position={[tvZone.min[0], 1.7, zMax - 0.006]}>
          <boxGeometry args={[0.018, 2.18, 0.008]} />
          <meshStandardMaterial
            color="#a855f7"
            emissive="#a855f7"
            emissiveIntensity={bedBacklight ? 1.55 : 0.02}
            toneMapped={!bedBacklight}
          />
        </mesh>
        <mesh position={[tvZone.max[0], 1.7, zMax - 0.006]}>
          <boxGeometry args={[0.018, 2.18, 0.008]} />
          <meshStandardMaterial
            color="#a855f7"
            emissive="#a855f7"
            emissiveIntensity={bedBacklight ? 1.55 : 0.02}
            toneMapped={!bedBacklight}
          />
        </mesh>

        {frontTvHexPositions.map((pos, idx) => (
          <mesh key={idx} geometry={hexGeo} position={pos} receiveShadow>
            <meshStandardMaterial color="#1e212a" roughness={0.48} metalness={0.25} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

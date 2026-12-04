export const ROOM_DIMENSIONS = {
  width: 5.6,
  depth: 5.3,
  height: 2.85,
  xMin: -2.75,
  xMax: 2.85,
  zMin: -2.65,
  zMax: 2.65,
  yMin: 0,
  yMax: 2.85,
  wallThickness: 0.12,
} as const;

export interface ZoneBounds {
  min: readonly [number, number, number];
  max: readonly [number, number, number];
  center: readonly [number, number, number];
  size: readonly [number, number, number];
}

function makeZone(
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number,
): ZoneBounds {
  return {
    min: [minX, minY, minZ],
    max: [maxX, maxY, maxZ],
    center: [(minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2],
    size: [maxX - minX, maxY - minY, maxZ - minZ],
  };
}

/**
 * Coordenadas delimitadoras sin solapamientos para las secciones del proyecto (V7):
 * - Dormitorio principal: X:[-2.75, 2.85], Y:[0, 2.85], Z:[-2.65, 2.65] (5.60m × 5.30m).
 * - Pasillo de entrada: X:[-2.40, -1.30], Z:[2.65, 4.15].
 * - Baño en suite amplio: X:[-1.25, 2.05], Y:[0, 2.85], Z:[2.65, 6.05] (3.30m × 3.40m).
 */
export const ROOM_ZONES = {
  // 1. Acceso principal y pasillo exterior (bisagra izquierda [-2.30, 0, 2.65], cero colisión)
  doorway: makeZone(-2.3, 0, 2.59, -1.42, 2.18, 2.71),
  doorSwing: makeZone(-2.38, 0, 1.72, -2.1, 2.18, 2.65),
  hallway: makeZone(-2.4, 0, 2.65, -1.3, 2.85, 4.15),

  // 2. Baño en suite amplio (3.30m × 3.40m, bisagra izquierda [-1.18, 0, 2.65])
  bathroom: makeZone(-1.25, 0, 2.65, 2.05, 2.85, 6.05),
  bathroomDoorway: makeZone(-1.18, 0, 2.59, -0.35, 2.18, 2.71),
  bathroomDoorSwing: makeZone(-1.23, 0, 2.65, -0.98, 2.18, 3.55),
  bathroomVanity: makeZone(-1.23, 0, 3.8, -0.58, 0.9, 5.1),
  bathroomMirror: makeZone(-1.24, 1.05, 3.9, -1.17, 2.12, 5.0),
  bathroomToilet: makeZone(-1.23, 0, 5.22, -0.48, 0.84, 5.98),
  bathroomShower: makeZone(0.7, 0, 4.35, 2.03, 2.45, 6.03),

  // 3. Pared Izquierda (X=-2.75): Escritorio Mad Catz / Rubius de 2.90m con margen respecto al clóset y puerta
  desk: makeZone(-2.73, 0, -1.55, -1.95, 2.2, 1.35),
  gamingPc: makeZone(-2.65, 0.76, -1.5, -2.12, 1.38, -1.06),
  chair: makeZone(-1.8, 0, -0.5, -1.04, 1.34, 0.22),
  deskFeaturePanel: makeZone(-2.745, 0.76, -1.02, -2.67, 1.56, 1.25),
  nanoleaf: makeZone(-2.745, 1.62, -0.65, -2.7, 2.42, 0.55),

  // 4. Pared del Fondo (Z=-2.65): Clóset en esquina izq -> Mesa de noche -> Cama King Size
  wardrobe: makeZone(-2.73, 0, -2.63, -1.43, 2.42, -2.07),
  nightstand: makeZone(-1.1, 0, -2.62, -0.46, 0.56, -2.14),
  bed: makeZone(0.45, 0, -2.62, 2.45, 0.96, -0.52),

  // 5. Pared Derecha (X=+2.85) y Pared Frente-Derecha (Z=+2.65: TV 98" + Consola 2.16m + 38cm margen a Vitrina)
  curtains: makeZone(2.7, 0, -2.6, 2.84, 2.84, 0.35),
  snakePlant: makeZone(2.4, 0, 0.55, 2.78, 1.18, 0.93),
  mirror: makeZone(2.8, 0.16, 1.05, 2.84, 2.38, 2.05),
  tvConsole: makeZone(-0.14, 0, 2.16, 2.02, 0.54, 2.63),
  tvScreen: makeZone(-0.12, 0.88, 2.52, 2.0, 2.08, 2.63),
  displayShelf: makeZone(2.4, 0.02, 2.18, 2.83, 2.38, 2.63),

  // Centro y techo
  loveseat: makeZone(0.16, 0, 0.58, 1.72, 0.84, 1.34),
  rug: makeZone(-0.85, 0.002, -0.38, 1.95, 0.018, 1.48),
  starfieldPanel: makeZone(-2.25, 2.81, -2.15, -0.15, 2.9, -0.25),
  ceilingFan: makeZone(-0.55, 2.48, 0.55, 0.65, 2.85, 1.75),
} as const satisfies Record<string, ZoneBounds>;

export interface ContinuousStripSpec {
  id: 'cyan' | 'violet' | 'magenta';
  x: number;
  width: number;
  defaultColor: string;
}

/**
 * 3 canales LED RGB continuos sobre la pared del fondo (Z=-2.65) centrados en la cama King Size
 * (de izquierda a derecha: cian, violeta, magenta) que giran 90° por el techo (Y=2.85)
 * hacia Z=+0.35.
 */
export const CONTINUOUS_RGB_STRIPS: readonly ContinuousStripSpec[] = [
  { id: 'cyan', x: 0.85, width: 0.045, defaultColor: '#00f0ff' },
  { id: 'violet', x: 1.45, width: 0.045, defaultColor: '#7c3aed' },
  { id: 'magenta', x: 2.05, width: 0.045, defaultColor: '#ff2d95' },
] as const;

export const CEILING_SPOTLIGHT_POSITIONS: readonly (readonly [number, number, number])[] = [
  [-1.95, 2.845, -2.3],
  [2.15, 2.845, -2.3],
  [-1.95, 2.845, 2.15],
  [2.15, 2.845, 2.15],
] as const;

export type LightingPreset =
  | 'video-default'
  | 'cyberpunk'
  | 'warm-cozy'
  | 'daylight'
  | 'rgb-party';

export type NanoleafMode = 'm-amber-white' | 'rainbow' | 'cyan-purple' | 'off';

export type AvatarPose = 'none' | 'seated' | 'lying' | 'sofa';
export type AvatarCameraView = 'third-person' | 'first-person';
export type QualityMode = 'auto' | 'high' | 'performance';

export interface VideoTourKeyframe {
  label: string;
  position: readonly [number, number, number];
  target: readonly [number, number, number];
  fov: number;
  durationSec: number;
}

export const VIDEO_TOUR_KEYFRAMES: readonly VideoTourKeyframe[] = [
  {
    label: 'Entrada por Puerta',
    position: [-1.85, 1.44, 3.35],
    target: [-0.2, 1.18, -1.65],
    fov: 62,
    durationSec: 3.6,
  },
  {
    label: 'Acceso al Cuarto',
    position: [-1.1, 1.42, 1.55],
    target: [-1.75, 1.2, -0.45],
    fov: 58,
    durationSec: 3.2,
  },
  {
    label: 'Escritorio Mad Catz y Setup Gamer',
    position: [-0.3, 1.44, 0.85],
    target: [-2.52, 1.18, -0.12],
    fov: 60,
    durationSec: 3.8,
  },
  {
    label: 'PC y Auto a Escala',
    position: [-1.25, 1.24, -0.55],
    target: [-2.38, 1.04, -1.28],
    fov: 46,
    durationSec: 3.4,
  },
  {
    label: "Nanoleaf 'M', Galaxia y Ventilador",
    position: [-0.2, 0.95, 0.85],
    target: [-0.65, 2.6, -0.45],
    fov: 68,
    durationSec: 3.6,
  },
  {
    label: 'Clóset y Mesa de Noche',
    position: [-0.6, 1.44, -0.35],
    target: [-1.4, 1.15, -2.35],
    fov: 62,
    durationSec: 3.4,
  },
  {
    label: 'Cama King Size y Tiras RGB',
    position: [0.35, 1.46, 0.45],
    target: [1.45, 1.15, -2.25],
    fov: 62,
    durationSec: 3.8,
  },
  {
    label: 'Cortinas, Sofá y Vitrina',
    position: [0.55, 1.34, 0.35],
    target: [2.5, 1.18, 2.25],
    fov: 60,
    durationSec: 3.6,
  },
  {
    label: 'TV 98" y Colección PlayStation/Nintendo',
    position: [0.94, 1.36, 0.1],
    target: [0.94, 1.24, 2.55],
    fov: 60,
    durationSec: 3.8,
  },
  {
    label: 'Acceso al Baño en Suite',
    position: [-0.72, 1.48, 2.05],
    target: [-0.05, 1.15, 4.45],
    fov: 64,
    durationSec: 3.2,
  },
  {
    label: 'Lavabo, Espejo LED y Regadera',
    position: [-0.35, 1.5, 3.58],
    target: [0.15, 1.12, 5.05],
    fov: 74,
    durationSec: 4.2,
  },
] as const;

export type CameraPresetId =
  | 'overview'
  | 'doorway'
  | 'desk'
  | 'pc'
  | 'tv'
  | 'bed'
  | 'shelf'
  | 'ceiling'
  | 'bathroom';

export interface CameraPresetConfig {
  id: CameraPresetId;
  label: string;
  position: readonly [number, number, number];
  target: readonly [number, number, number];
  fov?: number;
}

export const CAMERA_PRESETS: Record<CameraPresetId, CameraPresetConfig> = {
  overview: {
    id: 'overview',
    label: 'Vista Libre',
    position: [1.9, 1.9, 2.1],
    target: [-0.2, 1.05, -0.95],
    fov: 62,
  },
  doorway: {
    id: 'doorway',
    label: 'Entrada Video',
    position: [-1.85, 1.44, 3.35],
    target: [-0.2, 1.18, -1.65],
    fov: 62,
  },
  desk: {
    id: 'desk',
    label: 'Setup Gamer',
    position: [-0.3, 1.44, 0.85],
    target: [-2.52, 1.18, -0.12],
    fov: 60,
  },
  pc: {
    id: 'pc',
    label: 'PC Panorámico',
    position: [-1.25, 1.24, -0.55],
    target: [-2.38, 1.04, -1.28],
    fov: 46,
  },
  tv: {
    id: 'tv',
    label: 'TV 98" y Consolas',
    position: [0.94, 1.36, 0.1],
    target: [0.94, 1.24, 2.55],
    fov: 60,
  },
  bed: {
    id: 'bed',
    label: 'Cama y Clóset',
    position: [0.25, 1.46, 0.65],
    target: [0.35, 0.92, -2.35],
    fov: 66,
  },
  shelf: {
    id: 'shelf',
    label: 'Vitrina',
    position: [1.05, 1.24, 0.88],
    target: [2.62, 1.2, 2.4],
    fov: 60,
  },
  ceiling: {
    id: 'ceiling',
    label: 'Techo y Ventilador',
    position: [-0.2, 0.65, 1.15],
    target: [-0.15, 2.82, -0.35],
    fov: 68,
  },
  bathroom: {
    id: 'bathroom',
    label: 'Baño en Suite',
    position: [-0.35, 1.5, 3.58],
    target: [0.15, 1.12, 5.05],
    fov: 74,
  },
};

/**
 * Anclajes exactos en coordenadas del mundo para posicionar al personaje y sus cámaras
 * en 1ra/3ra persona alineados con silla (escritorio Mad Catz), cama King Size y mini sofá.
 */
export const AVATAR_ANCHORS = {
  chair: {
    origin: [-1.42, 0, -0.14] as readonly [number, number, number],
    seatTopY: 0.46,
    backrestZOffset: -0.18,
    baseRotationY: -Math.PI / 2 - 0.18,
    swivelDeltaY: 0.95,
    eyePosition: [-1.48, 1.12, -0.14] as readonly [number, number, number],
    eyeTarget: [-2.52, 1.12, -0.14] as readonly [number, number, number],
  },
  bed: {
    headPosition: [1.45, 0.48, -2.18] as readonly [number, number, number],
    hipPosition: [1.45, 0.44, -1.58] as readonly [number, number, number],
    feetPosition: [1.45, 0.44, -0.96] as readonly [number, number, number],
    facingRotationY: 0,
    eyePosition: [1.45, 0.72, -2.02] as readonly [number, number, number],
    eyeTarget: [0.94, 1.48, 2.55] as readonly [number, number, number],
  },
  sofa: {
    origin: [0.94, 0, 0.96] as readonly [number, number, number],
    seatTopY: 0.42,
    facingRotationY: 0,
    eyePosition: [0.94, 1.06, 0.94] as readonly [number, number, number],
    eyeTarget: [0.94, 1.44, 2.55] as readonly [number, number, number],
  },
} as const;

export const AVATAR_CAMERA_VIEWS: Record<
  Exclude<AvatarPose, 'none'>,
  Record<AvatarCameraView, Omit<CameraPresetConfig, 'id'>>
> = {
  seated: {
    'third-person': {
      label: 'Sentado en Silla (3ra Persona)',
      position: [-0.15, 1.44, 0.8],
      target: [-1.62, 0.96, -0.14],
      fov: 56,
    },
    'first-person': {
      label: 'Sentado en Silla (1ra Persona)',
      position: AVATAR_ANCHORS.chair.eyePosition,
      target: AVATAR_ANCHORS.chair.eyeTarget,
      fov: 58,
    },
  },
  lying: {
    'third-person': {
      label: 'Acostado en Cama (3ra Persona)',
      position: [-0.25, 1.46, -0.1],
      target: [1.45, 0.56, -1.55],
      fov: 56,
    },
    'first-person': {
      label: 'Acostado en Cama (1ra Persona)',
      position: AVATAR_ANCHORS.bed.eyePosition,
      target: AVATAR_ANCHORS.bed.eyeTarget,
      fov: 62,
    },
  },
  sofa: {
    'third-person': {
      label: 'Sentado en Sofá (3ra Persona)',
      position: [-0.45, 1.36, 1.78],
      target: [0.98, 0.82, 1.02],
      fov: 56,
    },
    'first-person': {
      label: 'Sentado en Sofá (1ra Persona)',
      position: AVATAR_ANCHORS.sofa.eyePosition,
      target: AVATAR_ANCHORS.sofa.eyeTarget,
      fov: 58,
    },
  },
};

export type InteractiveItemId =
  | 'nanoleaf'
  | 'starfield'
  | 'tv'
  | 'ps5'
  | 'retro-consoles'
  | 'lamps'
  | 'main-monitor'
  | 'vertical-monitor'
  | 'mini-monitor'
  | 'gaming-pc'
  | 'lamborghini'
  | 'keyboard-mouse'
  | 'headphones'
  | 'coca-cola'
  | 'gaming-chair'
  | 'loveseat'
  | 'ceiling-fan'
  | 'shelf-dragon'
  | 'shelf-goku'
  | 'shelf-ironman'
  | 'shelf-gundam'
  | 'shelf-boxes'
  | 'bed'
  | 'wardrobe'
  | 'snake-plant'
  | 'door'
  | 'mirror'
  | 'bathroom-door'
  | 'bathroom-vanity'
  | 'bathroom-mirror'
  | 'bathroom-shower'
  | 'bathroom-toilet';

export type ItemCategory = 'lighting' | 'gaming' | 'collectible' | 'furniture' | 'architecture';

export const ITEM_CATEGORY_LABELS: Record<ItemCategory, string> = {
  lighting: 'Iluminación',
  gaming: 'Equipo Gamer',
  collectible: 'Coleccionable',
  furniture: 'Mobiliario',
  architecture: 'Arquitectura',
};

export interface InteractiveItemMeta {
  id: InteractiveItemId;
  name: string;
  category: ItemCategory;
  description: string;
  specs?: readonly string[];
  cameraPreset: CameraPresetId;
  toggleKey?: RoomToggleKey;
  actionLabel?: string;
}

export type RoomToggleKey =
  | 'nanoleaf'
  | 'starfield'
  | 'ceilingStrips'
  | 'spotlights'
  | 'lamps'
  | 'pcRgb'
  | 'tvPower'
  | 'monitorsPower'
  | 'shelfLeds'
  | 'bedBacklight'
  | 'doorOpen'
  | 'chairSwivel'
  | 'bathroomDoorOpen'
  | 'bathroomLight'
  | 'bathroomMirrorLed'
  | 'showerWater'
  | 'faucetWater'
  | 'ceilingFanOn'
  | 'ceilingLampOn';

export const INTERACTIVE_ITEMS: Record<InteractiveItemId, InteractiveItemMeta> = {
  nanoleaf: {
    id: 'nanoleaf',
    name: "Paneles LED Nanoleaf 'M'",
    category: 'lighting',
    description:
      'Paneles triangulares LED modulares dispuestos en forma de una M audaz sobre la pared izquierda azul encima del escritorio amplio.',
    specs: ['18 Paneles Triangulares', 'Paleta Ámbar / Blanco Cálido', 'Clic para Cambiar Modo'],
    cameraPreset: 'desk',
    toggleKey: 'nanoleaf',
    actionLabel: 'Cambiar / Apagar Paneles',
  },
  starfield: {
    id: 'starfield',
    name: 'Techo Galaxia Empotrado',
    category: 'lighting',
    description:
      'Panel acústico de cielo nocturno estrellado sobre el clóset y la silla gamer, enmarcado por una cornisa LED cian brillante.',
    specs: ['Marco Difusor Cian', 'Estrellas Centelleantes', 'Cajón Empotrado'],
    cameraPreset: 'ceiling',
    toggleKey: 'starfield',
    actionLabel: 'Encender / Apagar Galaxia',
  },
  'ceiling-fan': {
    id: 'ceiling-fan',
    name: 'Ventilador de Techo con Lámpara LED',
    category: 'lighting',
    description:
      'Ventilador moderno de 5 aspas en negro mate con aro luminoso LED central en el techo del dormitorio para refrescar e iluminar toda la habitación.',
    specs: ['5 Aspas Negro Mate', 'Lámpara LED Central', 'Giro e Iluminación Independientes'],
    cameraPreset: 'ceiling',
    toggleKey: 'ceilingFanOn',
    actionLabel: 'Encender / Apagar Ventilador',
  },
  tv: {
    id: 'tv',
    name: 'TV Gamer 4K OLED de 98" frente a Cama y Sofá',
    category: 'gaming',
    description:
      'Pantalla gigante OLED de 98 pulgadas montada en la pared frente-derecha directamente frente a la cama King Size y al mini sofá con gameplay FPS de Champs Network.',
    specs: ['98" 4K 120Hz OLED (2.12m × 1.20m)', 'Champs Network FPS Selva', '38cm+ Libre a Vitrina'],
    cameraPreset: 'tv',
    toggleKey: 'tvPower',
    actionLabel: 'Encender / Apagar TV',
  },
  ps5: {
    id: 'ps5',
    name: 'PlayStation 5 y DualSense',
    category: 'gaming',
    description:
      'Consola PlayStation 5 en posición vertical acompañada de su control DualSense blanco y negro sobre el mueble extendido de TV.',
    specs: ['Consola SSD Personalizada', 'LED Azul en Espera', 'DualSense Inalámbrico'],
    cameraPreset: 'tv',
  },
  'retro-consoles': {
    id: 'retro-consoles',
    name: 'Colección PlayStation (PS1–PS4) y Nintendo',
    category: 'gaming',
    description:
      'Exhibición histórica completa en el mueble de TV junto a la PS5: PS4 Slim/Pro, PS3, PS2 vertical, PS1 gris clásico y consola híbrida Nintendo.',
    specs: ['PS4 • PS3 • PS2 • PS1', 'Consola Nintendo con Joy-Cons', 'Exhibición en Mueble TV'],
    cameraPreset: 'tv',
  },
  lamps: {
    id: 'lamps',
    name: 'Lámparas Cilíndricas Ámbar',
    category: 'lighting',
    description:
      'Par de lámparas cilíndricas esmeriladas en tono ámbar cálido que bañan con luz dorada el mueble multimedia.',
    specs: ['2700K Ámbar Cálido', 'Bases Oscuras Cepilladas', 'Par Sincronizado'],
    cameraPreset: 'tv',
    toggleKey: 'lamps',
    actionLabel: 'Encender / Apagar Lámparas',
  },
  'main-monitor': {
    id: 'main-monitor',
    name: 'Monitor Curvo Ultrawide 34"',
    category: 'gaming',
    description:
      'Monitor principal curvo de carreras montado sobre el escritorio amplio estilo Mad Catz / Rubius mostrando un superdeportivo blanco.',
    specs: ['3440×1440 Curvo OLED', 'Tasa de Refresco 180Hz', 'Brazo de Perfil Bajo'],
    cameraPreset: 'desk',
    toggleKey: 'monitorsPower',
    actionLabel: 'Encender / Apagar Monitores',
  },
  'vertical-monitor': {
    id: 'vertical-monitor',
    name: 'Monitor Vertical 24" (Discord)',
    category: 'gaming',
    description:
      'Pantalla secundaria en orientación vertical dedicada a canales de voz y chat del escuadrón en Discord.',
    specs: ['1080×1920 IPS Vertical', 'Interfaz Discord Oscura', 'Lateral del Escritorio'],
    cameraPreset: 'desk',
    toggleKey: 'monitorsPower',
    actionLabel: 'Encender / Apagar Monitores',
  },
  'mini-monitor': {
    id: 'mini-monitor',
    name: 'Mini Pantalla Ultrawide Inferior',
    category: 'gaming',
    description:
      'Sub-pantalla panorámica compacta ubicada bajo el monitor principal con arte neón cyberpunk.',
    specs: ['1920×515 Barra LCD', 'Arte Neón Cyberpunk', 'Soporte Inclinado'],
    cameraPreset: 'desk',
    toggleKey: 'monitorsPower',
    actionLabel: 'Encender / Apagar Monitores',
  },
  'gaming-pc': {
    id: 'gaming-pc',
    name: 'PC Gamer Panorámico RGB',
    category: 'gaming',
    description:
      'Gabinete blanco de cristal templado ubicado en el extremo derecho del escritorio de 2.90 m con 4 ventiladores arcoíris, bomba AIO y GPU RGB.',
    specs: ['3 Frontales + 1 Trasero RGB', 'Bomba Líquida AIO', 'Cristal Templado Blanco'],
    cameraPreset: 'pc',
    toggleKey: 'pcRgb',
    actionLabel: 'Encender / Apagar RGB del PC',
  },
  lamborghini: {
    id: 'lamborghini',
    name: 'Auto Deportivo a Escala Blanco',
    category: 'collectible',
    description:
      'Réplica detallada a escala de superdeportivo blanco mate y fibra de carbono exhibida sobre el gabinete del PC.',
    specs: ['Réplica Escala 1:18', 'Acabado Blanco / Carbono', 'Exhibición sobre PC'],
    cameraPreset: 'pc',
  },
  'keyboard-mouse': {
    id: 'keyboard-mouse',
    name: 'Teclado Mecánico 65% y Mouse RGB',
    category: 'gaming',
    description:
      'Teclado mecánico compacto 65% con iluminación RGB y mouse inalámbrico ultraligero sobre mousepad extendido con borde LED.',
    specs: ['Mecánico 65% Hot-Swap', 'Mousepad Perimetral RGB', 'Mouse Inalámbrico'],
    cameraPreset: 'desk',
  },
  headphones: {
    id: 'headphones',
    name: 'Audífonos Gamer Inalámbricos',
    category: 'gaming',
    description:
      'Auriculares circumaurales negros mate descansando sobre el escritorio amplio junto a la lata de Coca-Cola y la cajonera Alex.',
    specs: ['Almohadillas Memory Foam', 'Baja Latencia', 'Acabado Negro Mate'],
    cameraPreset: 'desk',
  },
  'coca-cola': {
    id: 'coca-cola',
    name: 'Lata de Coca-Cola Bien Fría',
    category: 'collectible',
    description:
      'Combustible clásico para sesiones nocturnas de gaming justo encima de la cajonera blanca de 4 cajones del escritorio Mad Catz.',
    specs: ['Lata Clásica 355 ml', 'Aluminio Refrigerado', 'Sobre Cajonera de 4 Cajones'],
    cameraPreset: 'desk',
  },
  'gaming-chair': {
    id: 'gaming-chair',
    name: 'Silla Gamer DOPEGAMINGSETUP',
    category: 'furniture',
    description:
      'Silla ergonómica tipo racing en blanco y gris claro con costuras negras, cojines lumbar/cervical y logotipo bordado frente al escritorio amplio.',
    specs: ['Bordado DOPEGAMINGSETUP', 'Base Giratoria 5 Ruedas', 'Clic para Girar'],
    cameraPreset: 'desk',
    toggleKey: 'chairSwivel',
    actionLabel: 'Girar Silla',
  },
  loveseat: {
    id: 'loveseat',
    name: 'Mini Sofá Pareja frente a la TV 98"',
    category: 'furniture',
    description:
      'Cómodo sillón loveseat tapizado en gris carbón con cojines decorativos sobre la alfombra central, centrado idealmente frente a la TV de 98".',
    specs: ['2 Plazas Compacto (1.56 m)', 'Tapizado Gris Carbón', 'Orientado hacia TV 98"'],
    cameraPreset: 'tv',
  },
  'shelf-dragon': {
    id: 'shelf-dragon',
    name: 'Figura Dragón Alado (Nivel 1)',
    category: 'collectible',
    description:
      'Dragón exhibido en el nivel superior de la vitrina curva frente-derecha con alas extendidas bajo luz LED cian.',
    specs: ['Nivel 1 (Superior)', 'Iluminación Cian', 'Estatua Coleccionable'],
    cameraPreset: 'shelf',
  },
  'shelf-goku': {
    id: 'shelf-goku',
    name: 'Figura de Goku (Nivel 2)',
    category: 'collectible',
    description:
      'Guerrero Saiyajin con cabello en punta y traje naranja-rojo iluminado en el segundo nivel de la vitrina.',
    specs: ['Nivel 2', 'Traje Naranja Clásico', 'Escala de Colección'],
    cameraPreset: 'shelf',
  },
  'shelf-ironman': {
    id: 'shelf-ironman',
    name: 'Figura Iron Man (Nivel 3)',
    category: 'collectible',
    description:
      'Armadura metálica roja y dorada con reactor arc luminoso en el pecho en el tercer estante.',
    specs: ['Nivel 3', 'Acabado Carmesí y Oro', 'Núcleo Arc Luminoso'],
    cameraPreset: 'shelf',
  },
  'shelf-gundam': {
    id: 'shelf-gundam',
    name: 'Modelo Mecha Gundam (Nivel 4)',
    category: 'collectible',
    description:
      'Mecha articulado blanco, azul cobalto y rojo exhibido en el cuarto nivel de la vitrina curva.',
    specs: ['Nivel 4', 'Armadura Blanco / Azul / Rojo', 'Cresta V-Fin'],
    cameraPreset: 'shelf',
  },
  'shelf-boxes': {
    id: 'shelf-boxes',
    name: 'Figuras en Caja (Nivel Inferior)',
    category: 'collectible',
    description:
      'Cajas coleccionables selladas apiladas bajo luz LED púrpura en el nivel inferior de la vitrina.',
    specs: ['Nivel 5 (Inferior)', 'Cajas con Ventana', 'Resplandor Púrpura'],
    cameraPreset: 'shelf',
  },
  bed: {
    id: 'bed',
    name: 'Cama King Size frente a TV 98"',
    category: 'furniture',
    description:
      'Cama King Size (2.00 m × 2.10 m) con cabecera apoyada en el panel oscuro de la pared del fondo, 3 tiras RGB escalonadas, piso de madera oscura y vista directa a la TV de 98".',
    specs: ['King Size (2.00 m × 2.10 m)', 'Tiras RGB Cian / Violeta / Magenta', 'Vista Directa a TV 98"'],
    cameraPreset: 'bed',
    toggleKey: 'bedBacklight',
    actionLabel: 'Alternar Luz de Cabecera',
  },
  wardrobe: {
    id: 'wardrobe',
    name: 'Clóset Blanco en Esquina Trasera',
    category: 'furniture',
    description:
      'Clóset de piso a techo apoyado al ras de la esquina trasera izquierda con puertas corredizas blanco mate, columna abierta de repisas y espacio amplio antes del escritorio.',
    specs: ['Esquina Trasera Izquierda', 'Columna Abierta Derecha', 'Acabado Blanco Mate'],
    cameraPreset: 'bed',
  },
  'snake-plant': {
    id: 'snake-plant',
    name: 'Lengua de Suegra en Maceta',
    category: 'furniture',
    description:
      'Sansevieria alta de hojas verticales verdes con bordes amarillo-dorado junto al espejo y las cortinas sobre el piso de madera oscura.',
    specs: ['Follaje Natural', 'Base de Madera 4 Patas', 'Pared Derecha'],
    cameraPreset: 'tv',
  },
  door: {
    id: 'door',
    name: 'Puerta Principal de Nogal',
    category: 'architecture',
    description:
      'Puerta principal en madera de nogal oscuro con bisagra izquierda para abrir limpiamente hacia la pared sin estorbar el escritorio ni el baño.',
    specs: ['Madera Nogal Oscuro', 'Bisagra Izquierda Libre', 'Clic para Abrir / Cerrar'],
    cameraPreset: 'doorway',
    toggleKey: 'doorOpen',
    actionLabel: 'Abrir / Cerrar Puerta',
  },
  mirror: {
    id: 'mirror',
    name: 'Espejo de Cuerpo Completo',
    category: 'architecture',
    description:
      'Espejo alto sin marco en la pared derecha que aporta profundidad y refleja el piso de madera oscura, el sofá y el setup gamer.',
    specs: ['Cristal Templado sin Marco', '2.22 m de Altura', 'Pared Derecha'],
    cameraPreset: 'overview',
  },
  'bathroom-door': {
    id: 'bathroom-door',
    name: 'Puerta del Baño en Suite',
    category: 'architecture',
    description:
      'Puerta interior con bisagra izquierda que abre hacia la pared vacía del baño amplio en suite (3.30 m × 3.40 m) sin chocar con el lavabo.',
    specs: ['Acceso Baño Amplio en Suite', 'Apertura sin Obstáculos', 'Clic para Abrir / Cerrar'],
    cameraPreset: 'bathroom',
    toggleKey: 'bathroomDoorOpen',
    actionLabel: 'Abrir / Cerrar Puerta del Baño',
  },
  'bathroom-vanity': {
    id: 'bathroom-vanity',
    name: 'Lavamanos Flotante Amplio',
    category: 'furniture',
    description:
      'Mueble flotante amplio del baño en suite (3.30 m × 3.40 m) ubicado libremente más allá del giro de puerta, con lavabo rectangular y agua animada.',
    specs: ['Cubierta Mármol Oscuro', 'Grifería Negra Mate', 'Flujo de Agua Interactivo'],
    cameraPreset: 'bathroom',
    toggleKey: 'faucetWater',
    actionLabel: 'Abrir / Cerrar Llave del Lavamanos',
  },
  'bathroom-mirror': {
    id: 'bathroom-mirror',
    name: 'Espejo de Baño con Aro LED',
    category: 'lighting',
    description:
      'Espejo amplio retroiluminado con halo LED sobre el lavamanos del baño en suite.',
    specs: ['Retroiluminación Perimetral', 'Luz de Cortesía', 'Encendido Independiente'],
    cameraPreset: 'bathroom',
    toggleKey: 'bathroomMirrorLed',
    actionLabel: 'Encender / Apagar Luz del Espejo',
  },
  'bathroom-shower': {
    id: 'bathroom-shower',
    name: 'Regadera Walk-in Amplia de Cristal',
    category: 'architecture',
    description:
      'Cabina espaciosa de ducha walk-in en el baño en suite con cristal templado, revestimiento piedra pizarra y regadera tipo lluvia activa.',
    specs: ['Cabina Amplia Walk-in', 'Regadera Tipo Lluvia', 'Agua Interactiva'],
    cameraPreset: 'bathroom',
    toggleKey: 'showerWater',
    actionLabel: 'Abrir / Cerrar Regadera',
  },
  'bathroom-toilet': {
    id: 'bathroom-toilet',
    name: 'Sanitario Moderno de Una Pieza',
    category: 'furniture',
    description:
      'Sanitario cerámico blanco minimalista instalado con amplio espacio en el baño en suite.',
    specs: ['Cerámica Blanca', 'Diseño Minimalista', 'Doble Descarga'],
    cameraPreset: 'bathroom',
  },
};

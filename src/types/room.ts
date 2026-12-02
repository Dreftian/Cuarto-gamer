export const ROOM_DIMENSIONS = {
  width: 4.7,
  depth: 5.3,
  height: 2.85,
  xMin: -2.35,
  xMax: 2.35,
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
 * Coordenadas delimitadoras sin solapamientos para las 5 secciones del proyecto (V5):
 * - Dormitorio principal: X:[-2.35, 2.35], Y:[0, 2.85], Z:[-2.65, 2.65].
 * - Pasillo de entrada: X:[-1.65, -0.50], Z:[2.65, 4.15].
 * - Baño en suite amplio: X:[-0.50, 2.35], Y:[0, 2.85], Z:[2.65, 5.95].
 */
export const ROOM_ZONES = {
  // 1. Acceso principal y pasillo exterior (cero colisión con el escritorio)
  doorway: makeZone(-1.55, 0, 2.59, -0.65, 2.18, 2.71),
  doorSwing: makeZone(-0.9, 0, 1.72, -0.55, 2.18, 2.65),
  hallway: makeZone(-1.65, 0, 2.65, -0.5, 2.85, 4.15),

  // 2. Baño en suite amplio (detrás de Z=2.65, desplazado a la izquierda: 2.85m × 3.30m)
  bathroom: makeZone(-0.5, 0, 2.65, 2.35, 2.85, 5.95),
  bathroomDoorway: makeZone(-0.45, 0, 2.59, 0.38, 2.18, 2.71),
  bathroomDoorSwing: makeZone(0.12, 0, 2.65, 0.45, 2.18, 3.55),
  bathroomVanity: makeZone(-0.48, 0, 3.05, 0.18, 0.9, 4.45),
  bathroomMirror: makeZone(-0.49, 1.05, 3.15, -0.42, 2.12, 4.35),
  bathroomToilet: makeZone(-0.48, 0, 4.95, 0.28, 0.84, 5.78),
  bathroomShower: makeZone(0.97, 0, 4.35, 2.33, 2.45, 5.93),

  // 3. Pared Izquierda (X=-2.35): Setup Gamer justo junto al clóset trasero (Z:[-2.05, 0.45])
  desk: makeZone(-2.33, 0, -2.05, -1.63, 2.2, 0.45),
  gamingPc: makeZone(-2.27, 0.76, -2.02, -1.75, 1.38, -1.6),
  chair: makeZone(-1.5, 0, -1.18, -0.74, 1.34, -0.46),
  deskFeaturePanel: makeZone(-2.345, 0.76, -1.62, -2.27, 1.56, 0.43),
  nanoleaf: makeZone(-2.345, 1.62, -1.15, -2.3, 2.42, -0.02),

  // 4. Pared del Fondo (Z=-2.65): Clóset en esquina izq -> Mesa de noche -> Cama doble
  wardrobe: makeZone(-2.33, 0, -2.63, -1.03, 2.42, -2.07),
  nightstand: makeZone(-0.88, 0, -2.62, -0.36, 0.56, -2.16),
  bed: makeZone(0.48, 0, -2.62, 2.02, 0.95, -0.62),

  // 5. Pared Derecha (X=+2.35) y Pared Frente-Derecha (Z=+2.65 frente a la cama)
  curtains: makeZone(2.2, 0, -2.6, 2.34, 2.84, 0.35),
  snakePlant: makeZone(1.9, 0, 0.55, 2.28, 1.18, 0.93),
  mirror: makeZone(2.3, 0.16, 1.05, 2.34, 2.38, 2.05),
  tvConsole: makeZone(0.48, 0, 2.18, 1.88, 0.54, 2.63),
  tvScreen: makeZone(0.56, 0.92, 2.52, 1.8, 2.04, 2.63),
  displayShelf: makeZone(1.9, 0.02, 2.18, 2.33, 2.38, 2.63),

  // Centro y techo
  rug: makeZone(-0.55, 0.002, -0.45, 1.35, 0.018, 1.15),
  starfieldPanel: makeZone(-1.85, 2.81, -1.85, 0.15, 2.9, 0.1),
} as const satisfies Record<string, ZoneBounds>;

export interface ContinuousStripSpec {
  id: 'cyan' | 'violet' | 'magenta';
  x: number;
  width: number;
  defaultColor: string;
}

/**
 * 3 canales LED RGB continuos sobre la pared del fondo (Z=-2.65) detrás de la cama
 * (de izquierda a derecha: cian, violeta, magenta) que giran 90° por el techo (Y=2.85)
 * hacia Z=+0.35.
 */
export const CONTINUOUS_RGB_STRIPS: readonly ContinuousStripSpec[] = [
  { id: 'cyan', x: 0.78, width: 0.045, defaultColor: '#00f0ff' },
  { id: 'violet', x: 1.25, width: 0.045, defaultColor: '#7c3aed' },
  { id: 'magenta', x: 1.72, width: 0.045, defaultColor: '#ff2d95' },
] as const;

export const CEILING_SPOTLIGHT_POSITIONS: readonly (readonly [number, number, number])[] = [
  [-1.55, 2.845, -2.3],
  [1.75, 2.845, -2.3],
  [-1.45, 2.845, 2.15],
  [1.75, 2.845, 2.15],
] as const;

export type LightingPreset =
  | 'video-default'
  | 'cyberpunk'
  | 'warm-cozy'
  | 'daylight'
  | 'rgb-party';

export type NanoleafMode = 'm-amber-white' | 'rainbow' | 'cyan-purple' | 'off';

export type AvatarPose = 'none' | 'seated' | 'lying';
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
    position: [-1.1, 1.44, 3.3],
    target: [0.1, 1.18, -1.8],
    fov: 58,
    durationSec: 3.6,
  },
  {
    label: 'Acceso al Cuarto',
    position: [-0.85, 1.42, 1.6],
    target: [-1.45, 1.22, -1.1],
    fov: 58,
    durationSec: 3.2,
  },
  {
    label: 'Escritorio y Setup Gamer',
    position: [-0.15, 1.42, 0.15],
    target: [-2.15, 1.18, -0.85],
    fov: 56,
    durationSec: 3.8,
  },
  {
    label: 'PC y Auto a Escala',
    position: [-0.95, 1.24, -1.02],
    target: [-2.0, 1.04, -1.81],
    fov: 46,
    durationSec: 3.4,
  },
  {
    label: "Nanoleaf 'M' y Techo Galaxia",
    position: [-0.35, 0.95, -0.15],
    target: [-1.25, 2.55, -0.85],
    fov: 64,
    durationSec: 3.6,
  },
  {
    label: 'Clóset y Mesa de Noche',
    position: [-0.45, 1.44, -0.25],
    target: [-1.1, 1.15, -2.35],
    fov: 58,
    durationSec: 3.4,
  },
  {
    label: 'Cama y Tiras RGB',
    position: [0.35, 1.46, 0.35],
    target: [1.25, 1.15, -2.25],
    fov: 60,
    durationSec: 3.8,
  },
  {
    label: 'Cortinas y Vitrina',
    position: [0.65, 1.34, 0.65],
    target: [2.1, 1.2, 2.35],
    fov: 56,
    durationSec: 3.6,
  },
  {
    label: 'TV 85" y PS5',
    position: [1.15, 1.38, 0.45],
    target: [1.18, 1.18, 2.55],
    fov: 54,
    durationSec: 3.6,
  },
  {
    label: 'Acceso al Baño en Suite',
    position: [-0.05, 1.48, 2.05],
    target: [0.55, 1.15, 4.35],
    fov: 62,
    durationSec: 3.2,
  },
  {
    label: 'Lavabo, Espejo LED y Regadera',
    position: [0.22, 1.5, 3.54],
    target: [0.72, 1.12, 4.95],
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
    position: [1.55, 1.85, 2.05],
    target: [-0.25, 1.05, -1.15],
    fov: 58,
  },
  doorway: {
    id: 'doorway',
    label: 'Entrada Video',
    position: [-1.1, 1.44, 3.3],
    target: [-0.2, 1.18, -1.8],
    fov: 58,
  },
  desk: {
    id: 'desk',
    label: 'Setup Gamer',
    position: [-0.15, 1.42, 0.3],
    target: [-2.15, 1.18, -0.82],
    fov: 56,
  },
  pc: {
    id: 'pc',
    label: 'PC Panorámico',
    position: [-0.95, 1.24, -1.05],
    target: [-2.0, 1.04, -1.81],
    fov: 44,
  },
  tv: {
    id: 'tv',
    label: 'TV y PS5',
    position: [1.18, 1.32, 0.45],
    target: [1.18, 1.18, 2.55],
    fov: 54,
  },
  bed: {
    id: 'bed',
    label: 'Cama y Clóset',
    position: [0.15, 1.44, 0.45],
    target: [0.15, 0.92, -2.35],
    fov: 62,
  },
  shelf: {
    id: 'shelf',
    label: 'Vitrina',
    position: [0.58, 1.24, 0.88],
    target: [2.12, 1.2, 2.4],
    fov: 60,
  },
  ceiling: {
    id: 'ceiling',
    label: 'Techo Galaxia',
    position: [-0.25, 0.65, 0.95],
    target: [0.05, 2.82, -1.15],
    fov: 66,
  },
  bathroom: {
    id: 'bathroom',
    label: 'Baño en Suite',
    position: [0.22, 1.5, 3.54],
    target: [0.72, 1.12, 4.95],
    fov: 74,
  },
};

/**
 * Anclajes exactos en coordenadas del mundo para posicionar al personaje y sus cámaras
 * en 1ra/3ra persona alineados con silla (pared izquierda) y cama (pared del fondo frente al TV).
 */
export const AVATAR_ANCHORS = {
  chair: {
    origin: [-1.12, 0, -0.82] as readonly [number, number, number],
    seatTopY: 0.46,
    backrestZOffset: -0.18,
    baseRotationY: -Math.PI / 2 - 0.18,
    swivelDeltaY: 0.95,
    eyePosition: [-1.18, 1.12, -0.82] as readonly [number, number, number],
    eyeTarget: [-2.18, 1.12, -0.82] as readonly [number, number, number],
  },
  bed: {
    headPosition: [1.25, 0.48, -2.18] as readonly [number, number, number],
    hipPosition: [1.25, 0.44, -1.58] as readonly [number, number, number],
    feetPosition: [1.25, 0.44, -0.96] as readonly [number, number, number],
    facingRotationY: 0,
    eyePosition: [1.25, 0.72, -2.02] as readonly [number, number, number],
    eyeTarget: [1.18, 1.38, 2.55] as readonly [number, number, number],
  },
} as const;

export const AVATAR_CAMERA_VIEWS: Record<
  Exclude<AvatarPose, 'none'>,
  Record<AvatarCameraView, Omit<CameraPresetConfig, 'id'>>
> = {
  seated: {
    'third-person': {
      label: 'Sentado (3ra Persona)',
      position: [0.12, 1.44, 0.12],
      target: [-1.35, 0.96, -0.82],
      fov: 56,
    },
    'first-person': {
      label: 'Sentado (1ra Persona)',
      position: AVATAR_ANCHORS.chair.eyePosition,
      target: AVATAR_ANCHORS.chair.eyeTarget,
      fov: 58,
    },
  },
  lying: {
    'third-person': {
      label: 'Acostado (3ra Persona)',
      position: [-0.25, 1.46, -0.15],
      target: [1.25, 0.56, -1.55],
      fov: 54,
    },
    'first-person': {
      label: 'Acostado (1ra Persona)',
      position: AVATAR_ANCHORS.bed.eyePosition,
      target: AVATAR_ANCHORS.bed.eyeTarget,
      fov: 62,
    },
  },
};

export type InteractiveItemId =
  | 'nanoleaf'
  | 'starfield'
  | 'tv'
  | 'ps5'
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
  | 'faucetWater';

export const INTERACTIVE_ITEMS: Record<InteractiveItemId, InteractiveItemMeta> = {
  nanoleaf: {
    id: 'nanoleaf',
    name: "Paneles LED Nanoleaf 'M'",
    category: 'lighting',
    description:
      'Paneles triangulares LED modulares dispuestos en forma de una M audaz sobre la pared izquierda azul encima del escritorio.',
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
      'Panel acústico de cielo nocturno estrellado sobre la zona gamer y central, enmarcado por una cornisa LED cian brillante.',
    specs: ['Marco Difusor Cian', 'Estrellas Centelleantes', 'Cajón Empotrado'],
    cameraPreset: 'ceiling',
    toggleKey: 'starfield',
    actionLabel: 'Encender / Apagar Galaxia',
  },
  tv: {
    id: 'tv',
    name: 'TV Gamer 4K de 85" frente a Cama',
    category: 'gaming',
    description:
      'Pantalla inteligente de bisel ultradelgado montada en la pared frente-derecha directamente frente a la cama con gameplay FPS de Champs Network.',
    specs: ['85" 4K 120Hz OLED', 'Champs Network FPS Selva', 'Frente a la Cama'],
    cameraPreset: 'tv',
    toggleKey: 'tvPower',
    actionLabel: 'Encender / Apagar TV',
  },
  ps5: {
    id: 'ps5',
    name: 'PlayStation 5 y DualSense',
    category: 'gaming',
    description:
      'Consola PlayStation 5 en posición vertical acompañada de su control DualSense blanco y negro sobre el mueble de TV.',
    specs: ['Consola SSD Personalizada', 'LED Azul en Espera', 'DualSense Inalámbrico'],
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
      'Monitor principal curvo de carreras mostrando un superdeportivo blanco acelerando en circuito de asfalto.',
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
      'Gabinete blanco de cristal templado ubicado en la esquina trasera del escritorio con 4 ventiladores arcoíris, bomba AIO y GPU RGB.',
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
      'Teclado mecánico compacto 65% con iluminación RGB y mouse inalámbrico ultraligero sobre mousepad con borde LED.',
    specs: ['Mecánico 65% Hot-Swap', 'Mousepad Perimetral RGB', 'Mouse Inalámbrico'],
    cameraPreset: 'desk',
  },
  headphones: {
    id: 'headphones',
    name: 'Audífonos Gamer Inalámbricos',
    category: 'gaming',
    description:
      'Auriculares circumaurales negros mate descansando junto a la lata de Coca-Cola sobre la cajonera blanca de 4 cajones.',
    specs: ['Almohadillas Memory Foam', 'Baja Latencia', 'Acabado Negro Mate'],
    cameraPreset: 'desk',
  },
  'coca-cola': {
    id: 'coca-cola',
    name: 'Lata de Coca-Cola Bien Fría',
    category: 'collectible',
    description:
      'Combustible clásico para sesiones nocturnas de gaming justo encima de la cajonera blanca de 4 cajones del escritorio.',
    specs: ['Lata Clásica 355 ml', 'Aluminio Refrigerado', 'Sobre Cajonera de 4 Cajones'],
    cameraPreset: 'desk',
  },
  'gaming-chair': {
    id: 'gaming-chair',
    name: 'Silla Gamer DOPEGAMINGSETUP',
    category: 'furniture',
    description:
      'Silla ergonómica tipo racing en blanco y gris claro con costuras negras, cojines lumbar/cervical y logotipo bordado frente al setup.',
    specs: ['Bordado DOPEGAMINGSETUP', 'Base Giratoria 5 Ruedas', 'Clic para Girar'],
    cameraPreset: 'desk',
    toggleKey: 'chairSwivel',
    actionLabel: 'Girar Silla',
  },
  'shelf-dragon': {
    id: 'shelf-dragon',
    name: 'Figura Dragón Alado (Nivel 1)',
    category: 'collectible',
    description:
      'Dragón exhibido en el nivel superior de la vitrina curva de la pared derecha con alas extendidas bajo luz LED cian.',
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
    name: 'Cama Doble con Vista hacia el Cuarto',
    category: 'furniture',
    description:
      'Cama plataforma doble con cabecera apoyada en el panel oscuro de la pared del fondo, tiras RGB cian/violeta/magenta, piso de madera oscura y manta satinada.',
    specs: ['Cabecera en Pared del Fondo', 'Tiras RGB Cian / Violeta / Magenta', 'Vista hacia el Cuarto'],
    cameraPreset: 'bed',
    toggleKey: 'bedBacklight',
    actionLabel: 'Alternar Luz de Cabecera',
  },
  wardrobe: {
    id: 'wardrobe',
    name: 'Clóset Blanco en Esquina Trasera',
    category: 'furniture',
    description:
      'Clóset de piso a techo apoyado en la esquina trasera izquierda junto al escritorio, con puertas corredizas blanco mate y columna abierta de repisas a su derecha.',
    specs: ['Esquina Trasera Izquierda', 'Columna Abierta Derecha', 'Acabado Blanco Mate'],
    cameraPreset: 'bed',
  },
  'snake-plant': {
    id: 'snake-plant',
    name: 'Lengua de Suegra en Maceta',
    category: 'furniture',
    description:
      'Sansevieria alta de hojas verticales verdes con bordes amarillo-dorado junto al mueble de TV y el espejo sobre el piso de madera oscura.',
    specs: ['Follaje Natural', 'Base de Madera 4 Patas', 'Pared Derecha'],
    cameraPreset: 'tv',
  },
  door: {
    id: 'door',
    name: 'Puerta Principal de Nogal',
    category: 'architecture',
    description:
      'Puerta principal en madera de nogal oscuro con doble moldura y manija de latón dorado al frente izquierdo con amplio espacio libre respecto al escritorio.',
    specs: ['Madera Nogal Oscuro', 'Herrajes en Latón', 'Clic para Abrir / Cerrar'],
    cameraPreset: 'doorway',
    toggleKey: 'doorOpen',
    actionLabel: 'Abrir / Cerrar Puerta',
  },
  mirror: {
    id: 'mirror',
    name: 'Espejo de Cuerpo Completo',
    category: 'architecture',
    description:
      'Espejo alto sin marco ubicado en el extremo frontal derecho que aporta profundidad y refleja el piso de madera oscura y el setup.',
    specs: ['Cristal Templado sin Marco', '2.22 m de Altura', 'Esquina Frente-Derecha'],
    cameraPreset: 'overview',
  },
  'bathroom-door': {
    id: 'bathroom-door',
    name: 'Puerta del Baño en Suite',
    category: 'architecture',
    description:
      'Puerta interior que conecta el dormitorio con el baño amplio en suite ubicado en la pared frontal central-derecha.',
    specs: ['Acceso Baño Amplio en Suite', 'Manija Satinada', 'Clic para Abrir / Cerrar'],
    cameraPreset: 'bathroom',
    toggleKey: 'bathroomDoorOpen',
    actionLabel: 'Abrir / Cerrar Puerta del Baño',
  },
  'bathroom-vanity': {
    id: 'bathroom-vanity',
    name: 'Lavamanos Flotante Amplio',
    category: 'furniture',
    description:
      'Mueble flotante amplio del baño en suite (2.85 m × 3.30 m) con cubierta de piedra oscura, lavabo rectangular y llave monomando con agua animada.',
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
      'Cabina espaciosa de ducha walk-in en el baño amplio en suite con cristal templado, revestimiento piedra pizarra y regadera tipo lluvia activa.',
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

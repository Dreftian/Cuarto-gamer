export const ROOM_DIMENSIONS = {
  width: 4.1,
  depth: 5.5,
  height: 2.85,
  xMin: -2.1,
  xMax: 2.0,
  zMin: -2.75,
  zMax: 2.75,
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
 * Coordenadas delimitadoras sin solapamientos para cada zona arquitectónica y de mobiliario.
 * Dormitorio principal: X:[-2.1, 2.0], Y:[0, 2.85], Z:[-2.75, 2.75].
 * Pasillo de entrada: X:[-1.72, -0.45], Z:[2.75, 4.25].
 * Baño en suite: X:[-0.05, 2.00], Y:[0, 2.85], Z:[2.75, 5.15].
 */
export const ROOM_ZONES = {
  // Dormitorio: Acceso principal y pasillo exterior
  doorway: makeZone(-1.62, 0, 2.69, -0.62, 2.18, 2.81),
  doorSwing: makeZone(-0.88, 0, 1.72, -0.5, 2.18, 2.75),
  hallway: makeZone(-1.72, 0, 2.75, -0.45, 2.85, 4.25),

  // Baño en suite (frente-derecha detrás de Z=2.75)
  bathroom: makeZone(-0.05, 0, 2.75, 2.0, 2.85, 5.15),
  bathroomDoorway: makeZone(0.55, 0, 2.69, 1.45, 2.18, 2.81),
  bathroomDoorSwing: makeZone(1.18, 0, 2.75, 1.52, 2.18, 3.67),
  bathroomVanity: makeZone(-0.03, 0, 3.0, 0.52, 0.9, 4.0),
  bathroomMirror: makeZone(-0.04, 1.05, 3.05, 0.02, 2.1, 3.95),
  bathroomToilet: makeZone(-0.03, 0, 4.25, 0.65, 0.82, 4.97),
  bathroomShower: makeZone(0.92, 0, 4.0, 1.98, 2.4, 5.13),

  // Elementos arquitectónicos del dormitorio
  curtains: makeZone(-2.08, 0, -2.73, 1.5, 2.84, -2.58),
  starfieldPanel: makeZone(-1.48, 2.81, 0.05, 1.25, 2.9, 2.3),
  nanoleaf: makeZone(-2.095, 1.62, 1.3, -2.05, 2.42, 2.38),
  deskFeaturePanel: makeZone(-2.095, 0.76, 0.98, -2.02, 1.56, 2.7),
  mirror: makeZone(1.95, 0.16, 1.12, 2.0, 2.38, 2.28),

  // Zona Setup Gamer (pared izquierda adelante: Alex en +Z junto a puerta, PC en -Z junto a clóset)
  desk: makeZone(-2.08, 0, 0.96, -1.36, 2.2, 2.72),
  gamingPc: makeZone(-2.02, 0.76, 0.98, -1.5, 1.38, 1.38),
  chair: makeZone(-1.24, 0, 1.12, -0.48, 1.34, 1.84),
  displayShelf: makeZone(1.52, 0.02, -2.73, 1.98, 2.38, -2.27),

  // Zona Descanso y Entretenimiento
  wardrobe: makeZone(-2.08, 0, -0.38, -1.52, 2.42, 0.92),
  nightstand: makeZone(-2.06, 0, -0.88, -1.62, 0.56, -0.42),
  bed: makeZone(-2.08, 0, -2.45, -0.1, 0.95, -0.9),
  rug: makeZone(-0.05, 0.002, -2.42, 1.4, 0.018, 0.35),
  tvConsole: makeZone(1.52, 0, -2.2, 1.98, 0.54, 0.42),
  tvScreen: makeZone(1.86, 0.92, -2.18, 1.98, 2.04, -0.42),
  snakePlant: makeZone(1.56, 0, 0.52, 1.94, 1.18, 0.92),
} as const satisfies Record<string, ZoneBounds>;

export interface ContinuousStripSpec {
  id: 'magenta' | 'violet' | 'cyan';
  z: number;
  width: number;
  defaultColor: string;
}

/**
 * 3 canales LED RGB continuos que suben por la pared izquierda de la cama (X=-2.1),
 * cruzan el techo (Y=2.85) y bajan por la pared derecha del TV (X=+2.0).
 */
export const CONTINUOUS_RGB_STRIPS: readonly ContinuousStripSpec[] = [
  { id: 'magenta', z: -2.02, width: 0.045, defaultColor: '#ff2d95' },
  { id: 'violet', z: -1.55, width: 0.045, defaultColor: '#7c3aed' },
  { id: 'cyan', z: -1.08, width: 0.045, defaultColor: '#00f0ff' },
] as const;

export const CEILING_SPOTLIGHT_POSITIONS: readonly (readonly [number, number, number])[] = [
  [-1.25, 2.845, 2.38],
  [1.48, 2.845, 2.08],
  [-1.35, 2.845, -2.32],
  [1.48, 2.845, -2.32],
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
    position: [1.3, 1.68, 2.45],
    target: [-0.35, 1.15, -0.85],
    fov: 56,
  },
  doorway: {
    id: 'doorway',
    label: 'Entrada Video',
    position: [-1.12, 1.34, 2.9],
    target: [0.06, 1.12, -1.8],
    fov: 66,
  },
  desk: {
    id: 'desk',
    label: 'Setup Gamer',
    position: [0.22, 1.46, 0.72],
    target: [-1.92, 1.24, 1.98],
    fov: 56,
  },
  pc: {
    id: 'pc',
    label: 'PC Panorámico',
    position: [-0.82, 1.28, 1.72],
    target: [-1.76, 1.05, 1.18],
    fov: 44,
  },
  tv: {
    id: 'tv',
    label: 'TV y PS5',
    position: [-0.35, 1.32, -0.95],
    target: [1.9, 1.2, -1.25],
    fov: 52,
  },
  bed: {
    id: 'bed',
    label: 'Cama y Clóset',
    position: [1.25, 1.4, -0.15],
    target: [-1.45, 0.85, -1.45],
    fov: 54,
  },
  shelf: {
    id: 'shelf',
    label: 'Vitrina',
    position: [0.1, 1.26, -1.05],
    target: [1.75, 1.2, -2.5],
    fov: 58,
  },
  ceiling: {
    id: 'ceiling',
    label: 'Techo Galaxia',
    position: [0.2, 0.65, 1.35],
    target: [-0.15, 2.82, 0.55],
    fov: 64,
  },
  bathroom: {
    id: 'bathroom',
    label: 'Baño en Suite',
    position: [1.02, 1.48, 2.5],
    target: [0.62, 1.18, 4.2],
    fov: 64,
  },
};

/**
 * Anclajes exactos en coordenadas del mundo derivados de GamingChair.tsx y BedArea.tsx
 * para posicionar al personaje y sus cámaras en 1ra/3ra persona sin solapamientos.
 */
export const AVATAR_ANCHORS = {
  chair: {
    origin: [-0.86, 0, 1.48] as readonly [number, number, number],
    seatTopY: 0.46,
    backrestZOffset: -0.18,
    baseRotationY: -Math.PI / 2 - 0.28,
    swivelDeltaY: 0.95,
    eyePosition: [-0.94, 1.12, 1.46] as readonly [number, number, number],
    eyeTarget: [-1.92, 1.12, 1.72] as readonly [number, number, number],
  },
  bed: {
    headPosition: [-1.64, 0.48, -1.675] as readonly [number, number, number],
    hipPosition: [-1.05, 0.44, -1.675] as readonly [number, number, number],
    feetPosition: [-0.42, 0.44, -1.675] as readonly [number, number, number],
    facingRotationY: Math.PI / 2,
    eyePosition: [-1.48, 0.72, -1.675] as readonly [number, number, number],
    eyeTarget: [1.9, 1.32, -1.25] as readonly [number, number, number],
  },
} as const;

export const AVATAR_CAMERA_VIEWS: Record<
  Exclude<AvatarPose, 'none'>,
  Record<AvatarCameraView, Omit<CameraPresetConfig, 'id'>>
> = {
  seated: {
    'third-person': {
      label: 'Sentado (3ra Persona)',
      position: [0.35, 1.48, 0.88],
      target: [-1.18, 0.96, 1.54],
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
      position: [0.75, 1.48, -0.2],
      target: [-1.15, 0.56, -1.675],
      fov: 52,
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
      'Paneles triangulares LED modulares dispuestos en forma de una M audaz sobre la pared azul encima del escritorio.',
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
      'Panel acústico de cielo nocturno estrellado enmarcado por una cornisa LED cian brillante en el techo.',
    specs: ['Marco Difusor Cian', 'Estrellas Centelleantes', 'Cajón Empotrado'],
    cameraPreset: 'ceiling',
    toggleKey: 'starfield',
    actionLabel: 'Encender / Apagar Galaxia',
  },
  tv: {
    id: 'tv',
    name: 'TV Gamer 4K de 85" en Pared',
    category: 'gaming',
    description:
      'Pantalla inteligente de bisel ultradelgado montada sobre paneles acústicos hexagonales 3D con gameplay FPS de Champs Network.',
    specs: ['85" 4K 120Hz OLED', 'Champs Network FPS Selva', 'Retroiluminación 3 Tiras RGB'],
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
    specs: ['1080×1920 IPS Vertical', 'Interfaz Discord Oscura', 'Lateral Izquierdo'],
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
      'Gabinete blanco de doble cámara con cristal templado panorámico, 4 ventiladores arcoíris, enfriamiento líquido AIO y GPU RGB.',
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
      'Auriculares circumaurales negros mate descansando junto a la lata de Coca-Cola en el extremo izquierdo del escritorio.',
    specs: ['Almohadillas Memory Foam', 'Baja Latencia', 'Acabado Negro Mate'],
    cameraPreset: 'desk',
  },
  'coca-cola': {
    id: 'coca-cola',
    name: 'Lata de Coca-Cola Bien Fría',
    category: 'collectible',
    description:
      'Combustible clásico para sesiones nocturnas de gaming justo en la esquina delantera del escritorio.',
    specs: ['Lata Clásica 355 ml', 'Aluminio Refrigerado', 'Esquina Frontal'],
    cameraPreset: 'desk',
  },
  'gaming-chair': {
    id: 'gaming-chair',
    name: 'Silla Gamer DOPEGAMINGSETUP',
    category: 'furniture',
    description:
      'Silla ergonómica tipo racing en blanco y gris claro con costuras negras, cojines lumbar/cervical y logotipo bordado.',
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
      'Dragón exhibido en el nivel superior de la vitrina curva con alas extendidas bajo luz LED cian.',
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
      'Mecha articulado blanco, azul cobalto y rojo exhibido en el cuarto nivel de la vitrina esquinera.',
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
    name: 'Cama Plataforma Tapizada',
    category: 'furniture',
    description:
      'Cama baja en tela gris carbón con respaldo acolchado, ropa de cama en capas, manta negra y luz trasera púrpura.',
    specs: ['Base Gris Carbón', 'Edredón y Manta Satinada', 'Luz Púrpura en Cabecera'],
    cameraPreset: 'bed',
    toggleKey: 'bedBacklight',
    actionLabel: 'Alternar Luz de Cabecera',
  },
  wardrobe: {
    id: 'wardrobe',
    name: 'Clóset Blanco y Repisas Abiertas',
    category: 'furniture',
    description:
      'Clóset de piso a techo con puertas corredizas blanco mate y columna lateral abierta con 7 compartimentos organizados.',
    specs: ['Puertas Corredizas', '7 Repisas Iluminadas', 'Acabado Blanco Mate'],
    cameraPreset: 'bed',
  },
  'snake-plant': {
    id: 'snake-plant',
    name: 'Lengua de Suegra en Maceta',
    category: 'furniture',
    description:
      'Sansevieria alta de hojas verticales verdes con bordes amarillo-dorado junto al mueble de TV.',
    specs: ['Follaje Natural', 'Maceta Oscura Mate', 'Esquina Frente-Derecha'],
    cameraPreset: 'tv',
  },
  door: {
    id: 'door',
    name: 'Puerta Principal de Nogal',
    category: 'architecture',
    description:
      'Puerta principal en madera de nogal oscuro con doble moldura y manija de latón dorado que abre hacia adentro.',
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
      'Espejo alto sin marco ubicado en la pared frente-derecha que aporta profundidad y refleja el setup gamer.',
    specs: ['Cristal Templado sin Marco', '2.22 m de Altura', 'Esquina Derecha'],
    cameraPreset: 'overview',
  },
  'bathroom-door': {
    id: 'bathroom-door',
    name: 'Puerta del Baño en Suite',
    category: 'architecture',
    description:
      'Puerta interior hacia el baño en suite ubicado en la pared frontal derecha del dormitorio.',
    specs: ['Acceso Baño en Suite', 'Manija Satinada', 'Clic para Abrir / Cerrar'],
    cameraPreset: 'bathroom',
    toggleKey: 'bathroomDoorOpen',
    actionLabel: 'Abrir / Cerrar Puerta del Baño',
  },
  'bathroom-vanity': {
    id: 'bathroom-vanity',
    name: 'Lavamanos Flotante con Grifería',
    category: 'furniture',
    description:
      'Mueble de baño moderno flotante con cubierta de piedra oscura, lavabo rectangular y llave monomando con flujo de agua.',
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
      'Espejo retroiluminado con halo LED cálido/frío sobre el lavamanos del baño en suite.',
    specs: ['Retroiluminación Perimetral', 'Luz de Cortesía', 'Encendido Independiente'],
    cameraPreset: 'bathroom',
    toggleKey: 'bathroomMirrorLed',
    actionLabel: 'Encender / Apagar Luz del Espejo',
  },
  'bathroom-shower': {
    id: 'bathroom-shower',
    name: 'Regadera con Cancel de Cristal',
    category: 'architecture',
    description:
      'Cabina de ducha walk-in con cristal templado transparente, revestimiento en piedra pizarra y regadera tipo lluvia activa.',
    specs: ['Cristal Templado', 'Regadera Tipo Lluvia', 'Agua Interactiva'],
    cameraPreset: 'bathroom',
    toggleKey: 'showerWater',
    actionLabel: 'Abrir / Cerrar Regadera',
  },
  'bathroom-toilet': {
    id: 'bathroom-toilet',
    name: 'Sanitario Moderno de Una Pieza',
    category: 'furniture',
    description:
      'Sanitario cerámico blanco de diseño minimalista instalado junto a la pared del baño en suite.',
    specs: ['Cerámica Blanca', 'Diseño Minimalista', 'Doble Descarga'],
    cameraPreset: 'bathroom',
  },
};

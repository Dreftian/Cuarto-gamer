import { create } from 'zustand';
import {
  VIDEO_TOUR_KEYFRAMES,
  type AvatarCameraView,
  type AvatarPose,
  type CameraPresetId,
  type InteractiveItemId,
  type LightingPreset,
  type NanoleafMode,
  type QualityMode,
  type RoomToggleKey,
} from '../types/room';

export type { QualityMode };

export interface LightingPresetProfile {
  label: string;
  description: string;
  ambientIntensity: number;
  ambientColor: string;
  spotlightIntensity: number;
  spotlightColor: string;
  stripColors: readonly [string, string, string]; // [magenta, violet, cyan]
  stripIntensity: number;
  nanoleaf: boolean;
  starfield: boolean;
  ceilingStrips: boolean;
  spotlights: boolean;
  lamps: boolean;
  pcRgb: boolean;
  shelfLeds: boolean;
  bedBacklight: boolean;
  bloomIntensity: number;
}

export const LIGHTING_PRESET_PROFILES: Record<LightingPreset, LightingPresetProfile> = {
  'video-default': {
    label: 'Original del Video',
    description:
      'Ambiente exacto de Cuarto.mp4: tiras cian/violeta/magenta, baño púrpura y Nanoleaf M ámbar.',
    ambientIntensity: 0.32,
    ambientColor: '#9d8cff',
    spotlightIntensity: 1.85,
    spotlightColor: '#f6f2ff',
    stripColors: ['#ff2d95', '#7c3aed', '#00f0ff'],
    stripIntensity: 2.2,
    nanoleaf: true,
    starfield: true,
    ceilingStrips: true,
    spotlights: true,
    lamps: true,
    pcRgb: true,
    shelfLeds: true,
    bedBacklight: true,
    bloomIntensity: 0.65,
  },
  cyberpunk: {
    label: 'Cyberpunk Neón',
    description: 'Alto contraste en magenta neón y cian eléctrico sin focos de techo.',
    ambientIntensity: 0.22,
    ambientColor: '#6d28d9',
    spotlightIntensity: 0.65,
    spotlightColor: '#c4b5fd',
    stripColors: ['#ff007f', '#9333ea', '#00ffff'],
    stripIntensity: 3.1,
    nanoleaf: true,
    starfield: true,
    ceilingStrips: true,
    spotlights: false,
    lamps: true,
    pcRgb: true,
    shelfLeds: true,
    bedBacklight: true,
    bloomIntensity: 0.95,
  },
  'warm-cozy': {
    label: 'Cálido Acogedor',
    description: 'Ámbar dorado suave en el Nanoleaf, lámparas de mesa y focos cálidos.',
    ambientIntensity: 0.28,
    ambientColor: '#ffbe86',
    spotlightIntensity: 1.15,
    spotlightColor: '#ffdcb4',
    stripColors: ['#ff6b35', '#f59e0b', '#fbbf24'],
    stripIntensity: 1.45,
    nanoleaf: true,
    starfield: false,
    ceilingStrips: true,
    spotlights: true,
    lamps: true,
    pcRgb: true,
    shelfLeds: true,
    bedBacklight: false,
    bloomIntensity: 0.5,
  },
  daylight: {
    label: 'Luz de Día',
    description: 'Iluminación neutra brillante de estudio para apreciar materiales y detalles.',
    ambientIntensity: 0.95,
    ambientColor: '#f5f8ff',
    spotlightIntensity: 2.8,
    spotlightColor: '#ffffff',
    stripColors: ['#e0f2fe', '#ede9fe', '#cffafe'],
    stripIntensity: 0.75,
    nanoleaf: true,
    starfield: true,
    ceilingStrips: true,
    spotlights: true,
    lamps: false,
    pcRgb: true,
    shelfLeds: true,
    bedBacklight: true,
    bloomIntensity: 0.28,
  },
  'rgb-party': {
    label: 'Fiesta RGB',
    description: 'Ciclo animado de espectro RGB completo en tiras, PC y Nanoleaf.',
    ambientIntensity: 0.26,
    ambientColor: '#a855f7',
    spotlightIntensity: 0.85,
    spotlightColor: '#e9d5ff',
    stripColors: ['#ff2d95', '#7c3aed', '#00f0ff'],
    stripIntensity: 2.9,
    nanoleaf: true,
    starfield: true,
    ceilingStrips: true,
    spotlights: false,
    lamps: true,
    pcRgb: true,
    shelfLeds: true,
    bedBacklight: true,
    bloomIntensity: 0.9,
  },
};

export interface RoomState {
  lightingPreset: LightingPreset;
  nanoleaf: boolean;
  nanoleafMode: NanoleafMode;
  starfield: boolean;
  ceilingStrips: boolean;
  spotlights: boolean;
  lamps: boolean;
  pcRgb: boolean;
  tvPower: boolean;
  monitorsPower: boolean;
  shelfLeds: boolean;
  bedBacklight: boolean;
  doorOpen: boolean;
  chairSwivel: boolean;
  bathroomDoorOpen: boolean;
  bathroomLight: boolean;
  bathroomMirrorLed: boolean;
  showerWater: boolean;
  faucetWater: boolean;
  ceilingFanOn: boolean;
  ceilingLampOn: boolean;
  avatarPose: AvatarPose;
  avatarCameraView: AvatarCameraView;
  selectedItem: InteractiveItemId | null;
  hoveredItem: InteractiveItemId | null;
  activeCameraPreset: CameraPresetId;
  walkMode: boolean;
  rgbHueShift: number;
  qualityMode: QualityMode;
  videoTourActive: boolean;
  videoTourPaused: boolean;
  videoTourLabel: string;

  // Acciones
  setLightingPreset: (preset: LightingPreset) => void;
  toggle: (key: RoomToggleKey) => void;
  setToggle: (key: RoomToggleKey, value: boolean) => void;
  cycleNanoleaf: () => void;
  setAvatarPose: (pose: AvatarPose, view?: AvatarCameraView) => void;
  toggleAvatarView: () => void;
  selectItem: (id: InteractiveItemId | null) => void;
  hoverItem: (id: InteractiveItemId | null) => void;
  setCameraPreset: (preset: CameraPresetId) => void;
  setWalkMode: (enabled: boolean) => void;
  setRgbHueShift: (shift: number) => void;
  setQualityMode: (mode: QualityMode) => void;
  startVideoTour: () => void;
  stopVideoTour: () => void;
  toggleVideoTourPause: () => void;
  setVideoTourLabel: (label: string) => void;
  resetDefaults: () => void;
}

const DEFAULT_STATE = {
  lightingPreset: 'video-default' as LightingPreset,
  nanoleaf: true,
  nanoleafMode: 'm-amber-white' as NanoleafMode,
  starfield: true,
  ceilingStrips: true,
  spotlights: true,
  lamps: true,
  pcRgb: true,
  tvPower: true,
  monitorsPower: true,
  shelfLeds: true,
  bedBacklight: true,
  doorOpen: true,
  chairSwivel: false,
  bathroomDoorOpen: true,
  bathroomLight: true,
  bathroomMirrorLed: true,
  showerWater: false,
  faucetWater: false,
  ceilingFanOn: true,
  ceilingLampOn: true,
  avatarPose: 'none' as AvatarPose,
  avatarCameraView: 'third-person' as AvatarCameraView,
  selectedItem: null as InteractiveItemId | null,
  hoveredItem: null as InteractiveItemId | null,
  activeCameraPreset: 'overview' as CameraPresetId,
  walkMode: false,
  rgbHueShift: 0,
  qualityMode: 'auto' as QualityMode,
  videoTourActive: false,
  videoTourPaused: false,
  videoTourLabel: VIDEO_TOUR_KEYFRAMES[0].label,
};

const NANOLEAF_CYCLE: readonly NanoleafMode[] = [
  'm-amber-white',
  'rainbow',
  'cyan-purple',
  'off',
];

export const useRoomStore = create<RoomState>((set) => ({
  ...DEFAULT_STATE,

  setLightingPreset: (preset) => {
    const profile = LIGHTING_PRESET_PROFILES[preset];
    set({
      lightingPreset: preset,
      nanoleaf: profile.nanoleaf,
      nanoleafMode:
        preset === 'cyberpunk'
          ? 'cyan-purple'
          : preset === 'rgb-party'
            ? 'rainbow'
            : 'm-amber-white',
      starfield: profile.starfield,
      ceilingStrips: profile.ceilingStrips,
      spotlights: profile.spotlights,
      lamps: profile.lamps,
      pcRgb: profile.pcRgb,
      shelfLeds: profile.shelfLeds,
      bedBacklight: profile.bedBacklight,
    });
  },

  toggle: (key) =>
    set((state) => {
      const next = !state[key];
      if (key === 'nanoleaf') {
        return {
          nanoleaf: next,
          nanoleafMode: next
            ? state.nanoleafMode === 'off'
              ? 'm-amber-white'
              : state.nanoleafMode
            : 'off',
        };
      }
      return { [key]: next } as Partial<RoomState>;
    }),

  setToggle: (key, value) =>
    set((state) => {
      if (key === 'nanoleaf') {
        return {
          nanoleaf: value,
          nanoleafMode: value
            ? state.nanoleafMode === 'off'
              ? 'm-amber-white'
              : state.nanoleafMode
            : 'off',
        };
      }
      return { [key]: value } as Partial<RoomState>;
    }),

  cycleNanoleaf: () =>
    set((state) => {
      const currentIdx = NANOLEAF_CYCLE.indexOf(state.nanoleafMode);
      const nextMode = NANOLEAF_CYCLE[(currentIdx + 1) % NANOLEAF_CYCLE.length];
      return {
        nanoleafMode: nextMode,
        nanoleaf: nextMode !== 'off',
      };
    }),

  setAvatarPose: (pose, view) =>
    set((state) => ({
      avatarPose: pose,
      avatarCameraView: view ?? state.avatarCameraView,
      walkMode: pose === 'none' ? state.walkMode : false,
      videoTourActive: pose === 'none' ? state.videoTourActive : false,
      chairSwivel: pose === 'seated' ? false : state.chairSwivel,
    })),

  toggleAvatarView: () =>
    set((state) => ({
      avatarCameraView: state.avatarCameraView === 'third-person' ? 'first-person' : 'third-person',
      walkMode: false,
      videoTourActive: false,
    })),

  selectItem: (id) => set({ selectedItem: id }),
  hoverItem: (id) => set({ hoveredItem: id }),
  setCameraPreset: (preset) =>
    set({ activeCameraPreset: preset, walkMode: false, videoTourActive: false }),
  setWalkMode: (enabled) =>
    set((state) => ({
      walkMode: enabled,
      avatarPose: enabled ? 'none' : state.avatarPose,
      videoTourActive: enabled ? false : state.videoTourActive,
    })),
  setRgbHueShift: (shift) => set({ rgbHueShift: ((shift % 360) + 360) % 360 }),
  setQualityMode: (mode) => set({ qualityMode: mode }),
  startVideoTour: () =>
    set({
      videoTourActive: true,
      videoTourPaused: false,
      videoTourLabel: VIDEO_TOUR_KEYFRAMES[0].label,
      walkMode: false,
      avatarPose: 'none',
      activeCameraPreset: 'overview',
      doorOpen: true,
      bathroomDoorOpen: true,
    }),
  stopVideoTour: () => set({ videoTourActive: false, videoTourPaused: false }),
  toggleVideoTourPause: () =>
    set((state) => ({ videoTourPaused: !state.videoTourPaused })),
  setVideoTourLabel: (label) => set({ videoTourLabel: label }),
  resetDefaults: () => set({ ...DEFAULT_STATE }),
}));

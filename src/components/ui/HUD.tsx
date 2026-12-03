import { useEffect, useState } from 'react';
import {
  Armchair,
  Bath,
  BedDouble,
  Camera,
  ChevronRight,
  Cpu,
  DoorOpen,
  Droplets,
  Eye,
  EyeOff,
  Fan,
  Film,
  Footprints,
  Gauge,
  HelpCircle,
  Lamp,
  Lightbulb,
  Monitor,
  Palette,
  Pause,
  Play,
  RotateCcw,
  ShowerHead,
  Sliders,
  Sofa,
  Sparkles,
  Square,
  Tv,
  User,
  X,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
  INTERACTIVE_ITEMS,
  type CameraPresetId,
  type LightingPreset,
  type NanoleafMode,
  type QualityMode,
  type RoomToggleKey,
} from '../../types/room';
import { LIGHTING_PRESET_PROFILES, useRoomStore } from '../../state/roomStore';
import { RECENTER_CAMERA_EVENT, RESTART_VIDEO_TOUR_EVENT } from '../scene/CameraRig';
import { MobileControls } from './MobileControls';

const CAMERA_ORDER: readonly CameraPresetId[] = [
  'doorway',
  'desk',
  'pc',
  'tv',
  'bed',
  'shelf',
  'ceiling',
  'bathroom',
  'overview',
];

const LIGHTING_ORDER: readonly LightingPreset[] = [
  'video-default',
  'cyberpunk',
  'warm-cozy',
  'daylight',
  'rgb-party',
];

const LIGHTING_SWATCHES: Record<LightingPreset, readonly [string, string, string]> = {
  'video-default': ['#00f0ff', '#7c3aed', '#ff8c24'],
  cyberpunk: ['#ff007f', '#9333ea', '#00ffff'],
  'warm-cozy': ['#ff6b35', '#f59e0b', '#ffdcb4'],
  daylight: ['#e0f2fe', '#f8fafc', '#cbd5e1'],
  'rgb-party': ['#ff2d95', '#00f0ff', '#22c55e'],
};

const QUALITY_OPTIONS: readonly { id: QualityMode; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'high', label: 'Alta' },
  { id: 'performance', label: 'Fluida' },
];

interface ToggleItemConfig {
  key: RoomToggleKey;
  label: string;
  icon: typeof Lightbulb;
  accent: string;
}

const ROOM_TOGGLE_CONTROLS: readonly ToggleItemConfig[] = [
  { key: 'nanoleaf', label: 'Nanoleaf M', icon: Sparkles, accent: 'text-amber-400' },
  { key: 'starfield', label: 'Techo Galaxia', icon: Sparkles, accent: 'text-cyan-400' },
  { key: 'ceilingStrips', label: 'Tiras RGB', icon: Lightbulb, accent: 'text-fuchsia-400' },
  { key: 'spotlights', label: 'Focos Techo', icon: Lightbulb, accent: 'text-violet-300' },
  { key: 'lamps', label: 'Lámparas Ámbar', icon: Lamp, accent: 'text-amber-300' },
  { key: 'pcRgb', label: 'RGB del PC', icon: Cpu, accent: 'text-cyan-300' },
  { key: 'tvPower', label: 'Pantalla TV', icon: Tv, accent: 'text-emerald-400' },
  { key: 'monitorsPower', label: 'Monitores', icon: Monitor, accent: 'text-sky-400' },
  { key: 'shelfLeds', label: 'LEDs Vitrina', icon: Sparkles, accent: 'text-purple-400' },
  { key: 'bedBacklight', label: 'Luz Cabecera', icon: Lightbulb, accent: 'text-violet-400' },
  { key: 'ceilingFanOn', label: 'Ventilador Techo', icon: Fan, accent: 'text-cyan-300' },
  { key: 'ceilingLampOn', label: 'Lámpara Techo', icon: Lightbulb, accent: 'text-amber-200' },
  { key: 'doorOpen', label: 'Puerta Entrada', icon: DoorOpen, accent: 'text-orange-300' },
];

const BATHROOM_TOGGLE_CONTROLS: readonly ToggleItemConfig[] = [
  { key: 'bathroomDoorOpen', label: 'Puerta Baño', icon: DoorOpen, accent: 'text-cyan-300' },
  { key: 'bathroomLight', label: 'Luz Baño', icon: Lightbulb, accent: 'text-amber-200' },
  { key: 'bathroomMirrorLed', label: 'Espejo LED', icon: Sparkles, accent: 'text-cyan-300' },
  { key: 'showerWater', label: 'Regadera', icon: ShowerHead, accent: 'text-sky-400' },
  { key: 'faucetWater', label: 'Llave Lavabo', icon: Droplets, accent: 'text-sky-300' },
];

const NANOLEAF_LABELS: Record<NanoleafMode, string> = {
  'm-amber-white': 'Ámbar M',
  rainbow: 'Arcoíris',
  'cyan-purple': 'Cian-Púrpura',
  off: 'Apagado',
};

export function HUD() {
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );
  const [helpOpen, setHelpOpen] = useState(false);

  const state = useRoomStore();
  const {
    lightingPreset,
    nanoleafMode,
    activeCameraPreset,
    walkMode,
    avatarPose,
    avatarCameraView,
    qualityMode,
    videoTourActive,
    videoTourPaused,
    videoTourLabel,
    rgbHueShift,
    hoveredItem,
    selectedItem,
    setLightingPreset,
    toggle,
    cycleNanoleaf,
    setAvatarPose,
    toggleAvatarView,
    setCameraPreset,
    setWalkMode,
    setRgbHueShift,
    setQualityMode,
    startVideoTour,
    stopVideoTour,
    toggleVideoTourPause,
    selectItem,
    resetDefaults,
  } = state;

  const handleSelectCamera = (preset: CameraPresetId) => {
    setCameraPreset(preset);
    window.dispatchEvent(new CustomEvent(RECENTER_CAMERA_EVENT));
  };

  const handleRestartVideo = () => {
    window.dispatchEvent(new CustomEvent(RESTART_VIDEO_TOUR_EVENT));
  };

  // Atajos de teclado globales
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      ) {
        return;
      }

      const key = e.key.toLowerCase();

      if (key >= '1' && key <= '9') {
        const idx = Number(key) - 1;
        const preset = CAMERA_ORDER[idx];
        if (preset) {
          e.preventDefault();
          handleSelectCamera(preset);
        }
        return;
      }

      if (key === 'f') {
        e.preventDefault();
        setWalkMode(!useRoomStore.getState().walkMode);
      } else if (key === 'r') {
        e.preventDefault();
        if (useRoomStore.getState().videoTourActive) {
          stopVideoTour();
        } else {
          startVideoTour();
        }
      } else if (key === 'h') {
        e.preventDefault();
        setHudCollapsed((prev) => !prev);
      } else if (key === 'o') {
        e.preventDefault();
        toggle('doorOpen');
      } else if (key === 'n') {
        e.preventDefault();
        cycleNanoleaf();
      } else if (key === 'l') {
        e.preventDefault();
        toggle('lamps');
      } else if (key === 't') {
        e.preventDefault();
        toggle('tvPower');
      } else if (key === 'v') {
        e.preventDefault();
        if (useRoomStore.getState().avatarPose !== 'none') {
          toggleAvatarView();
        }
      } else if (key === '?') {
        e.preventDefault();
        setHelpOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (useRoomStore.getState().selectedItem) {
          selectItem(null);
        } else if (useRoomStore.getState().videoTourActive) {
          stopVideoTour();
        } else if (useRoomStore.getState().walkMode) {
          setWalkMode(false);
        } else if (useRoomStore.getState().avatarPose !== 'none') {
          setAvatarPose('none');
        } else {
          setHelpOpen(false);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    cycleNanoleaf,
    selectItem,
    setAvatarPose,
    setWalkMode,
    startVideoTour,
    stopVideoTour,
    toggle,
    toggleAvatarView,
  ]);

  const hoveredMeta = hoveredItem ? INTERACTIVE_ITEMS[hoveredItem] : null;

  if (hudCollapsed) {
    return (
      <>
        <MobileControls />
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setHudCollapsed(false)}
              className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-white/15 bg-zinc-950/70 px-3.5 py-2 text-xs font-medium text-zinc-100 shadow-lg backdrop-blur-md transition hover:border-cyan-400/50 hover:bg-zinc-900/85"
              title="Mostrar interfaz (H)"
            >
              <Eye className="h-3.5 w-3.5 text-cyan-400" />
              <span>Mostrar interfaz</span>
              <kbd className="hidden rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-zinc-300 sm:inline">
                H
              </kbd>
            </button>
          </div>
          {hoveredMeta && selectedItem !== hoveredItem && (
            <div className="mx-auto rounded-full border border-white/15 bg-zinc-950/75 px-4 py-1.5 text-xs text-zinc-100 shadow-lg backdrop-blur-md">
              <span className="font-medium text-cyan-300">{hoveredMeta.name}</span>
              <span className="ml-2 text-zinc-400">· Toca para inspeccionar</span>
            </div>
          )}
        </div>
      </>
    );
  }

  return (
    <>
      <MobileControls />
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4">
        {/* Barra Superior */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          {/* Insignia principal */}
          <div className="pointer-events-auto flex shrink-0 items-center gap-2 rounded-2xl border border-white/10 bg-zinc-950/68 px-2.5 py-1.5 shadow-xl backdrop-blur-md sm:px-3">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500/30 via-fuchsia-500/25 to-cyan-500/30 ring-1 ring-white/15">
              <span className="text-xs font-black tracking-tight text-amber-300 sm:text-sm">M</span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-xs font-bold tracking-wider text-white uppercase sm:text-sm">
                  Cuarto Gamer 3D
                </h1>
                <span className="hidden rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2 py-0.5 text-[10px] font-medium text-cyan-300 xl:inline-block">
                  {LIGHTING_PRESET_PROFILES[lightingPreset].label}
                </span>
              </div>
              <p className="hidden truncate text-[10px] tracking-widest text-zinc-400 uppercase 2xl:block">
                DOPEGAMINGSETUP · Toca cualquier objeto para inspeccionar
              </p>
            </div>
          </div>

          {/* Barra rápida de acciones, Modo Video y poses */}
          <div className="pointer-events-auto flex min-w-0 max-w-full flex-wrap items-center justify-end gap-1.5">
            {/* Botón Modo Video */}
            <button
              type="button"
              onClick={() => (videoTourActive ? stopVideoTour() : startVideoTour())}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold backdrop-blur-md transition sm:text-xs ${
                videoTourActive
                  ? 'border-fuchsia-400/70 bg-gradient-to-r from-fuchsia-600/35 to-cyan-500/30 text-white shadow-[0_0_20px_rgba(217,70,239,0.3)]'
                  : 'border-white/15 bg-zinc-950/68 text-zinc-100 hover:border-fuchsia-400/45 hover:bg-fuchsia-500/15'
              }`}
              title="Recorrido cinematográfico automático (R)"
            >
              <Film className={`h-3.5 w-3.5 ${videoTourActive ? 'text-fuchsia-300' : 'text-cyan-300'}`} />
              <span>{videoTourActive ? 'Salir de Video' : 'Modo Video'}</span>
            </button>

            {/* Botón Sentarse en silla */}
            <button
              type="button"
              onClick={() => setAvatarPose(avatarPose === 'seated' ? 'none' : 'seated')}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11px] font-medium backdrop-blur-md transition sm:px-2.5 sm:text-xs ${
                avatarPose === 'seated'
                  ? 'border-amber-400/60 bg-amber-500/20 text-amber-200 shadow-[0_0_16px_rgba(245,158,11,0.25)]'
                  : 'border-white/10 bg-zinc-950/68 text-zinc-200 hover:border-white/25 hover:bg-zinc-900/80'
              }`}
              title="Sentarse en silla gamer"
            >
              <Armchair className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {avatarPose === 'seated' ? 'Levantarse' : 'Sentarse en silla'}
              </span>
            </button>

            {/* Botón Sentarse en sofá */}
            <button
              type="button"
              onClick={() => setAvatarPose(avatarPose === 'sofa' ? 'none' : 'sofa')}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11px] font-medium backdrop-blur-md transition sm:px-2.5 sm:text-xs ${
                avatarPose === 'sofa'
                  ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200 shadow-[0_0_16px_rgba(0,240,255,0.25)]'
                  : 'border-white/10 bg-zinc-950/68 text-zinc-200 hover:border-white/25 hover:bg-zinc-900/80'
              }`}
              title="Sentarse en sofá frente a la TV"
            >
              <Sofa className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {avatarPose === 'sofa' ? 'Levantarse' : 'Sentarse en sofá'}
              </span>
            </button>

            {/* Botón Echarse en cama */}
            <button
              type="button"
              onClick={() => setAvatarPose(avatarPose === 'lying' ? 'none' : 'lying')}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11px] font-medium backdrop-blur-md transition sm:px-2.5 sm:text-xs ${
                avatarPose === 'lying'
                  ? 'border-fuchsia-400/60 bg-fuchsia-500/20 text-fuchsia-200 shadow-[0_0_16px_rgba(217,70,239,0.25)]'
                  : 'border-white/10 bg-zinc-950/68 text-zinc-200 hover:border-white/25 hover:bg-zinc-900/80'
              }`}
              title="Echarse en cama"
            >
              <BedDouble className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {avatarPose === 'lying' ? 'Levantarse' : 'Echarse en cama'}
              </span>
            </button>

            {/* Alternar 1ra / 3ra Persona */}
            {avatarPose !== 'none' && (
              <button
                type="button"
                onClick={toggleAvatarView}
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/55 bg-cyan-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-200 shadow-[0_0_16px_rgba(0,240,255,0.22)] backdrop-blur-md transition hover:bg-cyan-500/30 sm:text-xs"
                title="Cambiar entre 3ra y 1ra Persona (V)"
              >
                <User className="h-3.5 w-3.5" />
                <span>{avatarCameraView === 'first-person' ? '1ra Persona' : '3ra Persona'}</span>
              </button>
            )}

            {/* Modo Caminar / Órbita */}
            <button
              type="button"
              onClick={() => setWalkMode(!walkMode)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11px] font-medium backdrop-blur-md transition sm:px-2.5 sm:text-xs ${
                walkMode
                  ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200 shadow-[0_0_20px_rgba(0,240,255,0.22)]'
                  : 'border-white/10 bg-zinc-950/68 text-zinc-200 hover:border-white/25 hover:bg-zinc-900/80'
              }`}
              title="Alternar Modo Caminar (F)"
            >
              <Footprints className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{walkMode ? 'Modo Caminar' : 'Modo Órbita'}</span>
              <kbd className="hidden rounded bg-white/10 px-1 py-0.5 text-[10px] text-zinc-300 xl:inline">
                F
              </kbd>
            </button>

            {/* Controles */}
            <button
              type="button"
              onClick={() => setControlsOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11px] font-medium backdrop-blur-md transition sm:px-2.5 sm:text-xs ${
                controlsOpen
                  ? 'border-violet-400/50 bg-violet-500/20 text-violet-100'
                  : 'border-white/10 bg-zinc-950/68 text-zinc-200 hover:border-white/25 hover:bg-zinc-900/80'
              }`}
              title="Mostrar u ocultar controles"
            >
              <Sliders className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Controles</span>
            </button>

            <button
              type="button"
              onClick={() => setHelpOpen((v) => !v)}
              className={`inline-flex items-center justify-center rounded-xl border p-1.5 text-xs backdrop-blur-md transition ${
                helpOpen
                  ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                  : 'border-white/10 bg-zinc-950/68 text-zinc-300 hover:border-white/25 hover:text-white'
              }`}
              title="Ayuda y atajos (?)"
              aria-label="Ayuda"
            >
              <HelpCircle className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={resetDefaults}
              className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-zinc-950/68 p-1.5 text-xs text-zinc-300 backdrop-blur-md transition hover:border-white/25 hover:text-white"
              title="Reiniciar luces y vista"
              aria-label="Reiniciar"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setHudCollapsed(true)}
              className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-zinc-950/68 p-1.5 text-xs text-zinc-300 backdrop-blur-md transition hover:border-white/25 hover:text-white"
              title="Ocultar interfaz (H)"
              aria-label="Ocultar interfaz"
            >
              <EyeOff className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Zona Media: Avisos de Modo Video / Caminar, Atajos y Panel de Controles */}
        <div className="relative my-2 flex flex-1 items-start justify-end overflow-hidden">
          {/* Overlay cinematográfico de Modo Video */}
          {videoTourActive && (
            <div className="pointer-events-auto absolute top-0 left-1/2 flex max-w-[calc(100%-1rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-2xl border border-fuchsia-400/40 bg-zinc-950/82 px-3.5 py-2 text-xs text-white shadow-2xl backdrop-blur-xl">
              <span className="inline-flex items-center gap-1.5 font-semibold text-fuchsia-200">
                <span className="h-2 w-2 animate-pulse rounded-full bg-rose-500" />
                <span>Grabación 3D · {videoTourLabel}</span>
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={toggleVideoTourPause}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2 py-1 text-[11px] font-medium text-zinc-100 transition hover:bg-white/20"
                  title={videoTourPaused ? 'Reanudar recorrido' : 'Pausar recorrido'}
                >
                  {videoTourPaused ? (
                    <>
                      <Play className="h-3 w-3 text-cyan-300" />
                      <span>Reanudar</span>
                    </>
                  ) : (
                    <>
                      <Pause className="h-3 w-3 text-amber-300" />
                      <span>Pausar</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleRestartVideo}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2 py-1 text-[11px] font-medium text-zinc-100 transition hover:bg-white/20"
                  title="Reiniciar desde la entrada"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span className="hidden sm:inline">Reiniciar</span>
                </button>
                <button
                  type="button"
                  onClick={stopVideoTour}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-400/40 bg-rose-500/20 px-2 py-1 text-[11px] font-semibold text-rose-200 transition hover:bg-rose-500/30"
                  title="Salir del Modo Video (Esc)"
                >
                  <Square className="h-3 w-3" />
                  <span>Salir de Video</span>
                </button>
              </div>
            </div>
          )}

          {walkMode && !videoTourActive && (
            <div className="pointer-events-none absolute top-0 left-1/2 max-w-[calc(100%-1rem)] -translate-x-1/2 rounded-full border border-cyan-400/35 bg-zinc-950/78 px-3.5 py-1.5 text-center text-[11px] text-cyan-100 shadow-lg backdrop-blur-md sm:text-xs">
              <span className="font-semibold text-cyan-300">Modo Caminar:</span>{' '}
              <span className="hidden sm:inline">
                WASD o flechas para moverte · Arrastra para mirar · Shift para correr · Esc para salir
              </span>
              <span className="sm:hidden">Usa las flechas táctiles · Arrastra para mirar</span>
            </div>
          )}

          {!walkMode && !videoTourActive && avatarPose !== 'none' && avatarCameraView === 'first-person' && (
            <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 rounded-full border border-amber-400/35 bg-zinc-950/78 px-3.5 py-1.5 text-center text-[11px] text-amber-100 shadow-lg backdrop-blur-md sm:text-xs">
              <span className="font-semibold text-amber-300">
                {avatarPose === 'seated'
                  ? 'En silla'
                  : avatarPose === 'sofa'
                    ? 'En sofá'
                    : 'En cama'}{' '}
                (1ra Persona):
              </span>{' '}
              <span>Arrastra para mirar alrededor · Toca V para 3ra Persona</span>
            </div>
          )}

          {/* Popover de Atajos */}
          {helpOpen && (
            <div className="pointer-events-auto absolute top-0 left-0 z-30 w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-white/15 bg-zinc-950/88 p-3.5 text-xs text-zinc-200 shadow-2xl backdrop-blur-xl">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="font-semibold tracking-wide text-white uppercase">
                  Controles y Atajos
                </span>
                <button
                  type="button"
                  onClick={() => setHelpOpen(false)}
                  className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
                  aria-label="Cerrar ayuda"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="space-y-1.5 text-[11px]">
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-400">Rotar / Mover / Zoom</span>
                  <span className="text-right text-zinc-200">Arrastrar / Der. / Rueda</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-400">Inspeccionar Objeto</span>
                  <span className="text-right text-zinc-200">Clic o toque en escena</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-400">Vistas de Cámara</span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-cyan-300">1 – 9</kbd>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-400">Modo Video Automático</span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-fuchsia-300">R</kbd>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-400">Modo Caminar (WASD)</span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-cyan-300">F</kbd>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-400">1ra / 3ra Persona</span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-amber-300">V</kbd>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-400">Cambiar Nanoleaf M</span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-amber-300">N</kbd>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-400">Puerta / Lámparas / TV</span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-violet-300">O / L / T</kbd>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-400">Ocultar / Mostrar HUD</span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-zinc-200">H</kbd>
                </div>
              </div>
            </div>
          )}

          {/* Panel de Controles: Hoja inferior en móvil, barra lateral en tablet/escritorio */}
          {controlsOpen && (
            <aside className="pointer-events-auto fixed inset-x-2.5 bottom-16 z-30 flex max-h-[56vh] flex-col gap-3 overflow-y-auto rounded-2xl border border-white/12 bg-zinc-950/82 p-3.5 shadow-2xl backdrop-blur-xl md:static md:inset-auto md:max-h-full md:w-72 md:bg-zinc-950/70">
              {/* Selector de Calidad Gráfica */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-zinc-300 uppercase">
                    <Gauge className="h-3.5 w-3.5 text-cyan-400" />
                    Calidad Gráfica
                  </span>
                  <button
                    type="button"
                    onClick={() => setControlsOpen(false)}
                    className="rounded-md p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
                    title="Contraer panel"
                    aria-label="Cerrar controles"
                  >
                    <ChevronRight className="hidden h-3.5 w-3.5 md:block" />
                    <X className="h-3.5 w-3.5 md:hidden" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {QUALITY_OPTIONS.map((opt) => {
                    const active = qualityMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setQualityMode(opt.id)}
                        className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                          active
                            ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                            : 'border-white/5 bg-white/[0.03] text-zinc-400 hover:border-white/15 hover:text-zinc-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ambientes de Iluminación */}
              <div className="border-t border-white/10 pt-2.5">
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-zinc-300 uppercase">
                  <Palette className="h-3.5 w-3.5 text-violet-400" />
                  <span>Ambiente de Luz</span>
                </div>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 md:grid-cols-1">
                  {LIGHTING_ORDER.map((presetId) => {
                    const profile = LIGHTING_PRESET_PROFILES[presetId];
                    const active = lightingPreset === presetId;
                    const swatches = LIGHTING_SWATCHES[presetId];
                    return (
                      <button
                        key={presetId}
                        type="button"
                        onClick={() => setLightingPreset(presetId)}
                        className={`flex items-center justify-between rounded-xl border px-2.5 py-2 text-left text-xs transition md:py-1.5 ${
                          active
                            ? 'border-cyan-400/55 bg-gradient-to-r from-violet-500/20 to-cyan-500/15 text-white shadow-sm'
                            : 'border-white/5 bg-white/[0.03] text-zinc-300 hover:border-white/15 hover:bg-white/[0.07]'
                        }`}
                      >
                        <span className="font-medium">{profile.label}</span>
                        <span className="flex items-center gap-1">
                          {swatches.map((color, idx) => (
                            <span
                              key={idx}
                              className="h-2.5 w-2.5 rounded-full ring-1 ring-white/25"
                              style={{ backgroundColor: color }}
                            />
                          ))}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Matiz RGB */}
              <div className="border-t border-white/10 pt-2.5">
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <span className="font-semibold tracking-wider text-zinc-300 uppercase">
                    Matiz RGB
                  </span>
                  <button
                    type="button"
                    onClick={() => setRgbHueShift(0)}
                    className="text-[10px] font-medium text-cyan-300 hover:text-cyan-200"
                  >
                    {Math.round(rgbHueShift)}°{rgbHueShift !== 0 ? ' (Restablecer)' : ''}
                  </button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={360}
                  step={1}
                  value={rgbHueShift}
                  onChange={(e) => setRgbHueShift(Number(e.target.value))}
                  aria-label="Matiz RGB"
                  className="h-2.5 w-full cursor-pointer appearance-none rounded-full"
                  style={{
                    background:
                      'linear-gradient(90deg, #ff2d95 0%, #f59e0b 20%, #22c55e 40%, #00f0ff 60%, #7c3aed 80%, #ff2d95 100%)',
                  }}
                />
              </div>

              {/* Luces y Equipos del Dormitorio */}
              <div className="border-t border-white/10 pt-2.5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-semibold tracking-wider text-zinc-300 uppercase">
                    Luces y Equipos
                  </span>
                  <button
                    type="button"
                    onClick={cycleNanoleaf}
                    className="rounded-md border border-amber-400/35 bg-amber-400/10 px-2 py-0.5 text-[10px] font-medium text-amber-300 transition hover:bg-amber-400/20"
                    title="Cambiar modo Nanoleaf M (N)"
                  >
                    M: {NANOLEAF_LABELS[nanoleafMode]}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {ROOM_TOGGLE_CONTROLS.map(({ key, label, icon: Icon, accent }) => {
                    const enabled = state[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggle(key)}
                        className={`flex items-center gap-1.5 rounded-lg border px-2 py-2 text-[11px] font-medium transition md:py-1.5 ${
                          enabled
                            ? 'border-white/20 bg-white/10 text-white'
                            : 'border-white/5 bg-white/[0.02] text-zinc-500 hover:border-white/15 hover:text-zinc-300'
                        }`}
                      >
                        <Icon className={`h-3.5 w-3.5 shrink-0 ${enabled ? accent : 'text-zinc-500'}`} />
                        <span className="truncate">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Controles del Baño en Suite */}
              <div className="border-t border-white/10 pt-2.5">
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-zinc-300 uppercase">
                  <Bath className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Baño en Suite</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {BATHROOM_TOGGLE_CONTROLS.map(({ key, label, icon: Icon, accent }) => {
                    const enabled = state[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggle(key)}
                        className={`flex items-center gap-1.5 rounded-lg border px-2 py-2 text-[11px] font-medium transition md:py-1.5 ${
                          enabled
                            ? 'border-white/20 bg-white/10 text-white'
                            : 'border-white/5 bg-white/[0.02] text-zinc-500 hover:border-white/15 hover:text-zinc-300'
                        }`}
                      >
                        <Icon className={`h-3.5 w-3.5 shrink-0 ${enabled ? accent : 'text-zinc-500'}`} />
                        <span className="truncate">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </aside>
          )}
        </div>

        {/* Dock Inferior: Tooltip de Hover + Vistas de Cámara */}
        <div className="flex flex-col items-center gap-2 pb-[env(safe-area-inset-bottom)]">
          {hoveredMeta && selectedItem !== hoveredItem && (
            <div className="pointer-events-none rounded-full border border-cyan-400/30 bg-zinc-950/78 px-3.5 py-1 text-xs text-zinc-100 shadow-lg backdrop-blur-md">
              <span className="font-semibold text-cyan-300">{hoveredMeta.name}</span>
              <span className="ml-2 text-zinc-400">· Clic para inspeccionar</span>
            </div>
          )}

          <div className="pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl border border-white/10 bg-zinc-950/72 p-1.5 shadow-2xl backdrop-blur-md">
            <span className="hidden items-center gap-1 px-2 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase md:inline-flex">
              <Camera className="h-3.5 w-3.5 text-cyan-400" />
              Vistas
            </span>
            {CAMERA_ORDER.map((presetId, idx) => {
              const preset = CAMERA_PRESETS[presetId];
              const isActive = !walkMode && !videoTourActive && activeCameraPreset === presetId;
              return (
                <button
                  key={presetId}
                  type="button"
                  onClick={() => handleSelectCamera(presetId)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition ${
                    isActive
                      ? 'bg-gradient-to-r from-violet-600/80 to-cyan-500/75 text-white shadow-[0_0_16px_rgba(0,240,255,0.28)]'
                      : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="text-[10px] opacity-60">{idx + 1}</span>
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}

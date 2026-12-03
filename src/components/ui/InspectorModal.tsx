import {
  Armchair,
  BedDouble,
  Camera,
  Cpu,
  Lightbulb,
  Power,
  Sofa,
  Sparkles,
  Tag,
  User,
  X,
} from 'lucide-react';
import {
  INTERACTIVE_ITEMS,
  ITEM_CATEGORY_LABELS,
  type ItemCategory,
  type NanoleafMode,
} from '../../types/room';
import { useRoomStore } from '../../state/roomStore';
import { RECENTER_CAMERA_EVENT } from '../scene/CameraRig';

const CATEGORY_BADGES: Record<
  ItemCategory,
  { colorClass: string; icon: typeof Sparkles }
> = {
  lighting: {
    colorClass: 'border-amber-400/40 bg-amber-400/15 text-amber-300',
    icon: Lightbulb,
  },
  gaming: {
    colorClass: 'border-cyan-400/40 bg-cyan-400/15 text-cyan-300',
    icon: Cpu,
  },
  collectible: {
    colorClass: 'border-fuchsia-400/40 bg-fuchsia-400/15 text-fuchsia-300',
    icon: Sparkles,
  },
  furniture: {
    colorClass: 'border-violet-400/40 bg-violet-400/15 text-violet-300',
    icon: Sofa,
  },
  architecture: {
    colorClass: 'border-emerald-400/40 bg-emerald-400/15 text-emerald-300',
    icon: Tag,
  },
};

const NANOLEAF_LABELS: Record<NanoleafMode, string> = {
  'm-amber-white': 'Ámbar M',
  rainbow: 'Arcoíris',
  'cyan-purple': 'Cian-Púrpura',
  off: 'Apagado',
};

export function InspectorModal() {
  const selectedItem = useRoomStore((s) => s.selectedItem);
  const nanoleafMode = useRoomStore((s) => s.nanoleafMode);
  const ceilingLampOn = useRoomStore((s) => s.ceilingLampOn);
  const avatarPose = useRoomStore((s) => s.avatarPose);
  const avatarCameraView = useRoomStore((s) => s.avatarCameraView);
  const selectItem = useRoomStore((s) => s.selectItem);
  const toggle = useRoomStore((s) => s.toggle);
  const cycleNanoleaf = useRoomStore((s) => s.cycleNanoleaf);
  const setAvatarPose = useRoomStore((s) => s.setAvatarPose);
  const toggleAvatarView = useRoomStore((s) => s.toggleAvatarView);
  const setCameraPreset = useRoomStore((s) => s.setCameraPreset);

  const toggleValue = useRoomStore((s) => {
    if (!s.selectedItem) return false;
    const key = INTERACTIVE_ITEMS[s.selectedItem].toggleKey;
    return key ? s[key] : false;
  });

  if (!selectedItem) return null;

  const meta = INTERACTIVE_ITEMS[selectedItem];
  const badge = CATEGORY_BADGES[meta.category];
  const BadgeIcon = badge.icon;

  const handleFocus = () => {
    setCameraPreset(meta.cameraPreset);
    window.dispatchEvent(new CustomEvent(RECENTER_CAMERA_EVENT));
  };

  const getToggleButtonLabel = () => {
    if (!meta.toggleKey) return '';
    if (meta.toggleKey === 'doorOpen' || meta.toggleKey === 'bathroomDoorOpen') {
      return toggleValue ? 'Cerrar puerta' : 'Abrir puerta';
    }
    if (meta.toggleKey === 'showerWater') {
      return toggleValue ? 'Cerrar regadera' : 'Abrir regadera';
    }
    if (meta.toggleKey === 'faucetWater') {
      return toggleValue ? 'Cerrar llave' : 'Abrir llave';
    }
    if (meta.toggleKey === 'chairSwivel') {
      return 'Girar silla';
    }
    if (meta.toggleKey === 'ceilingFanOn') {
      return toggleValue ? 'Apagar ventilador' : 'Encender ventilador';
    }
    if (meta.toggleKey === 'ceilingLampOn') {
      return toggleValue ? 'Apagar lámpara' : 'Encender lámpara';
    }
    return toggleValue ? 'Apagar' : 'Encender';
  };

  return (
    <div className="pointer-events-none fixed bottom-16 left-2.5 right-2.5 z-30 sm:bottom-20 sm:left-5 sm:right-auto sm:w-80">
      <div className="pointer-events-auto rounded-2xl border border-white/15 bg-zinc-950/86 p-4 text-zinc-100 shadow-[0_20px_60px_rgba(0,0,0,0.68)] backdrop-blur-xl">
        {/* Cabecera */}
        <div className="mb-2.5 flex items-start justify-between gap-2">
          <div>
            <span
              className={`mb-1.5 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase ${badge.colorClass}`}
            >
              <BadgeIcon className="h-3 w-3" />
              {ITEM_CATEGORY_LABELS[meta.category]}
            </span>
            <h2 className="text-sm font-bold leading-snug text-white">{meta.name}</h2>
          </div>
          <button
            type="button"
            onClick={() => selectItem(null)}
            className="rounded-lg p-1 text-zinc-400 transition hover:bg-white/10 hover:text-white"
            aria-label="Cerrar inspector"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Descripción */}
        <p className="mb-3 text-xs leading-relaxed text-zinc-300">{meta.description}</p>

        {/* Especificaciones */}
        {meta.specs && meta.specs.length > 0 && (
          <div className="mb-3.5 flex flex-wrap gap-1.5">
            {meta.specs.map((spec) => (
              <span
                key={spec}
                className="rounded-lg border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-zinc-300"
              >
                {spec}
              </span>
            ))}
          </div>
        )}

        {/* Acciones */}
        <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
          <button
            type="button"
            onClick={handleFocus}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25 sm:py-1.5"
          >
            <Camera className="h-3.5 w-3.5" />
            <span>Enfocar vista</span>
          </button>

          {meta.id === 'nanoleaf' ? (
            <button
              type="button"
              onClick={cycleNanoleaf}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-amber-400/45 bg-amber-500/20 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/30 sm:py-1.5"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Modo: {NANOLEAF_LABELS[nanoleafMode]}</span>
            </button>
          ) : (
            meta.toggleKey && (
              <button
                type="button"
                onClick={() => toggle(meta.toggleKey!)}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition sm:py-1.5 ${
                  toggleValue
                    ? 'border-emerald-400/45 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                    : 'border-white/15 bg-white/5 text-zinc-300 hover:bg-white/10'
                }`}
              >
                <Power className="h-3.5 w-3.5" />
                <span>{getToggleButtonLabel()}</span>
              </button>
            )
          )}

          {/* Control adicional de Lámpara Techo al inspeccionar el Ventilador */}
          {meta.id === 'ceiling-fan' && (
            <button
              type="button"
              onClick={() => toggle('ceilingLampOn')}
              className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition sm:py-1.5 ${
                ceilingLampOn
                  ? 'border-amber-400/50 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                  : 'border-white/15 bg-white/5 text-zinc-300 hover:bg-white/10'
              }`}
            >
              <Lightbulb className="h-3.5 w-3.5" />
              <span>{ceilingLampOn ? 'Apagar lámpara techo' : 'Encender lámpara techo'}</span>
            </button>
          )}

          {/* Acciones directas de postura para Silla Gamer, Sofá y Cama */}
          {meta.id === 'gaming-chair' && (
            <button
              type="button"
              onClick={() => setAvatarPose(avatarPose === 'seated' ? 'none' : 'seated')}
              className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition sm:py-1.5 ${
                avatarPose === 'seated'
                  ? 'border-amber-400/55 bg-amber-500/25 text-amber-200 hover:bg-amber-500/35'
                  : 'border-violet-400/45 bg-violet-500/20 text-violet-100 hover:bg-violet-500/30'
              }`}
            >
              <Armchair className="h-3.5 w-3.5" />
              <span>{avatarPose === 'seated' ? 'Levantarse de la silla' : 'Sentarse en silla'}</span>
            </button>
          )}

          {meta.id === 'loveseat' && (
            <button
              type="button"
              onClick={() => setAvatarPose(avatarPose === 'sofa' ? 'none' : 'sofa')}
              className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition sm:py-1.5 ${
                avatarPose === 'sofa'
                  ? 'border-cyan-400/55 bg-cyan-500/25 text-cyan-200 hover:bg-cyan-500/35'
                  : 'border-violet-400/45 bg-violet-500/20 text-violet-100 hover:bg-violet-500/30'
              }`}
            >
              <Sofa className="h-3.5 w-3.5" />
              <span>{avatarPose === 'sofa' ? 'Levantarse del sofá' : 'Sentarse en sofá'}</span>
            </button>
          )}

          {meta.id === 'bed' && (
            <button
              type="button"
              onClick={() => setAvatarPose(avatarPose === 'lying' ? 'none' : 'lying')}
              className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition sm:py-1.5 ${
                avatarPose === 'lying'
                  ? 'border-fuchsia-400/55 bg-fuchsia-500/25 text-fuchsia-200 hover:bg-fuchsia-500/35'
                  : 'border-violet-400/45 bg-violet-500/20 text-violet-100 hover:bg-violet-500/30'
              }`}
            >
              <BedDouble className="h-3.5 w-3.5" />
              <span>{avatarPose === 'lying' ? 'Levantarse de la cama' : 'Echarse en cama'}</span>
            </button>
          )}

          {((meta.id === 'gaming-chair' && avatarPose === 'seated') ||
            (meta.id === 'loveseat' && avatarPose === 'sofa') ||
            (meta.id === 'bed' && avatarPose === 'lying')) && (
            <button
              type="button"
              onClick={toggleAvatarView}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-cyan-400/45 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25 sm:py-1.5"
            >
              <User className="h-3.5 w-3.5" />
              <span>
                Cambiar a {avatarCameraView === 'first-person' ? '3ra Persona' : '1ra Persona'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

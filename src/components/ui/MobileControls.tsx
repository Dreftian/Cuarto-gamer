import { useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Zap } from 'lucide-react';
import { useRoomStore } from '../../state/roomStore';

/**
 * Estado mutable sin re-renders para el D-pad táctil de Modo Caminar.
 * CameraRig lee estos valores en cada frame dentro de useFrame.
 */
export const touchWalkInput = {
  forward: 0, // -1 (atrás) .. +1 (adelante)
  right: 0, // -1 (izquierda) .. +1 (derecha)
  sprint: false,
};

export function resetTouchWalkInput() {
  touchWalkInput.forward = 0;
  touchWalkInput.right = 0;
  touchWalkInput.sprint = false;
}

export function MobileControls() {
  const walkMode = useRoomStore((s) => s.walkMode);
  const [sprintActive, setSprintActive] = useState(false);

  if (!walkMode) return null;

  const bindDir = (axis: 'forward' | 'right', value: number) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      touchWalkInput[axis] = value;
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.stopPropagation();
      if (touchWalkInput[axis] === value) {
        touchWalkInput[axis] = 0;
      }
    },
    onPointerCancel: () => {
      if (touchWalkInput[axis] === value) {
        touchWalkInput[axis] = 0;
      }
    },
  });

  const toggleSprint = (e: React.PointerEvent) => {
    e.stopPropagation();
    const next = !sprintActive;
    setSprintActive(next);
    touchWalkInput.sprint = next;
  };

  return (
    <div
      className="pointer-events-auto fixed bottom-20 left-3 z-30 flex items-end gap-2 lg:hidden"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* D-pad táctil */}
      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-white/15 bg-zinc-950/75 p-2 shadow-2xl backdrop-blur-md">
        <div />
        <button
          type="button"
          aria-label="Avanzar"
          {...bindDir('forward', 1)}
          className="flex h-11 w-11 touch-none items-center justify-center rounded-xl border border-white/15 bg-white/10 text-cyan-200 active:scale-95 active:bg-cyan-500/35"
        >
          <ArrowUp className="h-5 w-5" />
        </button>
        <div />

        <button
          type="button"
          aria-label="Mover a la izquierda"
          {...bindDir('right', -1)}
          className="flex h-11 w-11 touch-none items-center justify-center rounded-xl border border-white/15 bg-white/10 text-cyan-200 active:scale-95 active:bg-cyan-500/35"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          aria-label="Retroceder"
          {...bindDir('forward', -1)}
          className="flex h-11 w-11 touch-none items-center justify-center rounded-xl border border-white/15 bg-white/10 text-cyan-200 active:scale-95 active:bg-cyan-500/35"
        >
          <ArrowDown className="h-5 w-5" />
        </button>
        <button
          type="button"
          aria-label="Mover a la derecha"
          {...bindDir('right', 1)}
          className="flex h-11 w-11 touch-none items-center justify-center rounded-xl border border-white/15 bg-white/10 text-cyan-200 active:scale-95 active:bg-cyan-500/35"
        >
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>

      {/* Botón correr */}
      <button
        type="button"
        aria-label="Correr"
        onPointerDown={toggleSprint}
        className={`flex h-11 touch-none items-center gap-1 rounded-xl border px-3 text-xs font-semibold backdrop-blur-md transition ${
          sprintActive
            ? 'border-amber-400/60 bg-amber-500/25 text-amber-200'
            : 'border-white/15 bg-zinc-950/75 text-zinc-300'
        }`}
      >
        <Zap className="h-4 w-4" />
        <span>Correr</span>
      </button>
    </div>
  );
}

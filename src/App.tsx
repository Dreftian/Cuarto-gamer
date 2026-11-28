import { Component, type ErrorInfo, type ReactNode } from 'react';
import { GamerRoomScene } from './components/scene/GamerRoomScene';
import { HUD } from './components/ui/HUD';
import { InspectorModal } from './components/ui/InspectorModal';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class SceneErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'Error en la escena WebGL' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Error en Cuarto Gamer 3D:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#06060a] p-6 text-center text-zinc-200">
          <div className="max-w-md rounded-2xl border border-rose-500/30 bg-zinc-950/90 p-6 shadow-2xl">
            <h2 className="mb-2 text-base font-bold text-rose-300">
              No se pudo cargar la escena 3D
            </h2>
            <p className="mb-4 text-xs text-zinc-400">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-4 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
            >
              Recargar experiencia
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default function App() {
  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#050509] select-none">
      <SceneErrorBoundary>
        <GamerRoomScene />
        <HUD />
        <InspectorModal />
      </SceneErrorBoundary>
    </main>
  );
}

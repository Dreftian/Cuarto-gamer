import { Suspense, useEffect, useState } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { CAMERA_PRESETS, type QualityMode } from '../../types/room';
import { LIGHTING_PRESET_PROFILES, useRoomStore } from '../../state/roomStore';
import { CameraRig } from './CameraRig';
import { RoomShell } from '../room/RoomShell';
import { CeilingAndLights } from '../room/CeilingAndLights';
import { CurtainsAndDoor } from '../room/CurtainsAndDoor';
import { WallPanelsAndNanoleaf } from '../room/WallPanelsAndNanoleaf';
import { GamingDesk } from '../desk/GamingDesk';
import { GamingPC } from '../desk/GamingPC';
import { GamingChair } from '../desk/GamingChair';
import { DisplayShelf } from '../desk/DisplayShelf';
import { BedArea } from '../living/BedArea';
import { WardrobeAndNightstand } from '../living/WardrobeAndNightstand';
import { MediaConsoleAndTV } from '../living/MediaConsoleAndTV';
import { SnakePlant } from '../living/SnakePlant';
import { BathroomZone } from '../bathroom/BathroomZone';
import { GamerAvatar } from '../avatar/GamerAvatar';

function useResolvedQuality(qualityMode: QualityMode) {
  const [isMobileOrTouch, setIsMobileOrTouch] = useState(() =>
    typeof window !== 'undefined'
      ? window.innerWidth < 768 || navigator.maxTouchPoints > 0
      : false,
  );

  useEffect(() => {
    const check = () => {
      setIsMobileOrTouch(window.innerWidth < 768 || navigator.maxTouchPoints > 0);
    };
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const isPerformance =
    qualityMode === 'performance' || (qualityMode === 'auto' && isMobileOrTouch);
  const skipPostProcessing = qualityMode === 'performance';

  return { isPerformance, skipPostProcessing };
}

function SceneLightingAndEnvironment({ isPerformance }: { isPerformance: boolean }) {
  const lightingPreset = useRoomStore((s) => s.lightingPreset);
  const spotlights = useRoomStore((s) => s.spotlights);
  const profile = LIGHTING_PRESET_PROFILES[lightingPreset];

  const isDaylight = lightingPreset === 'daylight';

  return (
    <>
      <color attach="background" args={['#050509']} />
      <fog attach="fog" args={['#050509', 11, 24]} />

      {/* Iluminación base ambiental y hemisférica manteniendo sombras profundas */}
      <ambientLight color={profile.ambientColor} intensity={profile.ambientIntensity} />
      <hemisphereLight
        color={isDaylight ? '#eef4ff' : '#9d8cff'}
        groundColor="#0c0c14"
        intensity={isDaylight ? 0.58 : 0.26}
      />

      {/* Luz principal con sombras cubriendo dormitorio V7 (5.60x5.30), pasillo y baño */}
      <directionalLight
        position={[0.05, 2.78, 1.45]}
        color={profile.spotlightColor}
        intensity={spotlights ? (isDaylight ? 1.15 : 0.56) : 0.18}
        castShadow
        shadow-mapSize={isPerformance ? [1024, 1024] : [2048, 2048]}
        shadow-camera-near={0.2}
        shadow-camera-far={10.5}
        shadow-camera-left={-4.2}
        shadow-camera-right={4.2}
        shadow-camera-top={5.4}
        shadow-camera-bottom={-6.2}
        shadow-bias={-0.00035}
        shadow-normalBias={0.018}
      />

      {/* Luz de contorno sutil para dar relieve al avatar, silla, sofá y mobiliario */}
      <directionalLight
        position={[-1.6, 2.15, -1.9]}
        color={isDaylight ? '#dbeafe' : '#8b5cf6'}
        intensity={isDaylight ? 0.35 : 0.24}
      />

      {/* Sombras de contacto estáticas (horneadas 1 vez solo en calidad alta) */}
      {!isPerformance && (
        <ContactShadows
          position={[0.05, 0.001, 1.65]}
          opacity={0.32}
          scale={14.8}
          blur={2.2}
          far={2.2}
          frames={1}
          resolution={512}
          color="#04040a"
        />
      )}

      {/* Entorno HDRI procedural offline para reflejos en cristal, madera, cerámica y metal */}
      <Environment resolution={256} frames={1} environmentIntensity={isDaylight ? 0.68 : 0.42}>
        <Lightformer
          form="rect"
          intensity={1.4}
          color="#67e8f9"
          scale={[2.6, 1.8, 1]}
          position={[-1.2, 2.8, -1.2]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.15}
          color="#ffb347"
          scale={[1.8, 1.2, 1]}
          position={[-2.7, 1.8, -0.15]}
          rotation={[0, Math.PI / 2, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.2}
          color="#a855f7"
          scale={[3.0, 1.5, 1]}
          position={[0.94, 1.4, 2.55]}
          rotation={[0, Math.PI, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.75}
          color="#f8fafc"
          scale={[2.6, 1.8, 1]}
          position={[0.4, 2.6, 4.4]}
          rotation={[Math.PI / 2, 0, 0]}
        />
      </Environment>
    </>
  );
}

function ScenePostProcessing({
  isPerformance,
  skipPostProcessing,
}: {
  isPerformance: boolean;
  skipPostProcessing: boolean;
}) {
  const lightingPreset = useRoomStore((s) => s.lightingPreset);
  const profile = LIGHTING_PRESET_PROFILES[lightingPreset];

  if (skipPostProcessing) {
    return null;
  }

  if (isPerformance) {
    return (
      <EffectComposer multisampling={0}>
        <Bloom
          levels={4}
          mipmapBlur
          luminanceThreshold={1.05}
          luminanceSmoothing={0.22}
          intensity={profile.bloomIntensity * 0.85}
        />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    );
  }

  return (
    <EffectComposer multisampling={0}>
      <Bloom
        levels={5}
        mipmapBlur
        luminanceThreshold={1.0}
        luminanceSmoothing={0.24}
        intensity={profile.bloomIntensity}
      />
      <Vignette eskil={false} offset={0.24} darkness={0.4} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}

export function GamerRoomScene() {
  const selectItem = useRoomStore((s) => s.selectItem);
  const qualityMode = useRoomStore((s) => s.qualityMode);
  const { isPerformance, skipPostProcessing } = useResolvedQuality(qualityMode);
  const initialCam = CAMERA_PRESETS.overview;

  return (
    <div className="relative h-full w-full bg-[#050509]">
      <Canvas
        shadows="soft"
        dpr={isPerformance ? [1, 1.15] : [1, 1.5]}
        camera={{
          position: [initialCam.position[0], initialCam.position[1], initialCam.position[2]],
          fov: initialCam.fov ?? 58,
          near: 0.05,
          far: 45,
        }}
        gl={{
          antialias: !isPerformance,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
        onPointerMissed={() => selectItem(null)}
      >
        <Suspense fallback={null}>
          <SceneLightingAndEnvironment isPerformance={isPerformance} />
          <CameraRig />

          {/* Arquitectura, Techo, Cortinas/Puerta y Paneles de Pared */}
          <RoomShell reflectiveFloor={!isPerformance} />
          <CeilingAndLights />
          <CurtainsAndDoor />
          <WallPanelsAndNanoleaf />

          {/* Zona Setup Gamer y Vitrina Esquinera */}
          <GamingDesk />
          <GamingPC />
          <GamingChair />
          <DisplayShelf />

          {/* Zona Descanso, Entretenimiento y Planta */}
          <BedArea />
          <WardrobeAndNightstand />
          <MediaConsoleAndTV />
          <SnakePlant />

          {/* Baño en Suite y Personaje Interactivo */}
          <BathroomZone />
          <GamerAvatar />

          <ScenePostProcessing
            isPerformance={isPerformance}
            skipPostProcessing={skipPostProcessing}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}

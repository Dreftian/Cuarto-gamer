import { Suspense } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { CAMERA_PRESETS } from '../../types/room';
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

function SceneLightingAndEnvironment() {
  const lightingPreset = useRoomStore((s) => s.lightingPreset);
  const spotlights = useRoomStore((s) => s.spotlights);
  const profile = LIGHTING_PRESET_PROFILES[lightingPreset];

  const isDaylight = lightingPreset === 'daylight';

  return (
    <>
      <color attach="background" args={['#050509']} />
      <fog attach="fog" args={['#050509', 10, 22]} />

      {/* Iluminación base ambiental y hemisférica manteniendo sombras profundas */}
      <ambientLight color={profile.ambientColor} intensity={profile.ambientIntensity} />
      <hemisphereLight
        color={isDaylight ? '#eef4ff' : '#9d8cff'}
        groundColor="#0c0c14"
        intensity={isDaylight ? 0.58 : 0.26}
      />

      {/* Luz principal suave con sombras dinámicas cubriendo dormitorio, pasillo y baño */}
      <directionalLight
        position={[0.45, 2.75, 1.2]}
        color={profile.spotlightColor}
        intensity={spotlights ? (isDaylight ? 1.15 : 0.56) : 0.18}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={0.2}
        shadow-camera-far={8.5}
        shadow-camera-left={-3.6}
        shadow-camera-right={3.6}
        shadow-camera-top={4.6}
        shadow-camera-bottom={-4.6}
        shadow-bias={-0.00035}
        shadow-normalBias={0.018}
      />

      {/* Luz de contorno sutil para dar relieve al avatar, silla y mobiliario */}
      <directionalLight
        position={[-1.5, 2.15, -1.9]}
        color={isDaylight ? '#dbeafe' : '#8b5cf6'}
        intensity={isDaylight ? 0.35 : 0.24}
      />

      {/* Sombras de contacto estáticas suaves bajo muebles */}
      <ContactShadows
        position={[-0.05, 0.001, 1.2]}
        opacity={0.32}
        scale={11.2}
        blur={2.4}
        far={2.2}
        frames={1}
        resolution={512}
        color="#04040a"
      />

      {/* Entorno HDRI procedural offline para reflejos nítidos en cristal, cerámica y metal */}
      <Environment resolution={256} frames={1} environmentIntensity={isDaylight ? 0.68 : 0.42}>
        <Lightformer
          form="rect"
          intensity={1.4}
          color="#67e8f9"
          scale={[2.6, 1.8, 1]}
          position={[0, 2.8, 0.8]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.15}
          color="#ffb347"
          scale={[1.8, 1.2, 1]}
          position={[-2.05, 1.8, 1.6]}
          rotation={[0, Math.PI / 2, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.2}
          color="#a855f7"
          scale={[3.2, 1.6, 1]}
          position={[1.96, 1.4, -1.0]}
          rotation={[0, -Math.PI / 2, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.75}
          color="#f8fafc"
          scale={[2.2, 1.6, 1]}
          position={[0.95, 2.6, 3.95]}
          rotation={[Math.PI / 2, 0, 0]}
        />
      </Environment>
    </>
  );
}

function ScenePostProcessing() {
  const lightingPreset = useRoomStore((s) => s.lightingPreset);
  const profile = LIGHTING_PRESET_PROFILES[lightingPreset];

  return (
    <EffectComposer multisampling={4}>
      <Bloom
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
  const initialCam = CAMERA_PRESETS.overview;

  return (
    <div className="relative h-full w-full bg-[#050509]">
      <Canvas
        shadows="soft"
        dpr={[1, 2]}
        camera={{
          position: [initialCam.position[0], initialCam.position[1], initialCam.position[2]],
          fov: initialCam.fov ?? 54,
          near: 0.05,
          far: 45,
        }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
        onPointerMissed={() => selectItem(null)}
      >
        <Suspense fallback={null}>
          <SceneLightingAndEnvironment />
          <CameraRig />

          {/* Arquitectura, Techo, Cortinas/Puerta y Paneles de Pared */}
          <RoomShell reflectiveFloor />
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

          <ScenePostProcessing />
        </Suspense>
      </Canvas>
    </div>
  );
}

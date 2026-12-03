import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  type AvatarPose,
  AVATAR_CAMERA_VIEWS,
  CAMERA_PRESETS,
  ROOM_DIMENSIONS,
  ROOM_ZONES,
  VIDEO_TOUR_KEYFRAMES,
} from '../../types/room';
import { useRoomStore } from '../../state/roomStore';
import { resetTouchWalkInput, touchWalkInput } from '../ui/MobileControls';

const DEFAULT_FOV = 56;
const TRANSITION_DURATION_MS = 700;
const WALK_EYE_HEIGHT = 1.56;
const WALK_SPEED = 2.15;
const WALK_SPRINT_MULTIPLIER = 1.65;
const LOOK_SENSITIVITY = 0.003;
const VIDEO_END_HOLD_SEC = 1.1;

const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _move = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _lookMat = new THREE.Matrix4();
const _lookQuat = new THREE.Quaternion();
const _tourPos = new THREE.Vector3();
const _tourTarget = new THREE.Vector3();

export const RECENTER_CAMERA_EVENT = 'cuarto:recenter-camera';
export const RESTART_VIDEO_TOUR_EVENT = 'cuarto:restart-video-tour';

function getResponsiveFov(baseFov: number, width: number, height: number): number {
  const aspect = width / Math.max(height, 1);
  if (aspect >= 0.85) return baseFov;
  return Math.min(78, baseFov + (0.85 - aspect) * 26);
}

function clampWalkPosition(
  pos: THREE.Vector3,
  doorOpen: boolean,
  bathroomDoorOpen: boolean,
) {
  const { xMin, xMax, zMin, zMax } = ROOM_DIMENSIONS;
  const wallPad = 0.26;

  // Zona dormitorio principal (Z <= zMax - wallPad)
  if (pos.z <= zMax - wallPad) {
    pos.x = THREE.MathUtils.clamp(pos.x, xMin + wallPad, xMax - wallPad);
    pos.z = Math.max(pos.z, zMin + wallPad);
    return;
  }

  // Pasillo exterior (si la puerta principal está abierta)
  const mainDoor = ROOM_ZONES.doorway;
  if (doorOpen && pos.x >= mainDoor.min[0] + 0.08 && pos.x <= mainDoor.max[0] - 0.08) {
    pos.x = THREE.MathUtils.clamp(pos.x, mainDoor.min[0] + 0.14, mainDoor.max[0] - 0.14);
    pos.z = THREE.MathUtils.clamp(pos.z, zMin + wallPad, ROOM_ZONES.hallway.max[2] - 0.22);
    return;
  }

  // Baño en suite amplio (si la puerta del baño está abierta)
  const bathDoor = ROOM_ZONES.bathroomDoorway;
  const bath = ROOM_ZONES.bathroom;
  const inBathDoorX = pos.x >= bathDoor.min[0] + 0.08 && pos.x <= bathDoor.max[0] - 0.08;
  if (bathroomDoorOpen && inBathDoorX) {
    if (pos.z <= bath.min[2] + 0.22) {
      pos.x = THREE.MathUtils.clamp(pos.x, bathDoor.min[0] + 0.12, bathDoor.max[0] - 0.12);
    } else {
      pos.x = THREE.MathUtils.clamp(pos.x, bath.min[0] + 0.24, bath.max[0] - 0.26);
    }
    pos.z = THREE.MathUtils.clamp(pos.z, zMin + wallPad, bath.max[2] - 0.26);
    return;
  }

  // Ya dentro del baño amplio (fuera del eje de la puerta)
  if (bathroomDoorOpen && pos.z > bath.min[2] + 0.22) {
    pos.x = THREE.MathUtils.clamp(pos.x, bath.min[0] + 0.24, bath.max[0] - 0.26);
    pos.z = THREE.MathUtils.clamp(pos.z, bath.min[2] + 0.24, bath.max[2] - 0.26);
    return;
  }

  // Bloqueado contra pared frontal
  pos.x = THREE.MathUtils.clamp(pos.x, xMin + wallPad, xMax - wallPad);
  pos.z = zMax - wallPad;
}

export function CameraRig() {
  const { camera, gl, size } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const activeCameraPreset = useRoomStore((s) => s.activeCameraPreset);
  const walkMode = useRoomStore((s) => s.walkMode);
  const doorOpen = useRoomStore((s) => s.doorOpen);
  const bathroomDoorOpen = useRoomStore((s) => s.bathroomDoorOpen);
  const avatarPose = useRoomStore((s) => s.avatarPose);
  const avatarCameraView = useRoomStore((s) => s.avatarCameraView);
  const videoTourActive = useRoomStore((s) => s.videoTourActive);
  const videoTourPaused = useRoomStore((s) => s.videoTourPaused);
  const setVideoTourLabel = useRoomStore((s) => s.setVideoTourLabel);
  const stopVideoTour = useRoomStore((s) => s.stopVideoTour);

  const isTransitioningRef = useRef(false);
  const transitionStartTimeRef = useRef(0);
  const startPosRef = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.position));
  const startTargetRef = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.target));
  const startFovRef = useRef(CAMERA_PRESETS.overview.fov ?? DEFAULT_FOV);
  const desiredPosRef = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.position));
  const desiredTargetRef = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.target));
  const desiredFovRef = useRef(CAMERA_PRESETS.overview.fov ?? DEFAULT_FOV);
  const baseFovRef = useRef(CAMERA_PRESETS.overview.fov ?? DEFAULT_FOV);

  // Modo Video (Catmull-Rom cinematográfico a lo largo de VIDEO_TOUR_KEYFRAMES)
  const tourCurves = useMemo(() => {
    const posPoints = VIDEO_TOUR_KEYFRAMES.map(
      (k) => new THREE.Vector3(k.position[0], k.position[1], k.position[2]),
    );
    const targetPoints = VIDEO_TOUR_KEYFRAMES.map(
      (k) => new THREE.Vector3(k.target[0], k.target[1], k.target[2]),
    );
    const posCurve = new THREE.CatmullRomCurve3(posPoints, false, 'centripetal', 0.5);
    const targetCurve = new THREE.CatmullRomCurve3(targetPoints, false, 'centripetal', 0.5);
    const segmentStarts: number[] = [];
    let totalSec = 0;
    for (let i = 0; i < VIDEO_TOUR_KEYFRAMES.length - 1; i++) {
      segmentStarts.push(totalSec);
      totalSec += VIDEO_TOUR_KEYFRAMES[i].durationSec;
    }
    return { posCurve, targetCurve, segmentStarts, totalSec };
  }, []);

  const tourElapsedRef = useRef(0);
  const lastTourLabelRef = useRef(VIDEO_TOUR_KEYFRAMES[0].label);
  const wasVideoTourRef = useRef(false);
  const tourDragStartRef = useRef<{ x: number; y: number } | null>(null);

  // Walk mode & 1ra persona look state
  const keysRef = useRef<Record<string, boolean>>({});
  const activeLookPointerIdRef = useRef<number | null>(null);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const yawRef = useRef(0);
  const pitchRef = useRef(0);
  const wasWalkModeRef = useRef(false);
  const wasAvatarFirstPersonRef = useRef(false);
  const prevFirstPersonPoseRef = useRef<AvatarPose>('none');

  const sizeRef = useRef(size);
  sizeRef.current = size;

  const isAvatarFirstPerson =
    !walkMode && !videoTourActive && avatarPose !== 'none' && avatarCameraView === 'first-person';

  const startTransitionTo = (
    pos: readonly [number, number, number],
    target: readonly [number, number, number],
    baseFov: number,
  ) => {
    startPosRef.current.copy(camera.position);
    if (controlsRef.current) {
      startTargetRef.current.copy(controlsRef.current.target);
    } else {
      startTargetRef.current.copy(desiredTargetRef.current);
    }
    startFovRef.current =
      camera instanceof THREE.PerspectiveCamera ? camera.fov : DEFAULT_FOV;

    desiredPosRef.current.set(pos[0], pos[1], pos[2]);
    desiredTargetRef.current.set(target[0], target[1], target[2]);
    baseFovRef.current = baseFov;
    desiredFovRef.current = getResponsiveFov(baseFov, sizeRef.current.width, sizeRef.current.height);
    transitionStartTimeRef.current = performance.now();
    isTransitioningRef.current = true;
  };

  const triggerPresetTransition = (presetId: keyof typeof CAMERA_PRESETS) => {
    const preset = CAMERA_PRESETS[presetId];
    startTransitionTo(preset.position, preset.target, preset.fov ?? DEFAULT_FOV);
  };

  const hasMountedRef = useRef(false);
  const prevPresetRef = useRef(activeCameraPreset);
  const prevAvatarPoseRef = useRef(avatarPose);
  const prevAvatarViewRef = useRef(avatarCameraView);

  // Transiciones por cambio de preset de cámara
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      prevPresetRef.current = activeCameraPreset;
      return;
    }
    if (!walkMode && !videoTourActive && activeCameraPreset !== prevPresetRef.current) {
      triggerPresetTransition(activeCameraPreset);
    }
    prevPresetRef.current = activeCameraPreset;
  }, [activeCameraPreset, walkMode, videoTourActive]);

  // Transiciones por cambio de pose o vista del avatar
  useEffect(() => {
    const poseChanged = avatarPose !== prevAvatarPoseRef.current;
    const viewChanged = avatarCameraView !== prevAvatarViewRef.current;
    prevAvatarPoseRef.current = avatarPose;
    prevAvatarViewRef.current = avatarCameraView;

    if (!poseChanged && !viewChanged) return;
    if (walkMode || videoTourActive) return;

    if (avatarPose === 'none') {
      if (poseChanged) {
        triggerPresetTransition(activeCameraPreset);
      }
      return;
    }

    const cfg = AVATAR_CAMERA_VIEWS[avatarPose][avatarCameraView];
    startTransitionTo(cfg.position, cfg.target, cfg.fov ?? DEFAULT_FOV);
  }, [avatarPose, avatarCameraView, activeCameraPreset, walkMode, videoTourActive]);

  // Inicializar o salir de Modo Video
  useEffect(() => {
    if (videoTourActive && !wasVideoTourRef.current) {
      isTransitioningRef.current = false;
      tourElapsedRef.current = 0;
      const first = VIDEO_TOUR_KEYFRAMES[0];
      lastTourLabelRef.current = first.label;
      setVideoTourLabel(first.label);
      camera.position.set(first.position[0], first.position[1], first.position[2]);
      _tourTarget.set(first.target[0], first.target[1], first.target[2]);
      camera.lookAt(_tourTarget);
      if (camera instanceof THREE.PerspectiveCamera) {
        baseFovRef.current = first.fov;
        camera.fov = getResponsiveFov(first.fov, sizeRef.current.width, sizeRef.current.height);
        camera.updateProjectionMatrix();
      }
    } else if (!videoTourActive && wasVideoTourRef.current) {
      if (controlsRef.current) {
        _forward.set(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
        controlsRef.current.target.copy(camera.position).addScaledVector(_forward, 1.8);
        controlsRef.current.update();
      }
    }
    wasVideoTourRef.current = videoTourActive;
  }, [videoTourActive, camera, setVideoTourLabel]);

  // Escuchar reinicio del Modo Video
  useEffect(() => {
    const onRestart = () => {
      tourElapsedRef.current = 0;
      const first = VIDEO_TOUR_KEYFRAMES[0];
      lastTourLabelRef.current = first.label;
      setVideoTourLabel(first.label);
      if (useRoomStore.getState().videoTourActive) {
        camera.position.set(first.position[0], first.position[1], first.position[2]);
        _tourTarget.set(first.target[0], first.target[1], first.target[2]);
        camera.lookAt(_tourTarget);
      }
    };
    window.addEventListener(RESTART_VIDEO_TOUR_EVENT, onRestart);
    return () => window.removeEventListener(RESTART_VIDEO_TOUR_EVENT, onRestart);
  }, [camera, setVideoTourLabel]);

  // Salir de Modo Video suavemente si el usuario arrastra el lienzo 3D
  useEffect(() => {
    if (!videoTourActive) {
      tourDragStartRef.current = null;
      return;
    }
    const dom = gl.domElement;
    const onDown = (e: PointerEvent) => {
      tourDragStartRef.current = { x: e.clientX, y: e.clientY };
    };
    const onMove = (e: PointerEvent) => {
      if (!tourDragStartRef.current) return;
      const dx = e.clientX - tourDragStartRef.current.x;
      const dy = e.clientY - tourDragStartRef.current.y;
      if (dx * dx + dy * dy > 64) {
        tourDragStartRef.current = null;
        stopVideoTour();
      }
    };
    const onUp = () => {
      tourDragStartRef.current = null;
    };
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [videoTourActive, gl, stopVideoTour]);

  // Recentrarse al pulsar el botón activo
  useEffect(() => {
    const handleRecenter = () => {
      const st = useRoomStore.getState();
      triggerPresetTransition(st.activeCameraPreset);
    };
    window.addEventListener(RECENTER_CAMERA_EVENT, handleRecenter);
    return () => window.removeEventListener(RECENTER_CAMERA_EVENT, handleRecenter);
  }, []);

  // Posición inicial en el montaje
  useEffect(() => {
    const initial = CAMERA_PRESETS[useRoomStore.getState().activeCameraPreset];
    const baseFov = initial.fov ?? DEFAULT_FOV;
    baseFovRef.current = baseFov;
    camera.position.set(initial.position[0], initial.position[1], initial.position[2]);
    startPosRef.current.copy(camera.position);
    desiredPosRef.current.copy(camera.position);
    startTargetRef.current.set(initial.target[0], initial.target[1], initial.target[2]);
    desiredTargetRef.current.set(initial.target[0], initial.target[1], initial.target[2]);

    if (camera instanceof THREE.PerspectiveCamera) {
      const respFov = getResponsiveFov(baseFov, sizeRef.current.width, sizeRef.current.height);
      camera.fov = respFov;
      startFovRef.current = respFov;
      desiredFovRef.current = respFov;
      camera.updateProjectionMatrix();
    }
    if (controlsRef.current) {
      controlsRef.current.target.set(initial.target[0], initial.target[1], initial.target[2]);
      controlsRef.current.update();
    }
    isTransitioningRef.current = false;
  }, [camera]);

  // Adaptar FOV al redimensionar pantalla (móvil vertical vs escritorio)
  useEffect(() => {
    if (walkMode || videoTourActive || isTransitioningRef.current) return;
    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov = getResponsiveFov(baseFovRef.current, size.width, size.height);
      if (Math.abs(camera.fov - targetFov) > 0.1) {
        camera.fov = targetFov;
        desiredFovRef.current = targetFov;
        camera.updateProjectionMatrix();
      }
    }
  }, [size.width, size.height, camera, walkMode, videoTourActive]);

  // Entrar / salir de Modo Caminar sin saltos bruscos
  useEffect(() => {
    if (walkMode && !wasWalkModeRef.current) {
      isTransitioningRef.current = false;
      _euler.setFromQuaternion(camera.quaternion, 'YXZ');
      yawRef.current = _euler.y;
      pitchRef.current = THREE.MathUtils.clamp(_euler.x, -Math.PI * 0.44, Math.PI * 0.44);

      camera.position.y = WALK_EYE_HEIGHT;
      clampWalkPosition(camera.position, doorOpen, bathroomDoorOpen);

      if (camera instanceof THREE.PerspectiveCamera) {
        baseFovRef.current = 60;
        camera.fov = getResponsiveFov(60, sizeRef.current.width, sizeRef.current.height);
        camera.updateProjectionMatrix();
      }
    } else if (!walkMode && wasWalkModeRef.current) {
      resetTouchWalkInput();
      if (controlsRef.current) {
        _forward.set(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
        const nextTarget = camera.position.clone().addScaledVector(_forward, 1.5);
        controlsRef.current.target.copy(nextTarget);
        controlsRef.current.update();
      }
    }
    wasWalkModeRef.current = walkMode;
  }, [walkMode, camera, doorOpen, bathroomDoorOpen]);

  // Inicializar yaw/pitch al entrar o cambiar de postura en 1ra Persona (silla <-> cama)
  useEffect(() => {
    if (
      !walkMode &&
      !videoTourActive &&
      avatarPose !== 'none' &&
      avatarCameraView === 'first-person' &&
      (!wasAvatarFirstPersonRef.current || avatarPose !== prevFirstPersonPoseRef.current)
    ) {
      const cfg = AVATAR_CAMERA_VIEWS[avatarPose]['first-person'];
      const eyePos = new THREE.Vector3(...cfg.position);
      const lookAtPos = new THREE.Vector3(...cfg.target);
      _lookMat.lookAt(eyePos, lookAtPos, _up);
      _lookQuat.setFromRotationMatrix(_lookMat);
      _euler.setFromQuaternion(_lookQuat, 'YXZ');
      yawRef.current = _euler.y;
      pitchRef.current = THREE.MathUtils.clamp(_euler.x, -Math.PI * 0.42, Math.PI * 0.42);
      prevFirstPersonPoseRef.current = avatarPose;
    } else if (!isAvatarFirstPerson && wasAvatarFirstPersonRef.current) {
      prevFirstPersonPoseRef.current = 'none';
      if (controlsRef.current) {
        _forward.set(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
        controlsRef.current.target.copy(camera.position).addScaledVector(_forward, 1.5);
        controlsRef.current.update();
      }
    }
    wasAvatarFirstPersonRef.current = isAvatarFirstPerson;
  }, [isAvatarFirstPerson, avatarPose, avatarCameraView, walkMode, videoTourActive, camera]);

  // Listeners de teclado y arrastre táctil/mouse para Modo Caminar y 1ra Persona
  useEffect(() => {
    const enableLookDrag = walkMode || isAvatarFirstPerson;
    if (!enableLookDrag) {
      keysRef.current = {};
      activeLookPointerIdRef.current = null;
      return;
    }

    const dom = gl.domElement;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      keysRef.current[e.code] = true;
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return;
      if (activeLookPointerIdRef.current !== null) return;
      activeLookPointerIdRef.current = e.pointerId;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (activeLookPointerIdRef.current !== e.pointerId) return;
      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };

      yawRef.current -= dx * LOOK_SENSITIVITY;
      pitchRef.current = THREE.MathUtils.clamp(
        pitchRef.current - dy * LOOK_SENSITIVITY,
        -Math.PI * 0.44,
        Math.PI * 0.44,
      );
    };

    const onPointerUp = (e: PointerEvent) => {
      if (activeLookPointerIdRef.current === e.pointerId) {
        activeLookPointerIdRef.current = null;
      }
    };

    const onBlur = () => {
      keysRef.current = {};
      activeLookPointerIdRef.current = null;
      resetTouchWalkInput();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [walkMode, isAvatarFirstPerson, gl]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);

    // Recorrido Cinematográfico Automático (Modo Video)
    if (videoTourActive) {
      const { posCurve, targetCurve, segmentStarts, totalSec } = tourCurves;
      const segCount = VIDEO_TOUR_KEYFRAMES.length - 1;

      if (!videoTourPaused) {
        tourElapsedRef.current += delta;
        if (tourElapsedRef.current >= totalSec + VIDEO_END_HOLD_SEC) {
          tourElapsedRef.current = 0;
        }
      }

      const clampedSec = Math.min(tourElapsedRef.current, totalSec);
      let segIdx = segCount - 1;
      for (let i = 0; i < segCount; i++) {
        if (clampedSec < segmentStarts[i] + VIDEO_TOUR_KEYFRAMES[i].durationSec) {
          segIdx = i;
          break;
        }
      }

      const segStart = segmentStarts[segIdx];
      const segDur = VIDEO_TOUR_KEYFRAMES[segIdx].durationSec;
      const localT = THREE.MathUtils.clamp((clampedSec - segStart) / segDur, 0, 1);
      // Suavizado suave dentro de cada tramo manteniendo continuidad
      const easedLocal = localT * localT * (3 - 2 * localT);
      const u = THREE.MathUtils.clamp((segIdx + easedLocal) / segCount, 0, 1);

      posCurve.getPoint(u, _tourPos);
      targetCurve.getPoint(u, _tourTarget);

      camera.position.copy(_tourPos);
      camera.lookAt(_tourTarget);

      const kfA = VIDEO_TOUR_KEYFRAMES[segIdx];
      const kfB = VIDEO_TOUR_KEYFRAMES[segIdx + 1];
      const fovInterp = THREE.MathUtils.lerp(kfA.fov, kfB.fov, easedLocal);
      if (camera instanceof THREE.PerspectiveCamera) {
        baseFovRef.current = fovInterp;
        const respFov = getResponsiveFov(fovInterp, sizeRef.current.width, sizeRef.current.height);
        if (Math.abs(camera.fov - respFov) > 0.05) {
          camera.fov = respFov;
          camera.updateProjectionMatrix();
        }
      }

      const activeLabel = localT > 0.62 ? kfB.label : kfA.label;
      if (activeLabel !== lastTourLabelRef.current) {
        lastTourLabelRef.current = activeLabel;
        setVideoTourLabel(activeLabel);
      }
      return;
    }

    if (walkMode) {
      _euler.set(pitchRef.current, yawRef.current, 0, 'YXZ');
      camera.quaternion.setFromEuler(_euler);

      const keys = keysRef.current;
      if (keys.ArrowLeft) yawRef.current += 1.85 * delta;
      if (keys.ArrowRight) yawRef.current -= 1.85 * delta;

      _forward.set(0, 0, -1).applyAxisAngle(_up, yawRef.current).normalize();
      _right.set(1, 0, 0).applyAxisAngle(_up, yawRef.current).normalize();
      _move.set(0, 0, 0);

      if (keys.KeyW || keys.ArrowUp) _move.add(_forward);
      if (keys.KeyS || keys.ArrowDown) _move.sub(_forward);
      if (keys.KeyD) _move.add(_right);
      if (keys.KeyA) _move.sub(_right);

      if (touchWalkInput.forward !== 0) {
        _move.addScaledVector(_forward, touchWalkInput.forward);
      }
      if (touchWalkInput.right !== 0) {
        _move.addScaledVector(_right, touchWalkInput.right);
      }

      if (_move.lengthSq() > 0) {
        _move.normalize();
        const isSprinting =
          Boolean(keys.ShiftLeft || keys.ShiftRight) || touchWalkInput.sprint;
        const speed = WALK_SPEED * (isSprinting ? WALK_SPRINT_MULTIPLIER : 1);
        camera.position.addScaledVector(_move, speed * delta);
      }

      clampWalkPosition(camera.position, doorOpen, bathroomDoorOpen);
      camera.position.y = THREE.MathUtils.lerp(
        camera.position.y,
        WALK_EYE_HEIGHT,
        1 - Math.exp(-12 * delta),
      );
      return;
    }

    // 1ra Persona sentado o acostado
    if (isAvatarFirstPerson) {
      if (isTransitioningRef.current) {
        const elapsed = performance.now() - transitionStartTimeRef.current;
        const progress = THREE.MathUtils.clamp(elapsed / TRANSITION_DURATION_MS, 0, 1);
        const eased = 1 - Math.pow(1 - progress, 3);

        camera.position.lerpVectors(startPosRef.current, desiredPosRef.current, eased);
        _euler.set(pitchRef.current, yawRef.current, 0, 'YXZ');
        _lookQuat.setFromEuler(_euler);
        camera.quaternion.slerp(_lookQuat, Math.max(eased, 0.25));

        if (camera instanceof THREE.PerspectiveCamera) {
          camera.fov = THREE.MathUtils.lerp(startFovRef.current, desiredFovRef.current, eased);
          camera.updateProjectionMatrix();
        }
        if (progress >= 1) {
          camera.position.copy(desiredPosRef.current);
          isTransitioningRef.current = false;
        }
      } else {
        camera.position.copy(desiredPosRef.current);
        _euler.set(pitchRef.current, yawRef.current, 0, 'YXZ');
        camera.quaternion.setFromEuler(_euler);
      }
      return;
    }

    if (!isTransitioningRef.current || !controlsRef.current) return;

    const elapsed = performance.now() - transitionStartTimeRef.current;
    const progress = THREE.MathUtils.clamp(elapsed / TRANSITION_DURATION_MS, 0, 1);
    const eased = 1 - Math.pow(1 - progress, 3);

    camera.position.lerpVectors(startPosRef.current, desiredPosRef.current, eased);
    controlsRef.current.target.lerpVectors(startTargetRef.current, desiredTargetRef.current, eased);

    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = THREE.MathUtils.lerp(startFovRef.current, desiredFovRef.current, eased);
      camera.updateProjectionMatrix();
    }

    controlsRef.current.update();

    if (progress >= 1) {
      camera.position.copy(desiredPosRef.current);
      controlsRef.current.target.copy(desiredTargetRef.current);
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = desiredFovRef.current;
        camera.updateProjectionMatrix();
      }
      controlsRef.current.update();
      isTransitioningRef.current = false;
    }
  });

  if (walkMode || isAvatarFirstPerson || videoTourActive) {
    return null;
  }

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      enablePan
      panSpeed={0.75}
      rotateSpeed={0.72}
      zoomSpeed={0.85}
      minDistance={0.45}
      maxDistance={9.5}
      minPolarAngle={0.12}
      maxPolarAngle={Math.PI * 0.88}
      onStart={() => {
        isTransitioningRef.current = false;
      }}
    />
  );
}

import * as THREE from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import { useRoomStore } from '../../state/roomStore';
import type { InteractiveItemId } from '../../types/room';

/**
 * Shared pointer handlers for interactive 3D props inside the desk & shelf zone.
 */
export function useDeskItemHandlers(
  id: InteractiveItemId,
  onExtraClick?: () => void,
) {
  const selectItem = useRoomStore((s) => s.selectItem);
  const hoverItem = useRoomStore((s) => s.hoverItem);
  const isHovered = useRoomStore((s) => s.hoveredItem === id);
  const isSelected = useRoomStore((s) => s.selectedItem === id);

  const bind = {
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      selectItem(id);
      onExtraClick?.();
    },
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      hoverItem(id);
      document.body.style.cursor = 'pointer';
    },
    onPointerOut: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      if (useRoomStore.getState().hoveredItem === id) {
        hoverItem(null);
      }
      document.body.style.cursor = 'auto';
    },
  };

  return { bind, isHovered, isSelected, isHighlighted: isHovered || isSelected };
}

/**
 * Shifts a base HSL hue (0..1) by `rgbHueShift` degrees and optional animated offset.
 */
export function setShiftedHsl(
  target: THREE.Color,
  baseHue: number,
  hueShiftDeg: number,
  saturation = 0.92,
  lightness = 0.56,
): THREE.Color {
  const h = (((baseHue + hueShiftDeg / 360) % 1) + 1) % 1;
  return target.setHSL(h, saturation, lightness);
}

/**
 * Computes a rounded rectangle THREE.Path in XZ (or XY) for RGB desk mat perimeter tubes.
 */
export function createRoundedRectCurve(
  width: number,
  depth: number,
  radius: number,
): THREE.CurvePath<THREE.Vector3> {
  const hw = width / 2;
  const hd = depth / 2;
  const r = Math.min(radius, hw * 0.45, hd * 0.45);
  const path = new THREE.CurvePath<THREE.Vector3>();

  // Helper for quarter-circle arc in XZ plane at y=0
  const addArc = (cx: number, cz: number, startAngle: number, endAngle: number) => {
    const steps = 6;
    for (let i = 0; i < steps; i++) {
      const a0 = startAngle + ((endAngle - startAngle) * i) / steps;
      const a1 = startAngle + ((endAngle - startAngle) * (i + 1)) / steps;
      path.add(
        new THREE.LineCurve3(
          new THREE.Vector3(cx + Math.cos(a0) * r, 0, cz + Math.sin(a0) * r),
          new THREE.Vector3(cx + Math.cos(a1) * r, 0, cz + Math.sin(a1) * r),
        ),
      );
    }
  };

  // Top-right -> Top-left -> Bottom-left -> Bottom-right -> close
  path.add(new THREE.LineCurve3(new THREE.Vector3(hw - r, 0, -hd), new THREE.Vector3(-hw + r, 0, -hd)));
  addArc(-hw + r, -hd + r, -Math.PI / 2, -Math.PI);
  path.add(new THREE.LineCurve3(new THREE.Vector3(-hw, 0, -hd + r), new THREE.Vector3(-hw, 0, hd - r)));
  addArc(-hw + r, hd - r, Math.PI, Math.PI / 2);
  path.add(new THREE.LineCurve3(new THREE.Vector3(-hw + r, 0, hd), new THREE.Vector3(hw - r, 0, hd)));
  addArc(hw - r, hd - r, Math.PI / 2, 0);
  path.add(new THREE.LineCurve3(new THREE.Vector3(hw, 0, hd - r), new THREE.Vector3(hw, 0, -hd + r)));
  addArc(hw - r, -hd + r, 0, -Math.PI / 2);

  return path;
}

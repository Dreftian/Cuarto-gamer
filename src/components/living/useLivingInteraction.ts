import { useEffect } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { useRoomStore } from '../../state/roomStore';
import type { InteractiveItemId } from '../../types/room';

interface InteractiveBindOptions {
  itemId: InteractiveItemId;
  onActivate?: () => void;
}

/**
 * Shared pointer interaction hook for living-zone 3D objects.
 * Handles hover cursor feedback, store hover/select tracking, and optional click toggles.
 */
export function useLivingInteraction({ itemId, onActivate }: InteractiveBindOptions) {
  const selectItem = useRoomStore((s) => s.selectItem);
  const hoverItem = useRoomStore((s) => s.hoverItem);
  const isHovered = useRoomStore((s) => s.hoveredItem === itemId);
  const isSelected = useRoomStore((s) => s.selectedItem === itemId);

  useEffect(() => {
    return () => {
      if (useRoomStore.getState().hoveredItem === itemId) {
        document.body.style.cursor = 'auto';
        useRoomStore.getState().hoverItem(null);
      }
    };
  }, [itemId]);

  const handlers = {
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      selectItem(itemId);
      onActivate?.();
    },
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      hoverItem(itemId);
      document.body.style.cursor = 'pointer';
    },
    onPointerOut: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      if (useRoomStore.getState().hoveredItem === itemId) {
        hoverItem(null);
      }
      document.body.style.cursor = 'auto';
    },
  };

  return { isHovered, isSelected, handlers };
}

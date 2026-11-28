import { useEffect } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { useRoomStore } from '../../state/roomStore';
import type { InteractiveItemId } from '../../types/room';

interface BathroomInteractionOptions {
  itemId: InteractiveItemId;
  onActivate?: () => void;
}

/**
 * Hook compartido de interacción con puntero para los elementos 3D del baño en suite.
 * Gestiona hover, selección en el store, cursor y acciones de activación al hacer clic.
 */
export function useBathroomInteraction({ itemId, onActivate }: BathroomInteractionOptions) {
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

import {
  PointerSensor,
  closestCorners,
  pointerWithin,
  type CollisionDetection,
  type DragStartEvent,
  type Modifier,
} from "@dnd-kit/core";
import { getEventCoordinates } from "@dnd-kit/utilities";

/** Minimum pointer travel before a sortable drag starts (avoids accidental drags on click). */
export const SORTABLE_POINTER_ACTIVATION = { distance: 8 } as const;

export const sortablePointerSensor = PointerSensor;

/** Prefer cursor position, then nearest corner — natural for grids and thumbnail rows. */
export const pointerFirstCollisionDetection: CollisionDetection = (args) => {
  const pointerCollisions = pointerWithin(args);
  if (pointerCollisions.length > 0) {
    return pointerCollisions;
  }
  return closestCorners(args);
};

/** Keep the drag overlay centered under the pointer. */
export const snapCenterToCursor: Modifier = ({
  activatorEvent,
  draggingNodeRect,
  transform,
}) => {
  if (!draggingNodeRect || !activatorEvent) {
    return transform;
  }

  const activatorCoordinates = getEventCoordinates(activatorEvent);
  if (!activatorCoordinates) {
    return transform;
  }

  const offsetX = activatorCoordinates.x - draggingNodeRect.left;
  const offsetY = activatorCoordinates.y - draggingNodeRect.top;

  return {
    ...transform,
    x: transform.x + offsetX - draggingNodeRect.width / 2,
    y: transform.y + offsetY - draggingNodeRect.height / 2,
  };
};

export function readActiveDragWidth(event: DragStartEvent): number | undefined {
  const rect =
    event.active.rect.current.translated ?? event.active.rect.current.initial;
  return rect?.width;
}

export function readDragOverId(overId: string | number | undefined | null): string | null {
  return overId != null ? String(overId) : null;
}

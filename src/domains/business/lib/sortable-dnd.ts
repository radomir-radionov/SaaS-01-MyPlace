import {
  MouseSensor,
  TouchSensor,
  closestCorners,
  pointerWithin,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragStartEvent,
  type Modifier,
} from "@dnd-kit/core";
import { getEventCoordinates } from "@dnd-kit/utilities";

/** Minimum pointer travel before a mouse drag starts (avoids accidental drags on click). */
export const SORTABLE_POINTER_ACTIVATION = { distance: 8 } as const;

/**
 * Press-and-hold before a touch drag starts so vertical scrolling still works.
 * Tolerance allows slight finger wobble without cancelling the delay.
 */
export const SORTABLE_TOUCH_ACTIVATION = { delay: 220, tolerance: 8 } as const;

export const sortableMouseSensor = MouseSensor;
export const sortableTouchSensor = TouchSensor;

/** Mouse + touch sensors shared by every sortable grid in the app. */
export function useSortableDndSensors() {
  return useSensors(
    useSensor(sortableMouseSensor, {
      activationConstraint: SORTABLE_POINTER_ACTIVATION,
    }),
    useSensor(sortableTouchSensor, {
      activationConstraint: SORTABLE_TOUCH_ACTIVATION,
    }),
  );
}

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

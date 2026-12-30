import { useEffect } from "react";

/** Flip to -1 if the zoom direction feels backwards. */
const DIRECTION = 1;
/** Scales how much one wheel step zooms. Lower is slower. */
const SENSITIVITY = 0.5;

/**
 * Cmd + horizontal wheel (the thumb wheel on mice such as the MX Master)
 * zooms the canvas around the cursor, like Cmd + the normal wheel does.
 * Excalidraw only zooms on a modified *vertical* wheel, so we swallow the
 * modified horizontal wheel event and replay it as a Ctrl + vertical wheel
 * event, reusing Excalidraw's own zoom-at-cursor handling.
 *
 * On this machine keyd sends the Cmd key to the browser as Ctrl, so both
 * ctrlKey and metaKey count. A plain thumb wheel keeps panning sideways.
 */
export const useCmdWheelZoom = (
  containerRef: React.RefObject<HTMLElement | null>,
  isReady: boolean,
): void => {
  useEffect(() => {
    const container = containerRef.current;
    if (!isReady || !container) return;

    let replaying = false;

    const onWheel = (event: WheelEvent) => {
      if (replaying) return;
      if (!event.ctrlKey && !event.metaKey) return;
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      if (!(event.target instanceof HTMLCanvasElement)) return;

      event.preventDefault();
      event.stopPropagation();

      replaying = true;
      try {
        event.target.dispatchEvent(
          new WheelEvent("wheel", {
            bubbles: true,
            cancelable: true,
            clientX: event.clientX,
            clientY: event.clientY,
            screenX: event.screenX,
            screenY: event.screenY,
            deltaMode: event.deltaMode,
            deltaX: 0,
            deltaY: event.deltaX * DIRECTION * SENSITIVITY,
            ctrlKey: true,
          }),
        );
      } finally {
        replaying = false;
      }
    };

    container.addEventListener("wheel", onWheel, {
      capture: true,
      passive: false,
    });
    return () => {
      container.removeEventListener("wheel", onWheel, true);
    };
  }, [containerRef, isReady]);
};

import { useEffect } from "react";

/** Flip to -1 if the zoom direction feels backwards. */
const DIRECTION = 1;
/** Scales how much one wheel step zooms. Lower is slower. */
const SENSITIVITY = 0.5;

const isTyping = (): boolean => {
  const el = document.activeElement;
  if (!(el instanceof HTMLElement)) return false;
  return (
    el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    el.isContentEditable
  );
};

/**
 * Space + horizontal wheel (the thumb wheel on mice such as the MX Master)
 * zooms the canvas around the cursor. Excalidraw only zooms on Ctrl/Cmd +
 * wheel and pans on a horizontal wheel, so while Space is held we swallow the
 * horizontal wheel event and replay it as a Ctrl + vertical wheel event. That
 * reuses Excalidraw's own zoom-at-cursor handling. A plain thumb wheel keeps
 * panning sideways.
 */
export const useSpaceWheelZoom = (
  containerRef: React.RefObject<HTMLElement | null>,
  isReady: boolean,
): void => {
  useEffect(() => {
    const container = containerRef.current;
    if (!isReady || !container) return;

    let spaceHeld = false;
    let replaying = false;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === "Space") spaceHeld = true;
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === "Space") spaceHeld = false;
    };
    const onBlur = () => {
      spaceHeld = false;
    };

    const onWheel = (event: WheelEvent) => {
      if (replaying || !spaceHeld) return;
      if (event.ctrlKey || event.metaKey) return;
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      if (!(event.target instanceof HTMLCanvasElement) || isTyping()) return;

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

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    window.addEventListener("blur", onBlur, true);
    container.addEventListener("wheel", onWheel, {
      capture: true,
      passive: false,
    });
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
      window.removeEventListener("blur", onBlur, true);
      container.removeEventListener("wheel", onWheel, true);
    };
  }, [containerRef, isReady]);
};

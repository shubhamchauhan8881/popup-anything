import * as React from "react";
import type { DrawerSide } from "../types";

const THRESHOLD = 96;
const FLICK_VELOCITY = 0.5; // px per ms

function canScrollFurther(el: HTMLElement, axis: "x" | "y", towardsEdge: number): boolean {
  // `towardsEdge` is +1 or -1: the direction the finger moves to dismiss.
  // Content can still scroll against that motion if it is not at its start/end.
  const pos = axis === "y" ? el.scrollTop : el.scrollLeft;
  const size = axis === "y" ? el.scrollHeight : el.scrollWidth;
  const view = axis === "y" ? el.clientHeight : el.clientWidth;
  if (size <= view + 1) return false;
  return towardsEdge > 0 ? pos > 0 : pos + view < size - 1;
}

function blockedByScroll(target: EventTarget | null, panel: HTMLElement, axis: "x" | "y", dir: number) {
  let el = target instanceof HTMLElement ? target : null;
  while (el && el !== panel) {
    const style = getComputedStyle(el);
    const overflow = axis === "y" ? style.overflowY : style.overflowX;
    if (/(auto|scroll)/.test(overflow) && canScrollFurther(el, axis, dir)) return true;
    el = el.parentElement;
  }
  return false;
}

/**
 * Drag a panel towards its own edge; close after 96px or a quick flick.
 * Drags from anywhere on the panel, but never while a scrollable area inside can still
 * scroll against the swipe, so scrolling is never fought.
 */
export function useSwipe(
  panelRef: React.RefObject<HTMLElement | null>,
  side: DrawerSide | null,
  enabled: boolean,
  onDismiss: () => void,
) {
  const dismiss = React.useRef(onDismiss);
  dismiss.current = onDismiss;

  React.useEffect(() => {
    const panel = panelRef.current;
    if (!panel || !enabled || !side) return;
    const axis: "x" | "y" = side === "left" || side === "right" ? "x" : "y";
    const dir = side === "right" || side === "bottom" ? 1 : -1;

    let pointer = -1;
    let startX = 0;
    let startY = 0;
    let startT = 0;
    let dragging = false;
    let delta = 0;

    const setDrag = (value: number) => {
      panel.style.setProperty("--pa-dx", axis === "x" ? `${value * dir}px` : "0px");
      panel.style.setProperty("--pa-dy", axis === "y" ? `${value * dir}px` : "0px");
    };
    const reset = () => {
      panel.style.removeProperty("--pa-dx");
      panel.style.removeProperty("--pa-dy");
      panel.removeAttribute("data-dragging");
    };

    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse" || pointer !== -1) return;
      pointer = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      startT = e.timeStamp;
      delta = 0;
      dragging = false;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const along = (axis === "x" ? dx : dy) * dir;
      const across = axis === "x" ? dy : dx;
      if (!dragging) {
        if (Math.max(Math.abs(along), Math.abs(across)) < 8) return;
        if (along <= 0 || Math.abs(across) > Math.abs(along) || blockedByScroll(e.target, panel, axis, dir)) {
          pointer = -1;
          return;
        }
        dragging = true;
        panel.setPointerCapture?.(e.pointerId);
        panel.setAttribute("data-dragging", "");
      }
      delta = Math.max(0, along);
      setDrag(delta);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      pointer = -1;
      if (!dragging) return;
      dragging = false;
      const velocity = delta / Math.max(1, e.timeStamp - startT);
      if (delta >= THRESHOLD || (velocity > FLICK_VELOCITY && delta > 24)) {
        panel.removeAttribute("data-dragging");
        dismiss.current(); // exit animation continues from the dragged position
      } else {
        reset();
      }
    };
    const cancel = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      pointer = -1;
      if (dragging) reset();
      dragging = false;
    };

    panel.addEventListener("pointerdown", down);
    panel.addEventListener("pointermove", move);
    panel.addEventListener("pointerup", up);
    panel.addEventListener("pointercancel", cancel);
    return () => {
      panel.removeEventListener("pointerdown", down);
      panel.removeEventListener("pointermove", move);
      panel.removeEventListener("pointerup", up);
      panel.removeEventListener("pointercancel", cancel);
    };
  }, [panelRef, side, enabled]);
}

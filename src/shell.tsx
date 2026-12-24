import * as React from "react";
import { createPortal } from "react-dom";
import { focusInitial, trapTab } from "./behaviour/focus";
import { applyInert } from "./behaviour/inert";
import { lockScroll } from "./behaviour/scroll-lock";
import { useSwipe } from "./behaviour/swipe";
import { useMediaQuery } from "./behaviour/use-media-query";
import type { DrawerSide, PopupEntry, PopupId } from "./types";

const useIsoLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;
const EXIT_SAFETY_MS = 1200;

type Layout = "center" | DrawerSide | "lightbox";

function Layer({
  entry,
  index,
  isTop,
  dim,
  close,
  finish,
}: {
  entry: PopupEntry;
  index: number;
  isTop: boolean;
  dim: boolean;
  close: (id: PopupId, result?: unknown) => void;
  finish: (id: PopupId) => void;
}) {
  const { id, kind, options, open } = entry;
  const panelRef = React.useRef<HTMLDivElement>(null);
  const breakpoint = options.breakpoint ?? 768;
  const isDesktop = useMediaQuery(`(min-width: ${breakpoint}px)`);

  let layout: Layout;
  if (kind === "lightbox") layout = "lightbox";
  else if (kind === "drawer") layout = options.side ?? "right";
  else if (kind === "drawer-modal") layout = isDesktop ? "center" : "bottom";
  else layout = "center";

  const dismissible = options.closeOnBackdrop !== false || options.closeOnEscape !== false;
  const swipeSide = layout === "center" || layout === "lightbox" ? null : layout;

  const onClose = React.useCallback((result?: unknown) => close(id, result), [close, id]);
  useSwipe(panelRef, swipeSide, open && dismissible && options.swipeToClose !== false, onClose);

  // Focus: remember nothing here (the provider captured it); move in on open, return on unmount.
  React.useEffect(() => {
    const panel = panelRef.current;
    if (panel) focusInitial(panel, panel);
    const returnTo = entry.returnFocusTo;
    return () => {
      // After the commit, so the page behind is no longer inert.
      setTimeout(() => {
        if (returnTo && returnTo.isConnected && !document.activeElement?.closest("[data-popup-root]")) {
          returnTo.focus({ preventScroll: true });
        }
      }, 0);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Exit: stay mounted until the animation ends. If there is no animation, finish at once.
  React.useEffect(() => {
    if (open) return;
    const panel = panelRef.current;
    let done = false;
    const complete = () => {
      if (done) return;
      done = true;
      finish(id);
    };
    const name = panel ? getComputedStyle(panel).animationName : "none";
    if (!panel || !name || name === "none") {
      const t = setTimeout(complete, 0);
      return () => clearTimeout(t);
    }
    const onEnd = (e: AnimationEvent) => {
      if (e.target === panel) complete();
    };
    panel.addEventListener("animationend", onEnd);
    const safety = setTimeout(complete, EXIT_SAFETY_MS);
    return () => {
      panel.removeEventListener("animationend", onEnd);
      clearTimeout(safety);
      // Strict Mode re-runs effects; `done` stays false so the next run schedules again.
    };
  }, [open, finish, id]);

  // Backdrop click must start and end on the backdrop.
  const downOnBackdrop = React.useRef(false);
  const Component = entry.component;
  const state = open ? "open" : "closed";

  return (
    <div
      className={`pa-backdrop${options.backdropClassName ? ` ${options.backdropClassName}` : ""}`}
      data-popup-part="backdrop"
      data-layout={layout}
      data-state={state}
      data-dim={dim ? "true" : "false"}
      data-top={isTop ? "true" : "false"}
      style={{ zIndex: `calc(var(--popup-z-index, 1300) + ${index * 10})` as unknown as number }}
      onPointerDown={(e) => {
        downOnBackdrop.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        const ok = downOnBackdrop.current && e.target === e.currentTarget;
        downOnBackdrop.current = false;
        if (ok && isTop && open && options.closeOnBackdrop !== false) close(id);
      }}
      onKeyDown={(e) => {
        if (isTop && panelRef.current) trapTab(e, panelRef.current);
      }}
    >
      <div
        ref={panelRef}
        className={`pa-panel${options.className ? ` ${options.className}` : ""}`}
        data-popup-part="panel"
        data-kind={kind}
        data-layout={layout}
        data-size={options.size ?? "md"}
        data-state={state}
        role="dialog"
        aria-modal="true"
        aria-label={options.ariaLabel}
        aria-labelledby={options.ariaLabelledBy}
        data-testid={options.testId}
        tabIndex={-1}
        style={options.width ? ({ "--pa-width": options.width } as React.CSSProperties) : undefined}
      >
        <Component {...entry.props} modalId={id} onClose={onClose} />
      </div>
    </div>
  );
}

export function PopupRenderer({
  stack,
  close,
  finish,
}: {
  stack: readonly PopupEntry[];
  close: (id: PopupId, result?: unknown) => void;
  finish: (id: PopupId) => void;
}) {
  const hasStack = stack.length > 0;
  const [root, setRoot] = React.useState<HTMLDivElement | null>(null);

  // The portal root lives at the end of <body> only while something is open.
  useIsoLayoutEffect(() => {
    if (!hasStack) return;
    const el = document.createElement("div");
    el.setAttribute("data-popup-root", "");
    document.body.appendChild(el);
    setRoot(el);
    return () => {
      setRoot(null);
      el.remove();
    };
  }, [hasStack]);

  let topOpenIndex = -1;
  for (let i = stack.length - 1; i >= 0; i--) {
    if (stack[i]!.open) {
      topOpenIndex = i;
      break;
    }
  }
  const topEntry = topOpenIndex >= 0 ? stack[topOpenIndex]! : null;
  const topId = topEntry?.id;
  const topCloseOnEscape = topEntry ? topEntry.options.closeOnEscape !== false : false;
  const dimIndex = topOpenIndex >= 0 ? topOpenIndex : stack.length - 1;

  React.useEffect(() => {
    if (!hasStack) return;
    return lockScroll();
  }, [hasStack]);

  // Escape: top popup only, and not while composing text (IME).
  React.useEffect(() => {
    if (!topId || !topCloseOnEscape) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.isComposing || e.keyCode === 229 || e.defaultPrevented) return;
      e.preventDefault();
      close(topId);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [topId, topCloseOnEscape, close]);

  // Only the top layer is reachable.
  React.useEffect(() => {
    // No open popup left (the last one is animating out): give the page back at once.
    if (!root || !topId) return;
    const active = topId ? (root.querySelector(`[data-popup-id="${topId}"]`) as HTMLElement | null) : null;
    return applyInert(root, active);
  }, [root, topId, stack.length]);

  // Keep the popup above the on-screen keyboard.
  React.useEffect(() => {
    if (!root || !window.visualViewport) return;
    const vv = window.visualViewport;
    const update = () => {
      if (vv.scale === 1 && vv.height < window.innerHeight - 80) {
        root.style.setProperty("--pa-vv-height", `${vv.height}px`);
        root.style.setProperty("--pa-vv-top", `${vv.offsetTop}px`);
      } else {
        root.style.removeProperty("--pa-vv-height");
        root.style.removeProperty("--pa-vv-top");
      }
    };
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, [root]);

  if (!root) return null;
  return createPortal(
    stack.map((entry, index) => (
      <div key={entry.id} data-popup-id={entry.id} className="pa-layer">
        <Layer
          entry={entry}
          index={index}
          isTop={entry.id === topId}
          dim={index === dimIndex}
          close={close}
          finish={finish}
        />
      </div>
    )),
    root,
  );
}


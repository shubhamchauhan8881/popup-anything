import * as React from "react";
import type { LightboxImage, LightboxOptions, ModalChildProps } from "../types";
import { DOUBLE_TAP_SCALE, MAX_SCALE, MIN_SCALE, clamp, clampPan, zoomAround } from "./zoom";

type ViewProps = Pick<
  LightboxOptions,
  "start" | "title" | "thumbnails" | "counter" | "zoom" | "renderImage" | "onIndexChange" | "closeOnBackdrop"
> & { images: LightboxImage[] } & ModalChildProps;

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const ICONS = {
  close: "M6 6l12 12M18 6L6 18",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
};

export function LightboxView({
  images,
  start = 0,
  title,
  thumbnails = true,
  counter = true,
  zoom = true,
  renderImage,
  onIndexChange,
  closeOnBackdrop = true,
  onClose,
}: ViewProps) {
  const last = images.length - 1;
  const [index, setIndex] = React.useState(() => clamp(start, 0, Math.max(0, last)));
  const [view, setView] = React.useState({ scale: 1, tx: 0, ty: 0 });
  const [dragX, setDragX] = React.useState(0);
  const [gesture, setGesture] = React.useState(false);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const thumbsRef = React.useRef<HTMLDivElement>(null);

  const go = React.useCallback(
    (to: number) => {
      const next = clamp(to, 0, last);
      setIndex((current) => {
        if (current !== next) onIndexChange?.(next);
        return next;
      });
      setView({ scale: 1, tx: 0, ty: 0 });
    },
    [last, onIndexChange],
  );

  const size = () => {
    const r = stageRef.current?.getBoundingClientRect();
    return { w: r?.width || 1, h: r?.height || 1, x: r?.left ?? 0, y: r?.top ?? 0 };
  };

  const zoomTo = (next: number, clientX?: number, clientY?: number) => {
    if (!zoom) return;
    const s = size();
    const px = clientX === undefined ? 0 : clientX - s.x - s.w / 2;
    const py = clientY === undefined ? 0 : clientY - s.y - s.h / 2;
    setView((v) => zoomAround(v.scale, v.tx, v.ty, next, px, py, s.w, s.h));
  };

  // Keep the active thumbnail visible.
  React.useEffect(() => {
    const el = thumbsRef.current?.children[index] as HTMLElement | undefined;
    el?.scrollIntoView?.({ block: "nearest", inline: "center" });
  }, [index]);

  // --- pointer gestures -----------------------------------------------------
  const pointers = React.useRef(new Map<number, { x: number; y: number }>());
  const g = React.useRef({
    startX: 0, startY: 0, startT: 0, moved: false,
    pinchDist: 0, pinchScale: 1, lastTap: 0, lastTapX: 0, lastTapY: 0,
  });

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const s = g.current;
    if (pointers.current.size === 1) {
      s.startX = e.clientX; s.startY = e.clientY; s.startT = e.timeStamp; s.moved = false;
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
      s.pinchDist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      s.pinchScale = view.scale;
      s.moved = true;
    }
    setGesture(true);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const p = pointers.current.get(e.pointerId);
    if (!p) return;
    const prev = { ...p };
    p.x = e.clientX; p.y = e.clientY;
    const s = g.current;
    const st = size();

    if (pointers.current.size >= 2 && zoom) {
      const [a, b] = [...pointers.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const cx = (a.x + b.x) / 2 - st.x - st.w / 2;
      const cy = (a.y + b.y) / 2 - st.y - st.h / 2;
      setView((v) => zoomAround(v.scale, v.tx, v.ty, s.pinchScale * (dist / s.pinchDist), cx, cy, st.w, st.h));
      return;
    }

    const dx = e.clientX - s.startX;
    const dy = e.clientY - s.startY;
    if (Math.hypot(dx, dy) > 6) s.moved = true;

    if (view.scale > 1) {
      const mx = e.clientX - prev.x;
      const my = e.clientY - prev.y;
      setView((v) => ({ ...v, ...clampPan(v.tx + mx, v.ty + my, v.scale, st.w, st.h) }));
    } else if (Math.abs(dx) > Math.abs(dy)) {
      // Resist at the first and last photo.
      const atEdge = (dx > 0 && index === 0) || (dx < 0 && index === last);
      setDragX(atEdge ? dx / 4 : dx);
    }
  };

  const endPointer = (e: React.PointerEvent, cancelled = false) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.delete(e.pointerId);
    const s = g.current;
    if (pointers.current.size > 0) return;
    setGesture(false);

    const dx = e.clientX - s.startX;
    const dy = e.clientY - s.startY;
    const dt = Math.max(1, e.timeStamp - s.startT);
    const st = size();
    const wasDragging = dragX !== 0;
    setDragX(0);
    if (cancelled) return;

    if (!s.moved) {
      // A tap: double-tap zooms, a tap on empty space closes.
      const double = e.timeStamp - s.lastTap < 300 && Math.hypot(e.clientX - s.lastTapX, e.clientY - s.lastTapY) < 30;
      s.lastTap = e.timeStamp; s.lastTapX = e.clientX; s.lastTapY = e.clientY;
      if (double) {
        s.lastTap = 0;
        zoomTo(view.scale > 1 ? 1 : DOUBLE_TAP_SCALE, e.clientX, e.clientY);
      } else if (closeOnBackdrop && !(e.target as HTMLElement).closest(".pa-lb-img")) {
        onClose();
      }
      return;
    }
    if (view.scale > 1) return;
    if (wasDragging && (Math.abs(dx) > st.w * 0.2 || Math.abs(dx) / dt > 0.4)) {
      go(index + (dx < 0 ? 1 : -1));
    } else if (dy > 110 && Math.abs(dy) > Math.abs(dx) * 1.5) {
      onClose();
    }
  };

  const onWheel = (e: React.WheelEvent) => {
    if (!zoom) return;
    zoomTo(view.scale * Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case "ArrowLeft": go(index - 1); break;
      case "ArrowRight": go(index + 1); break;
      case "Home": go(0); break;
      case "End": go(last); break;
      case "+": case "=": zoomTo(view.scale * 1.5); break;
      case "-": zoomTo(view.scale / 1.5); break;
      case "0": zoomTo(1); break;
      default: return;
    }
    e.preventDefault();
  };

  const slides: React.ReactNode[] = [];
  for (let i = Math.max(0, index - 1); i <= Math.min(last, index + 1); i++) {
    const image = images[i]!;
    const current = i === index;
    const style: React.CSSProperties = current
      ? {
          transform: `translate3d(${view.tx}px, ${view.ty}px, 0) scale(${view.scale})`,
          transition: gesture ? "none" : undefined,
          cursor: zoom ? (view.scale > 1 ? "grab" : "zoom-in") : undefined,
        }
      : {};
    slides.push(
      <div key={i} className="pa-lb-slide" style={{ left: `${i * 100}%` }} aria-hidden={!current} data-current={current}>
        {renderImage ? (
          renderImage({ image, index: i, style, className: "pa-lb-img", draggable: false })
        ) : (
          <img src={image.src} alt={image.alt ?? ""} className="pa-lb-img" style={style} draggable={false} width={image.width} height={image.height} />
        )}
      </div>,
    );
  }

  const current = images[index];
  return (
    <div className="pa-lb" tabIndex={-1} data-autofocus="" onKeyDown={onKeyDown}>
      <div className="pa-lb-bar">
        <div className="pa-lb-meta">
          {counter && images.length > 0 ? <span className="pa-lb-counter" aria-live="polite">{index + 1} / {images.length}</span> : null}
          {title ? <span className="pa-lb-title">{title}</span> : null}
        </div>
        <div className="pa-lb-actions">
          {zoom ? (
            <>
              <button type="button" className="pa-lb-btn" aria-label="Zoom out" disabled={view.scale <= MIN_SCALE} onClick={() => zoomTo(view.scale / 1.5)}><Icon d={ICONS.minus} /></button>
              <button type="button" className="pa-lb-btn" aria-label="Zoom in" disabled={view.scale >= MAX_SCALE} onClick={() => zoomTo(view.scale * 1.5)}><Icon d={ICONS.plus} /></button>
            </>
          ) : null}
          <button type="button" className="pa-lb-btn" aria-label="Close" onClick={() => onClose()}><Icon d={ICONS.close} /></button>
        </div>
      </div>

      <div
        ref={stageRef}
        className="pa-lb-stage"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => endPointer(e)}
        onPointerCancel={(e) => endPointer(e, true)}
        onWheel={onWheel}
      >
        <div
          className="pa-lb-track"
          data-gesture={gesture}
          style={{ transform: `translate3d(calc(${-index * 100}% + ${dragX}px), 0, 0)` }}
        >
          {slides}
        </div>
        {index > 0 ? (
          <button type="button" className="pa-lb-btn pa-lb-nav" data-side="prev" aria-label="Previous photo" onClick={() => go(index - 1)}><Icon d={ICONS.left} /></button>
        ) : null}
        {index < last ? (
          <button type="button" className="pa-lb-btn pa-lb-nav" data-side="next" aria-label="Next photo" onClick={() => go(index + 1)}><Icon d={ICONS.right} /></button>
        ) : null}
      </div>

      {current?.caption ? <div className="pa-lb-caption">{current.caption}</div> : null}

      {thumbnails && images.length > 1 ? (
        <div className="pa-lb-thumbs" ref={thumbsRef}>
          {images.map((image, i) => (
            <button key={i} type="button" className="pa-lb-thumb" data-active={i === index} aria-label={`Photo ${i + 1}`} aria-current={i === index} onClick={() => go(i)}>
              <img src={image.thumb ?? image.src} alt="" loading="lazy" draggable={false} />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

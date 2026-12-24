import type * as React from "react";

export type PopupId = string;
export type PopupSize = "sm" | "md" | "lg" | "xl" | "full";
export type DrawerSide = "left" | "right" | "top" | "bottom";
export type PopupKind = "modal" | "drawer" | "drawer-modal" | "lightbox";

/** Props injected into every component opened through a popup hook. */
export interface ModalChildProps<Result = unknown> {
  modalId: PopupId;
  /** Close this popup, optionally handing a result back. Safe to call twice. */
  onClose: (result?: Result) => void;
}

/** Options shared by every popup. The popup renders only your component: no header, footer or close button. */
export interface PopupOptions<Result = unknown> {
  /** Width preset. Default `md`. Drawers on the top/bottom edge ignore it (full width). */
  size?: PopupSize;
  /** Any CSS width; wins over `size`. */
  width?: string;
  /** Clicking the backdrop closes the popup. Default `true`. */
  closeOnBackdrop?: boolean;
  /** Escape closes the top popup. Default `true`. */
  closeOnEscape?: boolean;
  /** Names the dialog for screen readers. */
  ariaLabel?: string;
  /** Id of an element inside your component that names the dialog. */
  ariaLabelledBy?: string;
  /** Runs once, after the closing animation, with the result. */
  onClose?: (result?: Result) => void;
  /** Class on the panel (the positioned box around your component). */
  className?: string;
  /** Class on the backdrop. */
  backdropClassName?: string;
  /** `data-testid` on the panel. */
  testId?: string;
}

export interface ModalOptions<Result = unknown> extends PopupOptions<Result> {}

export interface DrawerOptions<Result = unknown> extends PopupOptions<Result> {
  /** Edge the drawer slides in from. Default `right`. */
  side?: DrawerSide;
  /** Swipe towards its own edge to close. Default `true`. */
  swipeToClose?: boolean;
}

export interface DrawerModalOptions<Result = unknown> extends PopupOptions<Result> {
  /** Below this width (px) it is a bottom drawer. Default 768. */
  breakpoint?: number;
  swipeToClose?: boolean;
}

/** Everything the shell reads. Superset of all option types. */
export interface InternalOptions extends PopupOptions<unknown> {
  side?: DrawerSide;
  swipeToClose?: boolean;
  breakpoint?: number;
}

export interface PopupEntry {
  id: PopupId;
  kind: PopupKind;
  component: React.ComponentType<any>;
  props: Record<string, unknown>;
  options: InternalOptions;
  /** false while the exit animation plays */
  open: boolean;
  returnFocusTo: HTMLElement | null;
}

export interface LightboxImage {
  src: string;
  alt?: string;
  caption?: React.ReactNode;
  /** Small image for the thumbnail strip. Defaults to `src`. */
  thumb?: string;
  width?: number;
  height?: number;
}

export interface RenderImageArgs {
  image: LightboxImage;
  index: number;
  style: React.CSSProperties;
  className: string;
  draggable: false;
}

export interface LightboxOptions {
  /** Index to start on. Default 0. */
  start?: number;
  title?: React.ReactNode;
  ariaLabel?: string;
  /** Show the thumbnail strip. Default true. */
  thumbnails?: boolean;
  /** Show the "3 / 7" counter. Default true. */
  counter?: boolean;
  /** Allow zooming. Default true. */
  zoom?: boolean;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  /** Replace the plain <img>, e.g. with next/image. */
  renderImage?: (args: RenderImageArgs) => React.ReactNode;
  onIndexChange?: (index: number) => void;
  onClose?: () => void;
  className?: string;
  testId?: string;
}

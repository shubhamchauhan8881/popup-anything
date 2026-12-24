import * as React from "react";
import { usePopupApi } from "../provider";
import type { LightboxImage, LightboxOptions, PopupId } from "../types";
import { LightboxView } from "./lightbox";

export interface LightboxApi {
  /** Open a full-screen photo viewer. Accepts URLs or image objects. */
  openLightbox(images: ReadonlyArray<string | LightboxImage>, options?: LightboxOptions): PopupId;
  closeLightbox(id: PopupId): void;
}

export function useLightbox(): LightboxApi {
  const api = usePopupApi("useLightbox()");
  return React.useMemo<LightboxApi>(
    () => ({
      openLightbox(images, options = {}) {
        const normalised: LightboxImage[] = images.map((i) => (typeof i === "string" ? { src: i } : i));
        const { onClose, closeOnBackdrop, closeOnEscape, className, testId, ariaLabel, title, ...view } = options;
        return api.open("lightbox", LightboxView, {
          props: { images: normalised, ...view, title, closeOnBackdrop },
          onClose: onClose as ((r?: unknown) => void) | undefined,
          closeOnBackdrop,
          closeOnEscape,
          className,
          testId,
          ariaLabel: ariaLabel ?? (typeof title === "string" ? title : "Photo viewer"),
        });
      },
      closeLightbox: (id) => api.close(id),
    }),
    [api],
  );
}

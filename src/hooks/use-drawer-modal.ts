import * as React from "react";
import { type DrawerModalOpenArgs, usePopupApi } from "../provider";
import type { DrawerModalOptions, PopupId } from "../types";

export interface DrawerModalApi {
  /** Centred modal on desktop, bottom drawer below `breakpoint`. Returns its id. */
  openDrawerModal<C extends React.ComponentType<any>>(
    component: C,
    ...args: DrawerModalOpenArgs<C>
  ): PopupId;
  closeDrawerModal(id: PopupId, result?: unknown): void;
  updateDrawerModal(
    id: PopupId,
    options: Partial<DrawerModalOptions> & { props?: Record<string, unknown> },
  ): void;
  isDrawerModalOpen(id?: PopupId): boolean;
}

/** Responsive: centred modal on desktop, bottom drawer on mobile. Resizing never remounts. */
export function useDrawerModal(): DrawerModalApi {
  const api = usePopupApi("useDrawerModal()");
  return React.useMemo<DrawerModalApi>(
    () => ({
      openDrawerModal: ((component: React.ComponentType<any>, options?: any) =>
        api.open("drawer-modal", component, options)) as DrawerModalApi["openDrawerModal"],
      closeDrawerModal: api.close,
      updateDrawerModal: api.update,
      isDrawerModalOpen: (id) => api.isOpen(id, "drawer-modal"),
    }),
    [api],
  );
}

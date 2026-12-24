import * as React from "react";
import { type DrawerOpenArgs, usePopupApi } from "../provider";
import type { DrawerOptions, PopupId } from "../types";

export interface DrawerApi {
  /** Open `component` in a drawer sliding in from `side` (default right). Returns its id. */
  openDrawer<C extends React.ComponentType<any>>(component: C, ...args: DrawerOpenArgs<C>): PopupId;
  closeDrawer(id: PopupId, result?: unknown): void;
  updateDrawer(
    id: PopupId,
    options: Partial<DrawerOptions> & { props?: Record<string, unknown> },
  ): void;
  isDrawerOpen(id?: PopupId): boolean;
}

/** Always a drawer, from any side. */
export function useDrawer(): DrawerApi {
  const api = usePopupApi("useDrawer()");
  return React.useMemo<DrawerApi>(
    () => ({
      openDrawer: ((component: React.ComponentType<any>, options?: any) =>
        api.open("drawer", component, options)) as DrawerApi["openDrawer"],
      closeDrawer: api.close,
      updateDrawer: api.update,
      isDrawerOpen: (id) => api.isOpen(id, "drawer"),
    }),
    [api],
  );
}

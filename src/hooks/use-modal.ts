import * as React from "react";
import { type ModalOpenArgs, usePopupApi } from "../provider";
import type { ModalOptions, PopupId } from "../types";

export interface ModalApi {
  /** Open `component` in a centred modal on top of the stack. Returns its id. */
  openModal<C extends React.ComponentType<any>>(component: C, ...args: ModalOpenArgs<C>): PopupId;
  closeModal(id: PopupId, result?: unknown): void;
  closeTopModal(result?: unknown): void;
  closeAllModals(): void;
  updateModal(
    id: PopupId,
    options: Partial<ModalOptions> & { props?: Record<string, unknown> },
  ): void;
  /** With an id: is that popup open. Without: is any modal open. */
  isModalOpen(id?: PopupId): boolean;
}

/** Always a centred modal, on every screen size. */
export function useModal(): ModalApi {
  const api = usePopupApi("useModal()");
  return React.useMemo<ModalApi>(
    () => ({
      openModal: ((component: React.ComponentType<any>, options?: any) =>
        api.open("modal", component, options)) as ModalApi["openModal"],
      closeModal: api.close,
      closeTopModal: api.closeTop,
      closeAllModals: api.closeAll,
      updateModal: api.update,
      isModalOpen: (id) => api.isOpen(id, "modal"),
    }),
    [api],
  );
}

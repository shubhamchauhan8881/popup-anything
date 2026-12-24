import * as React from "react";
import { PopupRenderer } from "./shell";
import type {
  DrawerModalOptions,
  DrawerOptions,
  InternalOptions,
  ModalChildProps,
  ModalOptions,
  PopupEntry,
  PopupId,
  PopupKind,
} from "./types";

type AnyComponent = React.ComponentType<any>;
type PropsOf<C> = C extends React.ComponentType<infer P> ? P : never;
type OwnProps<C> = Omit<PropsOf<C>, keyof ModalChildProps>;
type ResultOf<C> = PropsOf<C> extends { onClose: (result?: infer R) => void } ? R : unknown;

/** `props` is required exactly when the component has props of its own. */
export type OpenArgs<C, O> = [keyof OwnProps<C>] extends [never]
  ? [options?: O & { props?: undefined }]
  : [options: O & { props: OwnProps<C> }];

export type ModalOpenArgs<C> = OpenArgs<C, ModalOptions<ResultOf<C>>>;
export type DrawerOpenArgs<C> = OpenArgs<C, DrawerOptions<ResultOf<C>>>;
export type DrawerModalOpenArgs<C> = OpenArgs<C, DrawerModalOptions<ResultOf<C>>>;

type UpdateOptions = Partial<InternalOptions> & { props?: Record<string, unknown> };

/** Internal API shared by every hook. Stable for the life of the provider. */
export interface PopupApi {
  open(
    kind: PopupKind,
    component: AnyComponent,
    options: (InternalOptions & { props?: Record<string, unknown> }) | undefined,
  ): PopupId;
  close(id: PopupId, result?: unknown): void;
  closeTop(result?: unknown): void;
  closeAll(): void;
  update(id: PopupId, options: UpdateOptions): void;
  /** With an id: is it open. Without: is anything of `kind` (or anything) open. */
  isOpen(id?: PopupId, kind?: PopupKind): boolean;
}

export const PopupApiContext = React.createContext<PopupApi | null>(null);
export const PopupStackContext = React.createContext<readonly PopupEntry[]>([]);

let fallbackSeq = 0;
function createId(): PopupId {
  const uuid = (globalThis as { crypto?: Crypto }).crypto?.randomUUID?.();
  if (uuid) return `popup_${uuid}`;
  fallbackSeq += 1;
  return `popup_${Date.now().toString(36)}_${fallbackSeq.toString(36)}`;
}

export function PopupProvider({ children }: { children?: React.ReactNode }) {
  const [stack, setStack] = React.useState<readonly PopupEntry[]>([]);
  /** Ids still open, in opening order. Mutated synchronously so duplicate closes are no-ops. */
  const openIds = React.useRef<Set<PopupId>>(new Set());
  const callbacks = React.useRef(new Map<PopupId, ((r?: unknown) => void) | undefined>());
  const results = React.useRef(new Map<PopupId, unknown>());
  const kinds = React.useRef(new Map<PopupId, PopupKind>());

  const close = React.useCallback((id: PopupId, result?: unknown) => {
    if (!openIds.current.has(id)) return;
    openIds.current.delete(id);
    results.current.set(id, result);
    setStack((prev) => prev.map((e) => (e.id === id ? { ...e, open: false } : e)));
  }, []);

  const api = React.useMemo<PopupApi>(
    () => ({
      open(kind, component, options) {
        const { props, ...rest } = options ?? {};
        const id = createId();
        openIds.current.add(id);
        kinds.current.set(id, kind);
        callbacks.current.set(id, rest.onClose as ((r?: unknown) => void) | undefined);
        const entry: PopupEntry = {
          id,
          kind,
          component,
          props: props ?? {},
          options: rest,
          open: true,
          // Remember focus before it moves into the popup.
          returnFocusTo:
            typeof document === "undefined"
              ? null
              : (document.activeElement as HTMLElement | null),
        };
        setStack((prev) => [...prev, entry]);
        return id;
      },
      close,
      closeTop(result) {
        const ids = [...openIds.current];
        const top = ids[ids.length - 1];
        if (top) close(top, result);
      },
      closeAll() {
        for (const id of [...openIds.current].reverse()) close(id);
      },
      update(id, { props, ...options }) {
        setStack((prev) =>
          prev.map((e) =>
            e.id === id
              ? {
                  ...e,
                  props: props ? { ...e.props, ...props } : e.props,
                  options: { ...e.options, ...options },
                }
              : e,
          ),
        );
        if ("onClose" in options) callbacks.current.set(id, options.onClose as never);
      },
      isOpen(id, kind) {
        if (id) return openIds.current.has(id);
        if (!kind) return openIds.current.size > 0;
        for (const open of openIds.current) if (kinds.current.get(open) === kind) return true;
        return false;
      },
    }),
    [close],
  );

  /** Called by the renderer once the exit animation is done. Fires `onClose` once. */
  const finish = React.useCallback((id: PopupId) => {
    const cb = callbacks.current.get(id);
    const result = results.current.get(id);
    callbacks.current.delete(id);
    results.current.delete(id);
    kinds.current.delete(id);
    setStack((prev) => prev.filter((e) => e.id !== id));
    cb?.(result);
  }, []);

  return (
    <PopupApiContext.Provider value={api}>
      <PopupStackContext.Provider value={stack}>
        {children}
        <PopupRenderer stack={stack} close={close} finish={finish} />
      </PopupStackContext.Provider>
    </PopupApiContext.Provider>
  );
}

export function usePopupApi(hook = "popup-anything hooks"): PopupApi {
  const api = React.useContext(PopupApiContext);
  if (!api) {
    throw new Error(
      `${hook} must be used inside <ModalProvider>. Wrap your app: <ModalProvider><App /></ModalProvider>.`,
    );
  }
  return api;
}

/** The live stack, for advanced use (e.g. showing how many popups are open). */
export function usePopupStack(): readonly PopupEntry[] {
  return React.useContext(PopupStackContext);
}

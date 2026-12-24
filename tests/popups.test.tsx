import * as React from "react";
import { renderToString } from "react-dom/server";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ModalProvider, useDrawer, useDrawerModal, useModal, type ModalChildProps } from "../src";
import { useLightbox } from "../src/lightbox";

afterEach(cleanup);

function Hello({ name, onClose }: { name: string } & ModalChildProps<string>) {
  return (
    <div>
      <p>Hello {name}</p>
      <button onClick={() => onClose("done")}>finish</button>
    </div>
  );
}
function Plain() {
  return <p>plain</p>;
}

let api!: ReturnType<typeof useModal> & ReturnType<typeof useDrawer> & ReturnType<typeof useDrawerModal> & ReturnType<typeof useLightbox>;
function Grab() {
  api = { ...useModal(), ...useDrawer(), ...useDrawerModal(), ...useLightbox() };
  return <button>page</button>;
}
const setup = () => render(<ModalProvider><Grab /></ModalProvider>);
const tick = () => act(async () => { await new Promise((r) => setTimeout(r, 10)); });

describe("modal", () => {
  it("renders only the component and returns the result once", async () => {
    setup();
    const onClose = vi.fn();
    act(() => { api.openModal(Hello, { props: { name: "Ann" }, onClose }); });
    expect(screen.getByText("Hello Ann")).toBeTruthy();
    expect(document.querySelector("[data-popup-part=panel]")!.children).toHaveLength(1);
    fireEvent.click(screen.getByText("finish"));
    fireEvent.click(screen.getByText("finish"));
    await tick();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledWith("done");
    expect(screen.queryByText("Hello Ann")).toBeNull();
    expect(document.querySelector("[data-popup-root]")).toBeNull();
  });

  it("closes on backdrop and Escape, and can opt out", async () => {
    setup();
    act(() => { api.openModal(Plain); });
    const backdrop = () => document.querySelector("[data-popup-part=backdrop]")!;
    fireEvent.pointerDown(backdrop()); fireEvent.click(backdrop());
    await tick();
    expect(screen.queryByText("plain")).toBeNull();

    act(() => { api.openModal(Plain, { closeOnBackdrop: false, closeOnEscape: false }); });
    fireEvent.pointerDown(backdrop()); fireEvent.click(backdrop());
    fireEvent.keyDown(document, { key: "Escape" });
    await tick();
    expect(screen.getByText("plain")).toBeTruthy();
  });

  it("does not close when a click starts inside the panel", async () => {
    setup();
    act(() => { api.openModal(Plain); });
    fireEvent.pointerDown(screen.getByText("plain"));
    fireEvent.click(document.querySelector("[data-popup-part=backdrop]")!);
    await tick();
    expect(screen.getByText("plain")).toBeTruthy();
  });
});

describe("stack", () => {
  it("stacks drawers and modals, Escape closes one at a time, only the top is dimmed", async () => {
    setup();
    const order: string[] = [];
    act(() => {
      api.openDrawer(Plain, { side: "left", onClose: () => order.push("drawer") });
      api.openModal(Plain, { onClose: () => order.push("modal1") });
      api.openModal(Plain, { onClose: () => order.push("modal2") });
    });
    const backdrops = () => [...document.querySelectorAll<HTMLElement>("[data-popup-part=backdrop]")];
    expect(backdrops()).toHaveLength(3);
    expect(backdrops().map((b) => b.dataset.dim)).toEqual(["false", "false", "true"]);
    const z = backdrops().map((b) => b.style.zIndex);
    expect(new Set(z).size).toBe(3);

    fireEvent.keyDown(document, { key: "Escape" }); await tick();
    expect(order).toEqual(["modal2"]);
    fireEvent.keyDown(document, { key: "Escape" }); await tick();
    fireEvent.keyDown(document, { key: "Escape" }); await tick();
    expect(order).toEqual(["modal2", "modal1", "drawer"]);
  });

  it("closeAllModals-style API and isOpen", async () => {
    setup();
    let id = "";
    act(() => { id = api.openModal(Plain); });
    expect(api.isModalOpen(id)).toBe(true);
    act(() => { api.closeAllModals(); });
    expect(api.isModalOpen(id)).toBe(false);
    await tick();
  });

  it("scroll lock is released only after the last popup", async () => {
    setup();
    let a = "", b = "";
    act(() => { a = api.openModal(Plain); b = api.openDrawer(Plain); });
    expect(document.body.style.overflow).toBe("hidden");
    act(() => api.closeModal(a)); await tick();
    expect(document.body.style.overflow).toBe("hidden");
    act(() => api.closeDrawer(b)); await tick();
    expect(document.body.style.overflow).toBe("");
  });

  it("makes the page and lower layers inert, and restores them", async () => {
    setup();
    act(() => { api.openModal(Plain); api.openModal(Plain); });
    const layers = [...document.querySelectorAll("[data-popup-id]")];
    expect(layers[0]!.hasAttribute("inert")).toBe(true);
    expect(layers[1]!.hasAttribute("inert")).toBe(false);
    expect(screen.getByText("page").closest("[inert]")).toBeTruthy();
    act(() => api.closeAllModals()); await tick();
    expect(document.querySelector("[inert]")).toBeNull();
  });
});

describe("drawer", () => {
  it.each(["left", "right", "top", "bottom"] as const)("side %s", (side) => {
    setup();
    act(() => { api.openDrawer(Plain, { side, size: "lg" }); });
    const panel = document.querySelector("[data-popup-part=panel]")!;
    expect(panel.getAttribute("data-layout")).toBe(side);
    expect(panel.getAttribute("data-size")).toBe("lg");
  });
});

describe("drawer-modal", () => {
  it("switches layout without remounting", async () => {
    let matches = true;
    const listeners = new Set<() => void>();
    window.matchMedia = ((q: string) => ({
      get matches() { return matches; }, media: q,
      addEventListener: (_: string, l: () => void) => listeners.add(l),
      removeEventListener: (_: string, l: () => void) => listeners.delete(l),
    })) as unknown as typeof window.matchMedia;

    function Form() {
      const [v, setV] = React.useState("");
      return <input aria-label="f" value={v} onChange={(e) => setV(e.target.value)} />;
    }
    setup();
    act(() => { api.openDrawerModal(Form); });
    const panel = () => document.querySelector("[data-popup-part=panel]")!;
    expect(panel().getAttribute("data-layout")).toBe("center");
    fireEvent.change(screen.getByLabelText("f"), { target: { value: "typed" } });
    const input = screen.getByLabelText("f");
    matches = false;
    act(() => listeners.forEach((l) => l()));
    expect(panel().getAttribute("data-layout")).toBe("bottom");
    expect(screen.getByLabelText("f")).toBe(input);
    expect((input as HTMLInputElement).value).toBe("typed");
  });
});

describe("focus", () => {
  it("focuses [data-autofocus], traps Tab, and returns focus", async () => {
    setup();
    const opener = screen.getByText("page");
    opener.focus();
    function Form() {
      return (<div><button>a</button><input data-autofocus aria-label="x" /><button>b</button></div>);
    }
    act(() => { api.openModal(Form); });
    expect(document.activeElement).toBe(screen.getByLabelText("x"));
    screen.getByText("b").focus();
    fireEvent.keyDown(screen.getByText("b"), { key: "Tab" });
    expect(document.activeElement).toBe(screen.getByText("a"));
    act(() => api.closeAllModals());
    await tick(); await tick();
    expect(document.activeElement).toBe(opener);
  });
});

describe("lightbox", () => {
  it("opens, navigates with keys, shows counter, closes", async () => {
    setup();
    const onIndexChange = vi.fn();
    act(() => { api.openLightbox(["/a.jpg", { src: "/b.jpg", caption: "Second" }, "/c.jpg"], { start: 0, onIndexChange }); });
    expect(screen.getByText("1 / 3")).toBeTruthy();
    expect(document.querySelectorAll(".pa-lb-img")).toHaveLength(2); // current + neighbour only
    fireEvent.keyDown(document.querySelector(".pa-lb")!, { key: "ArrowRight" });
    expect(screen.getByText("2 / 3")).toBeTruthy();
    expect(screen.getByText("Second")).toBeTruthy();
    expect(onIndexChange).toHaveBeenCalledWith(1);
    fireEvent.click(screen.getByLabelText("Close"));
    await tick();
    expect(document.querySelector(".pa-lb")).toBeNull();
  });
});

describe("provider and SSR", () => {
  it("throws a clear error without the provider", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Grab />)).toThrow(/ModalProvider/);
    spy.mockRestore();
  });
  it("renders nothing popup-related on the server", () => {
    const html = renderToString(<ModalProvider><p>hi</p></ModalProvider>);
    expect(html).toBe("<p>hi</p>");
  });
  it("works in StrictMode", async () => {
    render(<React.StrictMode><ModalProvider><Grab /></ModalProvider></React.StrictMode>);
    const onClose = vi.fn();
    act(() => { api.openModal(Plain, { onClose }); });
    act(() => api.closeTopModal()); await tick();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("types", () => {
  it("props are required exactly when the component has own props", () => {
    function Needs(_: { id: number } & ModalChildProps) { return null; }
    const f = (m: ReturnType<typeof useModal>) => {
      m.openModal(Plain);
      m.openModal(Needs, { props: { id: 1 } });
      // @ts-expect-error missing props
      m.openModal(Needs);
      // @ts-expect-error wrong prop type
      m.openModal(Needs, { props: { id: "x" } });
    };
    expect(f).toBeTypeOf("function");
  });
});

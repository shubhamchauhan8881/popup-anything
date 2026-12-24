import * as React from "react";
import { useDrawer, useDrawerModal, useModal, type ModalChildProps } from "../src";
import { useLightbox } from "../src/lightbox";

/* ---------- components that get opened (they own their whole look) ---------- */

function Card({ title, children, onClose }: { title: string; children?: React.ReactNode } & ModalChildProps) {
  return (
    <div className="pa-surface card">
      <div className="card-head">
        <h2>{title}</h2>
        <button className="x" aria-label="Close" onClick={() => onClose()}>×</button>
      </div>
      <div className="card-body">{children}</div>
    </div>
  );
}

function EditUser({ name, onClose }: { name: string } & ModalChildProps<{ name: string }>) {
  const [value, setValue] = React.useState(name);
  return (
    <div className="pa-surface card">
      <div className="card-head"><h2>Edit user</h2></div>
      <div className="card-body">
        <label className="field">
          Name
          <input data-autofocus value={value} onChange={(e) => setValue(e.target.value)} />
        </label>
      </div>
      <div className="card-foot">
        <button className="btn ghost" onClick={() => onClose()}>Cancel</button>
        <button className="btn" onClick={() => onClose({ name: value })}>Save</button>
      </div>
    </div>
  );
}

function Stacker({ depth, onClose }: { depth: number } & ModalChildProps) {
  const { openModal } = useModal();
  const { openDrawer } = useDrawer();
  return (
    <div className="pa-surface card">
      <div className="card-head">
        <h2>Popup #{depth}</h2>
        <button className="x" aria-label="Close" onClick={() => onClose()}>×</button>
      </div>
      <div className="card-body">
        <p>Each popup stacks above the last. Only the top one reacts to Escape, and only the top backdrop is dimmed.</p>
        <div className="row">
          <button className="btn" onClick={() => openModal(Stacker, { props: { depth: depth + 1 }, size: "sm" })}>Open a modal</button>
          <button className="btn ghost" onClick={() => openDrawer(Filters, { side: "left", size: "sm" })}>Open a drawer</button>
        </div>
      </div>
    </div>
  );
}

function Filters({ onClose }: ModalChildProps) {
  return (
    <div className="pa-surface sheet" style={{ borderRadius: 0 }}>
      <div className="card-head">
        <h2>Filters</h2>
        <button className="x" aria-label="Close" onClick={() => onClose()}>×</button>
      </div>
      <div className="card-body">
        {["Under $100", "Free delivery", "In stock", "Top rated"].map((f) => (
          <label key={f} className="check"><input type="checkbox" /> {f}</label>
        ))}
        <div className="long">
          {Array.from({ length: 30 }, (_, i) => <p key={i}>Scrolls inside the drawer, item {i + 1}</p>)}
        </div>
      </div>
    </div>
  );
}

const photos = [
  { src: "https://picsum.photos/seed/pa1/1600/1000", thumb: "https://picsum.photos/seed/pa1/160/100", caption: "Living room" },
  { src: "https://picsum.photos/seed/pa2/1600/1000", thumb: "https://picsum.photos/seed/pa2/160/100", caption: "Kitchen" },
  { src: "https://picsum.photos/seed/pa3/1000/1500", thumb: "https://picsum.photos/seed/pa3/160/100", caption: "Bedroom (portrait)" },
  { src: "https://picsum.photos/seed/pa4/1600/1000", thumb: "https://picsum.photos/seed/pa4/160/100", caption: "Garden" },
  { src: "https://picsum.photos/seed/pa5/1600/1000", thumb: "https://picsum.photos/seed/pa5/160/100", caption: "Entrance" },
];

/* ---------- demo sections ---------- */

type Demo = { id: string; title: string; text: string; code: string; actions: { label: string; run: () => void }[] };

export function App() {
  const { openModal } = useModal();
  const { openDrawer } = useDrawer();
  const { openDrawerModal } = useDrawerModal();
  const { openLightbox } = useLightbox();
  const [last, setLast] = React.useState<string>("nothing yet");
  const [dark, setDark] = React.useState(false);

  React.useEffect(() => {
    document.documentElement.setAttribute("data-popup-theme", dark ? "dark" : "light");
    document.body.dataset.theme = dark ? "dark" : "light";
  }, [dark]);

  const demos: Demo[] = [
    {
      id: "modal",
      title: "useModal()",
      text: "Always a centred modal. You pass a component; it renders exactly that and gets modalId and onClose. The result reaches onClose once.",
      code: `const { openModal } = useModal();

openModal(EditUser, {
  props: { name: "Ada" },
  size: "sm",
  onClose: (result) => setLast(result),
});`,
      actions: [
        { label: "Open modal", run: () => openModal(EditUser, { props: { name: "Ada Lovelace" }, size: "sm", onClose: (r) => setLast(r ? `saved "${r.name}"` : "cancelled") }) },
        { label: "No backdrop close", run: () => openModal(Card, { props: { title: "Sticky" , children: "Backdrop and Escape are off. Use the ×." }, size: "sm", closeOnBackdrop: false, closeOnEscape: false }) },
        { label: "Custom width", run: () => openModal(Card, { props: { title: "720px wide", children: "width: '720px' wins over size." }, width: "720px" }) },
      ],
    },
    {
      id: "drawer",
      title: "useDrawer()",
      text: "Always a drawer, from any side. Swipe it towards its edge on touch screens to close.",
      code: `const { openDrawer } = useDrawer();

openDrawer(Filters, { side: "left", size: "sm" });`,
      actions: (["right", "left", "top", "bottom"] as const).map((side) => ({
        label: side,
        run: () => openDrawer(Filters, { side, size: side === "left" || side === "right" ? "sm" : "md" }),
      })),
    },
    {
      id: "drawer-modal",
      title: "useDrawerModal()",
      text: "A centred modal on desktop and a bottom drawer on mobile. Resize the window with it open: what you typed stays.",
      code: `const { openDrawerModal } = useDrawerModal();

openDrawerModal(EditUser, {
  props: { name: "Ada" },
  breakpoint: 768,
});`,
      actions: [
        { label: "Open (768px)", run: () => openDrawerModal(EditUser, { props: { name: "Grace Hopper" } }) },
        { label: "Open (1100px)", run: () => openDrawerModal(EditUser, { props: { name: "Alan Turing" }, breakpoint: 1100 }) },
      ],
    },
    {
      id: "stack",
      title: "Stacked by default",
      text: "Open a modal from a modal, or a drawer from a modal. z-index follows the stack, Escape closes one at a time, focus returns to where you were.",
      code: `// no extra setup: everything shares one stack
openModal(A);   // opens above the page
openDrawer(B);  // opens above A
openModal(C);   // opens above B`,
      actions: [{ label: "Start stacking", run: () => openModal(Stacker, { props: { depth: 1 }, size: "sm" }) }],
    },
    {
      id: "lightbox",
      title: "useLightbox()",
      text: "Swipe, arrow keys, pinch / double-tap / wheel zoom, drag when zoomed, thumbnails, captions. A separate import, so it costs nothing if unused.",
      code: `import { useLightbox } from "popup-anything/lightbox";

const { openLightbox } = useLightbox();
openLightbox(photos, { start: 1, title: "Listing" });`,
      actions: [
        { label: "Open gallery", run: () => openLightbox(photos, { title: "Listing photos" }) },
        { label: "Start at photo 3", run: () => openLightbox(photos, { start: 2, thumbnails: false }) },
      ],
    },
  ];

  return (
    <main>
      <header className="hero">
        <button className="theme" onClick={() => setDark((d) => !d)}>{dark ? "Light" : "Dark"} mode</button>
        <h1>popup-anything</h1>
        <p>Stacked modals, drawers and a lightbox for React. Headless: you bring the component, we bring the behaviour. Zero dependencies.</p>
        <pre className="install">npm install popup-anything</pre>
        <p className="last">Last result: <b>{last}</b></p>
      </header>

      {demos.map((d) => (
        <section key={d.id} className="demo" id={d.id}>
          <div>
            <h2>{d.title}</h2>
            <p>{d.text}</p>
            <div className="row">
              {d.actions.map((a) => (
                <button key={a.label} className="btn" onClick={a.run}>{a.label}</button>
              ))}
            </div>
          </div>
          <pre className="code"><code>{d.code}</code></pre>
        </section>
      ))}

      <section className="demo">
        <div>
          <h2>Setup</h2>
          <p>Wrap the app once. Every hook uses that one context.</p>
        </div>
        <pre className="code"><code>{`import { ModalProvider } from "popup-anything";
import "popup-anything/style.css";

<ModalProvider>
  <App />
</ModalProvider>`}</code></pre>
      </section>
    </main>
  );
}

# popup-anything

**Stacked modals, drawers, a responsive drawer-modal and a lightbox for React and Next.js.**
Headless: you bring the component, popup-anything brings the behaviour. Zero dependencies.

```tsx
const { openModal } = useModal();

openModal(EditUser, { props: { id: 25 }, size: "md", onClose: (result) => console.log(result) });
```

- **Opened from code.** Call `openModal(...)` from an event handler. No `isOpen` state, no JSX per popup.
- **Headless.** The popup renders exactly the component you pass. No built-in header, footer or close button.
- **Stacked by default.** Open a popup from a popup. One shared stack, correct `z-index`, Escape closes one at a time.
- **Typed.** Missing or wrong `props` is a compile error. The result type flows from your component to `onClose`.
- **Accessible.** Focus trap, focus return, inert background, `role="dialog"`, scroll lock, reduced motion.
- **Small.** ESM only, React is the only peer dependency, and the lightbox is a separate import you only pay for if you use it.

---

## Contents

- [Install](#install)
- [Setup](#setup)
  - [Next.js (App Router)](#nextjs-app-router)
  - [Next.js (Pages Router)](#nextjs-pages-router)
  - [Vite, Remix and others](#vite-remix-and-others)
- [Quick start](#quick-start)
- [The component you open](#the-component-you-open)
- [Hooks](#hooks)
  - [`useModal()`](#usemodal)
  - [`useDrawer()`](#usedrawer)
  - [`useDrawerModal()`](#usedrawermodal)
  - [`useLightbox()`](#uselightbox)
- [Options](#options)
- [Stacking](#stacking)
- [Getting a result back](#getting-a-result-back)
- [Updating an open popup](#updating-an-open-popup)
- [Styling and theming](#styling-and-theming)
- [Recipes](#recipes)
- [Accessibility and behaviour](#accessibility-and-behaviour)
- [TypeScript](#typescript)
- [FAQ and troubleshooting](#faq-and-troubleshooting)
- [Browser support](#browser-support)
- [Development](#development)
- [For AI tools](#for-ai-tools)
- [License](#license)

---

## Install

```bash
npm install popup-anything
# or
pnpm add popup-anything
yarn add popup-anything
bun add popup-anything
```

Requires `react` and `react-dom` 18 or newer (React 19 works too).

## Setup

Wrap your app **once** in `ModalProvider` and import the stylesheet **once**. Every hook uses that one context, and throws a clear error if the provider is missing.

### Next.js (App Router)

Hooks run in the browser, so the provider lives in a client component.

```tsx
// app/providers.tsx
"use client";

import { ModalProvider } from "popup-anything";
import "popup-anything/style.css";

export function Providers({ children }: { children: React.ReactNode }) {
  return <ModalProvider>{children}</ModalProvider>;
}
```

```tsx
// app/layout.tsx
import { Providers } from "./providers";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
```

Any file that calls `useModal()`, `useDrawer()` and friends needs `"use client"` at the top.

### Next.js (Pages Router)

```tsx
// pages/_app.tsx
import type { AppProps } from "next/app";
import { ModalProvider } from "popup-anything";
import "popup-anything/style.css";

export default function App({ Component, pageProps }: AppProps) {
  return (
    <ModalProvider>
      <Component {...pageProps} />
    </ModalProvider>
  );
}
```

### Vite, Remix and others

```tsx
// main.tsx
import { createRoot } from "react-dom/client";
import { ModalProvider } from "popup-anything";
import "popup-anything/style.css";
import { App } from "./App";

createRoot(document.getElementById("root")!).render(
  <ModalProvider>
    <App />
  </ModalProvider>,
);
```

## Quick start

```tsx
"use client";

import { useModal, type ModalChildProps } from "popup-anything";

// 1. A normal component. It receives its own props plus `modalId` and `onClose`.
function EditUser({ id, onClose }: { id: number } & ModalChildProps<{ saved: boolean }>) {
  return (
    <div className="pa-surface" style={{ padding: 24 }}>
      <h2>Edit user #{id}</h2>
      <button onClick={() => onClose({ saved: true })}>Save</button>
      <button onClick={() => onClose()}>Cancel</button>
    </div>
  );
}

// 2. Open it from anywhere.
export function Page() {
  const { openModal } = useModal();

  return (
    <button
      onClick={() =>
        openModal(EditUser, {
          props: { id: 25 },
          onClose: (result) => console.log(result), // { saved: true } or undefined
        })
      }
    >
      Edit
    </button>
  );
}
```

## The component you open

Popups are **headless**. popup-anything provides the backdrop, positioning, animation, focus handling and stacking. **Your component provides everything inside**: the look, any title, any buttons, any close button.

Your component receives its own props plus two injected props:

```ts
interface ModalChildProps<Result = unknown> {
  /** This popup's id, the same value openModal returned. */
  modalId: string;
  /** Close this popup, optionally handing a result back. Safe to call twice. */
  onClose: (result?: Result) => void;
}
```

Things to know:

- **There is no built-in close button.** Close from your own button with `onClose()`, and/or leave `closeOnBackdrop` and `closeOnEscape` on (they are on by default).
- The panel has **no background, border or padding**. Style your root element, or add the class `pa-surface` for a ready-made card (background, text colour, border, radius, shadow, dark mode).
- Put `data-autofocus` on an element to choose what gets focus first. Otherwise the first focusable control gets it, else the panel itself.
- Your component can call `useModal()` or `useDrawer()` itself to open further popups above it.

## Hooks

All hooks return stable functions. Calling a hook never causes a re-render when popups open or close elsewhere.

### `useModal()`

Always a **centred modal**, on every screen size.

```tsx
const {
  openModal,       // (Component, options?) => id
  closeModal,      // (id, result?) => void
  closeTopModal,   // (result?) => void
  closeAllModals,  // () => void
  updateModal,     // (id, { props?, ...options }) => void
  isModalOpen,     // (id?) => boolean
} = useModal();

const id = openModal(EditUser, { props: { id: 25 }, size: "lg" });
closeModal(id, { saved: false });
```

`isModalOpen(id)` tells you whether that popup is open. `isModalOpen()` tells you whether any modal is open.

### `useDrawer()`

Always a **drawer**, sliding in from any side.

```tsx
const { openDrawer, closeDrawer, updateDrawer, isDrawerOpen } = useDrawer();

openDrawer(Filters, { side: "left", size: "sm" });
openDrawer(Cart, { side: "right", size: "md" });
openDrawer(Notifications, { side: "top" });
openDrawer(ShareSheet, { side: "bottom" });
```

| Side | Position | Size |
|---|---|---|
| `right` (default) | right edge, full height | width from `size` |
| `left` | left edge, full height | width from `size` |
| `top` | top edge, full width | height of its content, max 92% of the screen |
| `bottom` | bottom edge, full width | height of its content, max 92% of the screen |

Below 768 px, left and right drawers fill the screen width. A small navigation drawer can keep a slimmer width with `width: "85vw"`.

On touch screens, drawers can be **swiped towards their own edge** to close (after 96 px, or a quick flick). Swipes never fight scrolling: a swipe is ignored while a scrollable area inside can still scroll in that direction. Turn it off with `swipeToClose: false`.

Make your component fill the drawer and scroll its own content:

```tsx
function Filters({ onClose }: ModalChildProps) {
  return (
    <aside className="pa-surface" style={{ height: "100%", display: "flex", flexDirection: "column", borderRadius: 0 }}>
      <header>...</header>
      <div style={{ flex: 1, overflow: "auto" }}>...</div>
    </aside>
  );
}
```

### `useDrawerModal()`

**Responsive**: a centred modal on desktop, a bottom drawer on mobile.

```tsx
const { openDrawerModal, closeDrawerModal, updateDrawerModal, isDrawerModalOpen } = useDrawerModal();

openDrawerModal(EditAddress, { props: { id: 7 }, breakpoint: 768 });
```

Below `breakpoint` (default `768` px) it is a bottom drawer, at or above it a centred modal. If the window is resized while it is open, **only the layout changes**. Your component stays mounted, so a half-filled form is never lost.

### `useLightbox()`

A full-screen photo viewer. It is a **separate import**, so apps that do not use it do not download it.

```tsx
import { useLightbox } from "popup-anything/lightbox";

const { openLightbox, closeLightbox } = useLightbox();

openLightbox(
  [
    "/photos/1.jpg",
    { src: "/photos/2.jpg", thumb: "/photos/2-small.jpg", caption: "Kitchen", alt: "The kitchen" },
  ],
  { start: 1, title: "Listing photos" },
);
```

- Images are URL strings or `LightboxImage` objects: `{ src, alt?, caption?, thumb?, width?, height? }`.
- **Interactions:** swipe, arrow keys, Home/End, `+` / `-` / `0` to zoom, mouse wheel zoom, pinch, double-tap or double-click zoom, drag when zoomed, swipe down to close, thumbnail strip, "3 / 7" counter, captions.
- Only the current and neighbouring photos are mounted, so large galleries stay light. It stops at the first and last photo.
- Unlike the other popups, the lightbox has its own built-in close, zoom and navigation buttons.

| Option | Default | Meaning |
|---|---|---|
| `start` | `0` | Index to open on |
| `title` | none | Shown in the top bar, also used as the accessible name |
| `ariaLabel` | `"Photo viewer"` | Accessible name (wins over `title`) |
| `thumbnails` | `true` | Show the thumbnail strip |
| `counter` | `true` | Show "3 / 7" |
| `zoom` | `true` | Allow zoom and the zoom buttons |
| `closeOnBackdrop` | `true` | Tapping empty space closes |
| `closeOnEscape` | `true` | Escape closes |
| `renderImage` | plain `<img>` | Render images yourself, for example with `next/image` |
| `onIndexChange(index)` | none | Called when the photo changes |
| `onClose()` | none | Called once, after the exit animation |
| `className`, `testId` | none | On the panel |

**With `next/image`:**

```tsx
import Image from "next/image";

openLightbox(photos, {
  renderImage: ({ image, style, className }) => (
    <Image
      src={image.src}
      alt={image.alt ?? ""}
      width={image.width ?? 1600}
      height={image.height ?? 1000}
      style={style}        // required: zoom and pan use it
      className={className} // required
      draggable={false}
    />
  ),
});
```

## Options

Shared by `openModal`, `openDrawer` and `openDrawerModal`:

| Option | Type | Default | Meaning |
|---|---|---|---|
| `props` | object | none | Props for your component. **Required** when it has props of its own, and checked by TypeScript |
| `size` | `"sm" \| "md" \| "lg" \| "xl" \| "full"` | `"md"` | See the size table below |
| `width` | string | none | Any CSS width, for example `"720px"` or `"85vw"`. Wins over `size` |
| `closeOnBackdrop` | boolean | `true` | Clicking the backdrop closes. The click must start and end on the backdrop, so selecting text and releasing outside does not close it |
| `closeOnEscape` | boolean | `true` | Escape closes the **top** popup. Ignored while composing text with an IME |
| `ariaLabel` | string | none | Accessible name for screen readers. Give one, or use `ariaLabelledBy` |
| `ariaLabelledBy` | string | none | Id of an element inside your component that names the dialog |
| `onClose` | `(result?) => void` | none | Runs **once**, after the exit animation, with whatever your component passed to its `onClose` |
| `className` | string | none | Class on the panel, the positioned box around your component |
| `backdropClassName` | string | none | Class on the backdrop |
| `testId` | string | none | `data-testid` on the panel |

Drawer only:

| Option | Type | Default | Meaning |
|---|---|---|---|
| `side` | `"left" \| "right" \| "top" \| "bottom"` | `"right"` | The edge it slides in from |
| `swipeToClose` | boolean | `true` | Swipe towards its own edge to close |

Drawer-modal only:

| Option | Type | Default | Meaning |
|---|---|---|---|
| `breakpoint` | number (px) | `768` | Below this width it is a bottom drawer |
| `swipeToClose` | boolean | `true` | Swipe to close, in its bottom-drawer layout |

**Sizes** (px, from 768 px and up; below that, popups use the available width):

| Size | Modal | Drawer (left / right) |
|---|---|---|
| `sm` | 400 | 400 |
| `md` | 560 | 640 |
| `lg` | 720 | 720 |
| `xl` | 960 | 960 |
| `full` | screen minus 32 px each side | whole screen |

Top and bottom drawers are always full width; use `width` or your own component's styles to limit their content.

## Stacking

There is **one stack** for every popup type. You never choose between "stacked" and "normal" hooks:

```tsx
const { openModal } = useModal();
const { openDrawer } = useDrawer();

openDrawer(Cart);   // opens above the page
openModal(Checkout); // opens above the drawer
// from inside Checkout: openModal(Terms) opens above Checkout
```

The stack guarantees:

- **Layering.** `z-index` is `calc(var(--popup-z-index, 1300) + 10 * position)`, recomputed from the current order.
- **Only the top popup reacts** to Escape and to backdrop clicks.
- **One dim.** Only the top backdrop is coloured, so three popups are not three times darker.
- **Focus.** Tab is trapped in the top popup. When it closes, focus returns to the element that opened it.
- **Everything below is inert** (not focusable, not clickable, hidden from screen readers) until it is on top again.
- **Scroll lock** is released only after the last popup closes.

Close helpers: `closeModal(id)` / `closeDrawer(id)` / `closeDrawerModal(id)` close one popup, `closeTopModal()` closes whichever is on top, `closeAllModals()` closes everything (each popup's `onClose` still runs once).

## Getting a result back

Whatever your component passes to its injected `onClose` reaches the `onClose` option that opened it, after the exit animation, exactly once, no matter how the popup closes (your button, backdrop, Escape, swipe, `closeModal(id)`, `closeAllModals()`). If it was closed without a result, the value is `undefined`.

The result type comes from your component, so nothing needs to be declared at the call site:

```tsx
function PickColour({ onClose }: ModalChildProps<"red" | "green" | "blue">) {
  return (
    <div className="pa-surface" style={{ padding: 16 }}>
      {(["red", "green", "blue"] as const).map((c) => (
        <button key={c} onClick={() => onClose(c)}>{c}</button>
      ))}
    </div>
  );
}

openModal(PickColour, {
  size: "sm",
  onClose: (colour) => {
    // colour: "red" | "green" | "blue" | undefined
  },
});
```

To `await` a popup, wrap it in a promise (see [Confirm dialog](#confirm-dialog-that-you-can-await)).

## Updating an open popup

`updateModal` / `updateDrawer` / `updateDrawerModal` change a live popup **without remounting your component**:

```tsx
const id = openModal(Upload, { props: { progress: 0 }, closeOnBackdrop: true });

// later
updateModal(id, { props: { progress: 60 }, closeOnBackdrop: false });
```

`props` is merged into the existing props. Other options replace the old values.

## Styling and theming

`popup-anything/style.css` only **positions and animates** the panels (and styles the lightbox). It does not style your component.

### The `pa-surface` helper

Add it to your root element for a card that follows the theme:

```tsx
<div className="pa-surface" style={{ padding: 24 }}>...</div>
```

### CSS variables

Set these on `:root` (or any ancestor):

```css
:root {
  --popup-backdrop: rgba(26, 26, 26, 0.55); /* the dim */
  --popup-backdrop-blur: 2px;
  --popup-z-index: 1300;                    /* base layer; each popup adds 10 */
  --popup-background: #ffffff;              /* pa-surface only */
  --popup-text: #1a1a1a;
  --popup-border: #e5e7eb;
  --popup-radius: 16px;
  --popup-shadow: 0 18px 44px rgba(16, 24, 40, 0.18);
}
```

### Dark mode

Follows the system setting. Force it with an attribute on `<html>`:

```html
<html data-popup-theme="dark"> <!-- or "light" -->
```

### Your own styles

Each part has stable hooks:

| Selector | What it is |
|---|---|
| `[data-popup-part="backdrop"]` | The full-screen layer that holds the panel |
| `[data-popup-part="panel"]` | The positioned box around your component |
| `data-layout="center \| left \| right \| top \| bottom \| lightbox"` | On both, the current layout |
| `data-state="open \| closed"` | On both, `closed` during the exit animation |
| `data-size` | On the panel |

Class names start with `pa-` so they never clash with yours. Use the `className`, `backdropClassName` and `testId` options for per-popup styling.

### Motion

| What | Enter | Exit |
|---|---|---|
| Modal | fade, scale from 0.96 | fade, scale to 0.96 |
| Drawer | slides in from its side | slides back to its side |
| Backdrop | fade | fade |

Only `transform` and `opacity` are animated. With `prefers-reduced-motion`, movement is dropped and the fade stays. If you skip `style.css`, popups still work and close immediately without animation, but you must position the panels yourself.

## Recipes

### Confirm dialog that you can await

There is no built-in confirm hook. Build one from `useModal` in a few lines:

```tsx
import { useModal, type ModalChildProps } from "popup-anything";

function ConfirmBox({ message, onClose }: { message: string } & ModalChildProps<boolean>) {
  return (
    <div className="pa-surface" style={{ padding: 24 }}>
      <p>{message}</p>
      <button onClick={() => onClose(false)}>Cancel</button>
      <button data-autofocus onClick={() => onClose(true)}>Delete</button>
    </div>
  );
}

export function useConfirm() {
  const { openModal } = useModal();
  return (message: string) =>
    new Promise<boolean>((resolve) =>
      openModal(ConfirmBox, {
        props: { message },
        size: "sm",
        ariaLabel: "Confirm",
        // Escape and backdrop close with `undefined`, which counts as "no"
        onClose: (answer) => resolve(answer === true),
      }),
    );
}

// usage
const confirm = useConfirm();
if (await confirm("Delete this file?")) deleteFile();
```

### Form that saves and reports back

```tsx
function EditUser({ user, onClose }: { user: User } & ModalChildProps<User>) {
  const [name, setName] = React.useState(user.name);
  return (
    <form
      className="pa-surface"
      style={{ padding: 24, display: "grid", gap: 12 }}
      onSubmit={(e) => { e.preventDefault(); onClose({ ...user, name }); }}
    >
      <input data-autofocus value={name} onChange={(e) => setName(e.target.value)} />
      <div>
        <button type="button" onClick={() => onClose()}>Cancel</button>
        <button type="submit">Save</button>
      </div>
    </form>
  );
}

openDrawerModal(EditUser, {
  props: { user },
  onClose: (saved) => saved && setUser(saved),
});
```

### Open a popup from inside a popup

```tsx
function Step1({ onClose }: ModalChildProps) {
  const { openModal } = useModal();
  return <button onClick={() => openModal(Step2, { size: "sm" })}>Next</button>;
}
```

It stacks above automatically. Closing it returns focus to the button inside `Step1`.

### Keep a toast visible above a popup

The page behind a popup is `inert`. Mark toast containers (or anything that must stay interactive) with `data-popup-ignore` and give them a higher `z-index`:

```html
<div id="toasts" data-popup-ignore style="position: fixed; z-index: 2000; ..."></div>
```

### Open a popup from outside React

Hooks only work in components. To open one from a store or an event handler somewhere else, grab the functions in a component and put them where you need them:

```tsx
function Bridge() {
  const { openModal } = useModal();
  React.useEffect(() => { bus.on("open-help", () => openModal(Help)); }, [openModal]);
  return null;
}
// render <Bridge /> once inside <ModalProvider>
```

`openModal` and friends are stable for the life of the provider, so they are safe in dependency arrays.

### A drawer that is not dismissible

```tsx
openDrawer(Wizard, { closeOnBackdrop: false, closeOnEscape: false, swipeToClose: false });
// close it from inside with onClose()
```

## Accessibility and behaviour

What popup-anything does for you:

| Area | Behaviour |
|---|---|
| Roles | `role="dialog"` and `aria-modal="true"` on the panel. Name it with `ariaLabel` or `ariaLabelledBy` |
| Focus on open | `[data-autofocus]`, then the first control in your component, then the panel |
| Focus trap | Tab and Shift+Tab stay inside the top popup, also when its content changes |
| Focus on close | Returns to the element that opened it, if it still exists |
| Background | Everything behind the top popup is `inert`. Exempt elements with `data-popup-ignore` |
| Escape | Top popup only. Ignored while someone is composing text (Japanese, Chinese, Korean keyboards) |
| Backdrop click | Must start and end on the backdrop |
| Scroll lock | No page jump from the missing scrollbar. iPhone is handled. Released only when the last popup closes |
| Mobile keyboard | The popup stays above the on-screen keyboard (`visualViewport`) |
| Safe areas | Respects the iPhone notch and home bar |
| Exit animation | The popup stays mounted until the animation ends, with a safety timer so it can never get stuck |
| Reduced motion | Movement is dropped, the fade stays |
| `onClose` | Runs exactly once per popup, after the exit animation |
| Server rendering | Nothing renders on the server and nothing renders while no popup is open |
| Strict Mode | Supported |

What is up to you: giving each dialog an accessible name, a visible close control, and sufficient colour contrast in your own component.

## TypeScript

Everything is typed. `openModal`, `openDrawer` and `openDrawerModal` read your component's props:

```tsx
function Needs({ id }: { id: number } & ModalChildProps) { ... }
function NoProps() { ... }

openModal(NoProps);                              // ok
openModal(Needs, { props: { id: 1 } });          // ok
openModal(Needs);                                // error: props is required
openModal(Needs, { props: { id: "x" } });        // error: id must be a number
```

Exported types: `ModalChildProps`, `ModalOptions`, `DrawerOptions`, `DrawerModalOptions`, `DrawerSide`, `PopupSize`, `PopupId`, `PopupKind`, `PopupEntry`, `ModalApi`, `DrawerApi`, `DrawerModalApi`, `LightboxImage`, `LightboxOptions`. `RenderImageArgs` and `LightboxApi` come from `popup-anything/lightbox`.

`usePopupStack()` returns the live stack (read-only), for example to show how many popups are open.

## FAQ and troubleshooting

**"must be used inside `<ModalProvider>`"**
Wrap your app in `ModalProvider` (see [Setup](#setup)). In Next.js App Router put it in a `"use client"` file.

**My popups appear at the bottom of the page / unstyled / not positioned.**
You forgot `import "popup-anything/style.css"`. Import it once at the root.

**Next.js: "You're importing a component that needs `useState`..."**
Add `"use client"` to the file that calls the hooks.

**Where is the title / header / close button?**
There is none by design. The popup renders only your component. Add a heading and a close button that calls `onClose()`.

**TypeScript says `props` is missing.**
Your component has props of its own, so pass them: `openModal(Comp, { props: { ... } })`.

**A toast or menu from another library is hidden or unclickable behind a popup.**
The page behind the top popup is `inert`. Add `data-popup-ignore` to that element's container and give it a higher `z-index`.

**I want a different `z-index` base.**
Set `--popup-z-index` in your CSS. Each stacked popup adds 10 on top of it.

**Can I use my own animation?**
Yes. Skip `style.css`, or override the rules for `[data-popup-part="panel"][data-state="open" | "closed"]`. The popup waits for the panel's CSS animation to end (with a 1.2 s safety timer) before it unmounts.

**Does it work with Tailwind, CSS modules, styled-components?**
Yes. popup-anything only positions the panel. Style your own component however you like, and use `className` for the panel itself.

**Can I open the same component twice?**
Yes. Every `openModal` call creates a new popup with its own id.

## Browser support

Modern evergreen browsers: current Chrome, Edge, Firefox and Safari (including iOS Safari and Chrome on Android). It relies on `inert`, CSS `inset`, `visualViewport` and pointer events.

## Development

```bash
npm install
npm test          # vitest + jsdom
npm run typecheck
npm run build     # tsup, ESM, two entries sharing one context chunk
npm run demo      # Vite demo page in demo/
```

Project layout:

```text
src/
  index.ts            public exports
  provider.tsx        the stack and its actions
  shell.tsx           layers, portal, Escape, inert, scroll lock
  behaviour/          focus, scroll-lock, inert, swipe
  hooks/              useModal, useDrawer, useDrawerModal
  lightbox/           useLightbox and the viewer
  style.css
demo/                 Vite demo
tests/
```

Before publishing, test the packed package: `npm pack`, then install the `.tgz` in a fresh Next.js app and a fresh Vite app and open every hook.

## For AI tools

[`llms.txt`](./llms.txt) (also shipped in the npm package at `node_modules/popup-anything/llms.txt`) is a complete, machine-friendly reference: setup, every hook and option, behaviour guarantees, recipes and common mistakes. Point your AI coding tool at it.

## License

MIT

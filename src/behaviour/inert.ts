/**
 * Make everything except `keep` unreachable: page content outside our root, and every
 * layer in the root except the active one. Returns a function that undoes exactly
 * what was changed. Elements marked `data-popup-ignore` (toasts etc.) are left alone.
 */
export function applyInert(root: HTMLElement, activeLayer: HTMLElement | null): () => void {
  const changed: HTMLElement[] = [];
  const mark = (el: Element) => {
    if (!(el instanceof HTMLElement)) return;
    if (el.hasAttribute("data-popup-ignore") || el.hasAttribute("inert")) return;
    if (/^(SCRIPT|STYLE|LINK|TEMPLATE|NOSCRIPT)$/.test(el.tagName)) return;
    el.setAttribute("inert", "");
    changed.push(el);
  };
  for (const child of Array.from(document.body.children)) {
    if (child !== root) mark(child);
  }
  for (const layer of Array.from(root.children)) {
    if (layer !== activeLayer) mark(layer);
  }
  return () => {
    for (const el of changed) el.removeAttribute("inert");
  };
}

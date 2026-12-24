let count = 0;
let saved: Record<string, string> | null = null;
let scrollY = 0;

function isIOS(): boolean {
  const nav = navigator;
  return (
    /iP(hone|ad|od)/.test(nav.userAgent) ||
    (nav.platform === "MacIntel" && nav.maxTouchPoints > 1)
  );
}

/** Lock page scroll. Returns an unlock function. Released only when the last lock goes. */
export function lockScroll(): () => void {
  if (typeof document === "undefined") return () => {};
  const body = document.body;
  if (count === 0) {
    const html = document.documentElement;
    const scrollbar = window.innerWidth - html.clientWidth;
    saved = {
      overflow: body.style.overflow,
      paddingRight: body.style.paddingRight,
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
    };
    scrollY = window.scrollY;
    body.style.overflow = "hidden";
    if (scrollbar > 0) {
      const current = parseFloat(getComputedStyle(body).paddingRight) || 0;
      body.style.paddingRight = `${current + scrollbar}px`;
    }
    if (isIOS()) {
      // iOS ignores overflow:hidden on body; pin it in place instead.
      body.style.position = "fixed";
      body.style.top = `${-scrollY}px`;
      body.style.left = "0";
      body.style.right = "0";
      body.style.width = "100%";
    }
  }
  count += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    count -= 1;
    if (count > 0 || !saved) return;
    Object.assign(body.style, saved);
    if (isIOS()) window.scrollTo(0, scrollY);
    saved = null;
  };
}

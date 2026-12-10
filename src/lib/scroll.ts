import Lenis from 'lenis';

/**
 * One rAF loop for the whole page. Lenis advances first, then every
 * scroll-driven component reads its own rect and writes styles directly —
 * nothing here goes through React state, so scrolling never re-renders.
 */

type Tick = (time: number) => void;

const subscribers = new Set<Tick>();
let lenis: Lenis | null = null;

export function startScroll(reducedMotion: boolean): () => void {
  if (!reducedMotion) {
    lenis = new Lenis({lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.9});
  }

  let raf = 0;
  const loop = (time: number) => {
    lenis?.raf(time);
    subscribers.forEach((fn) => fn(time));
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    lenis?.destroy();
    lenis = null;
  };
}

export function onFrame(fn: Tick): () => void {
  subscribers.add(fn);
  return () => {
    subscribers.delete(fn);
  };
}

/** Smooth-scrolls to an in-page hash like `#services`, or to the top for `#top`. */
export function scrollToHash(hash: string) {
  const target = hash === '#top' ? 0 : document.getElementById(hash.slice(1));
  if (target === null) return;
  if (typeof target === 'number') {
    if (lenis) lenis.scrollTo(target, {duration: 1.2});
    else window.scrollTo({top: target});
  } else {
    // Pinned stages already pad for the header; everything else clears it by its scroll-margin-top.
    const offset = target.classList.contains('stage') ? 0 : -(parseFloat(getComputedStyle(target).scrollMarginTop) || 0);
    if (lenis) lenis.scrollTo(target, {duration: 1.2, offset});
    else window.scrollTo({top: scrollY + target.getBoundingClientRect().top + offset});
  }
  if (location.hash !== hash) history.pushState(null, '', hash);
}

export function scrollToPosition(top: number) {
  if (lenis) lenis.scrollTo(top, {duration: .8});
  else window.scrollTo({top});
}

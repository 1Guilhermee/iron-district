import {clamp} from './math';
import {onFrame, scrollToPosition} from './scroll';

/**
 * Stage driver. Sits on the single rAF loop in `scroll.ts` (no loop of its
 * own, no scroll listener). Each stage caches its geometry when the layout
 * changes (resize, load, fonts, body size) and then derives progress from
 * `scrollY` alone, so a frame costs arithmetic, not layout reads. The
 * callback only runs when progress moved by at least `EPSILON`.
 */

const EPSILON = 0.0005;

export interface Geometry {
  /** Absolute document offset of the measured box. */
  top: number;
  height: number;
  /** Scroll distance of the pinned child (`pin` mode): section height minus pin height. */
  span: number;
}

export type Measure = Element | (() => {top: number; height: number});

export interface StageOptions {
  /** `pin`: progress through a sticky stage. `enter`: progress of the box rising through the viewport. */
  mode: 'pin' | 'enter';
  /** `enter`: viewport fraction where progress is 0 (the box top reaches it). Default .9. */
  a?: number;
  /** `enter`: viewport fraction travelled between 0 and 1. A function is re-evaluated on every measure. Default .6. */
  b?: number | ((geometry: Geometry) => number);
  /** Element (or function) to measure instead of the target, for targets that carry their own transform. */
  measure?: Measure;
}

/** Bumped whenever layout may have moved; every stage re-measures lazily on its next frame. */
let epoch = 1;
const bump = () => { epoch++; };
let watching = false;

function watchLayout() {
  if (watching) return;
  watching = true;
  addEventListener('resize', bump);
  addEventListener('load', bump);
  addEventListener('orientationchange', bump);
  void document.fonts?.ready.then(bump);
  new ResizeObserver(bump).observe(document.body);
}

export function measureBox(measure: Measure): {top: number; height: number} {
  if (typeof measure === 'function') return measure();
  const rect = measure.getBoundingClientRect();
  return {top: rect.top + scrollY, height: rect.height};
}

function geometryOf(target: Element, measure: Measure): Geometry {
  const box = measureBox(measure);
  const pin = target.querySelector<HTMLElement>('.pin');
  return {top: box.top, height: box.height, span: Math.max(1, box.height - (pin?.offsetHeight ?? innerHeight))};
}

/**
 * Calls `update(value, geometry)` on every frame where the stage progress changed.
 * Progress is clamped, so a stage far off screen stays at 0 or 1 and costs nothing.
 * Returns the cleanup. `force()` re-runs the callback with the current value.
 */
export function driveStage(
  target: Element,
  options: StageOptions,
  update: (value: number, geometry: Geometry) => void,
): () => void {
  watchLayout();
  const {mode, a = 0.9, b = 0.6, measure = target} = options;
  let seen = 0;
  let geometry: Geometry = {top: 0, height: 0, span: 1};
  let travel = typeof b === 'number' ? b : 0.6;
  let previous = Infinity;
  let live = true;

  const remeasure = () => {
    geometry = geometryOf(target, measure);
    travel = typeof b === 'function' ? b(geometry) : b;
    seen = epoch;
    previous = Infinity; // Geometry moved: write again even if the value did not.
  };

  const value = () => mode === 'pin'
    ? clamp((scrollY - geometry.top) / geometry.span)
    : clamp((innerHeight * a - (geometry.top - scrollY)) / (innerHeight * travel));

  const stop = onFrame(() => {
    if (!live) return;
    if (seen !== epoch) remeasure();
    const next = value();
    if (Math.abs(next - previous) < EPSILON && !(next !== previous && (next === 0 || next === 1))) return;
    previous = next;
    update(next, geometry);
  });
  remeasure();
  update(value(), geometry);
  previous = value();

  return () => { live = false; stop(); };
}

/** Pinned-stage scroll position for a stage progress value, from fresh geometry (user actions only, never per frame). */
export function stageScrollTop(stage: HTMLElement, value: number) {
  const geometry = geometryOf(stage, stage);
  return geometry.top + value * geometry.span;
}

export function goToStage(stage: HTMLElement, value: number) {
  scrollToPosition(stageScrollTop(stage, value));
}

/** Calls `fn` while the element is within `margin` of the viewport; one shared observer per margin. */
export function whenVisible(el: Element, fn: (visible: boolean) => void, margin = '0px', threshold = 0): () => void {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) fn(entry.isIntersecting);
  }, {rootMargin: margin, threshold});
  observer.observe(el);
  return () => observer.disconnect();
}

/** Clears everything a driver wrote inline on these elements. */
export function wipe(...els: (Element | null | undefined)[]) {
  for (const el of els) if (el instanceof HTMLElement || el instanceof SVGElement) el.removeAttribute('style');
}

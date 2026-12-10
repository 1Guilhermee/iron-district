import {clamp, range, smoothstep} from '../lib/math';
import {driveStage, wipe} from '../lib/stage';
import {along, stops} from './route';
import {facilityState} from './state';

const sweep = (f: number) => smoothstep(range(f, .5, 1));

/**
 * Estrutura: the eight panels share one grid cell. The next panel is wiped in from the right
 * (clip-path, one element at a time) while the current one drifts away; between wipes the image
 * does a slow push-in. The index, plan and route follow the wipe, not the raw scroll.
 */
export function facilitiesMotion(stage: HTMLElement): () => void {
  const panels = Array.from(stage.querySelectorAll<HTMLElement>('[data-motion=area-panel]'));
  const count = panels.length;
  const parts = panels.map(panel => ({
    img: panel.querySelector<HTMLElement>('.area-image img'),
    caption: panel.querySelector<HTMLElement>('.area-caption'),
  }));
  const readout = stage.querySelector<HTMLElement>('.area-status');
  const active = stage.querySelector<SVGPathElement>('.route-active');
  const zoneNodes = stage.querySelectorAll<SVGGElement>('.zone');
  const points = stage.querySelectorAll<SVGCircleElement>('.route-point');
  const index = stage.querySelectorAll<HTMLButtonElement>('.area-index button');

  const rest = (k: number) => {
    const {img, caption} = parts[k];
    panels[k].style.clipPath = '';
    if (img) { img.style.transform = ''; img.style.opacity = ''; }
    if (caption) { caption.style.transform = ''; caption.style.opacity = ''; }
  };
  const setCurrent = (i: number) => {
    const old = facilityState.current;
    if (old !== i) {
      panels[old].classList.remove('current'); panels[old].inert = true; panels[old].setAttribute('aria-hidden', 'true');
      zoneNodes[old]?.classList.remove('current');
      points[old]?.classList.remove('current');
      index[old]?.removeAttribute('aria-current');
    }
    panels[i].classList.add('current'); panels[i].inert = false; panels[i].removeAttribute('aria-hidden');
    zoneNodes[i]?.classList.add('current');
    points[i]?.classList.add('current');
    index[i]?.setAttribute('aria-current', 'step');
    if (readout) readout.textContent = 'Área ' + (i + 1) + ' de ' + count;
    facilityState.current = i;
    if (facilityState.target === i) facilityState.target = null;
  };

  facilityState.current = 0;
  facilityState.target = null;
  zoneNodes[0]?.classList.add('current');
  points[0]?.classList.add('current');
  index[0]?.setAttribute('aria-current', 'step');

  let layer = -1;
  const stop = driveStage(stage, {mode: 'pin'}, p => {
    const scaled = p * count;
    const i = Math.min(count - 1, Math.floor(scaled));
    const f = clamp(scaled - i);
    const next = i < count - 1 ? i + 1 : -1;
    const s = next >= 0 ? sweep(f) : 0;

    if (layer !== i) {
      // Only the current panel and its successor are drawn; everything else is parked.
      panels.forEach((panel, k) => {
        const shown = k === i || k === next;
        panel.style.visibility = shown ? 'visible' : 'hidden';
        if (!shown) rest(k);
      });
      layer = i;
    }

    // Current panel: push-in while it holds, then drift away under the incoming wipe.
    const here = parts[i];
    const hold = range(f, 0, .5);
    if (here.img) {
      here.img.style.transform = 'translate3d(' + (-6 * s).toFixed(2) + '%,0,0) scale(' + (1.02 + .05 * hold).toFixed(4) + ')';
      here.img.style.opacity = String(1 - .6 * s);
    }
    if (here.caption) {
      here.caption.style.transform = 'translate3d(0,' + (-12 * s).toFixed(2) + 'px,0)';
      here.caption.style.opacity = String(1 - s);
    }
    panels[i].style.clipPath = '';

    if (next >= 0) {
      const incoming = parts[next];
      panels[next].style.clipPath = s > 0 ? 'inset(0 0 0 ' + (100 * (1 - s)).toFixed(2) + '%)' : 'inset(0 0 0 100%)';
      if (incoming.img) { incoming.img.style.transform = 'scale(' + (1.12 - .1 * s).toFixed(4) + ')'; incoming.img.style.opacity = ''; }
      if (incoming.caption) {
        incoming.caption.style.transform = 'translate3d(0,' + (12 * (1 - s)).toFixed(2) + 'px,0)';
        incoming.caption.style.opacity = String(s);
      }
    }

    // Label, plan and index flip halfway through the wipe.
    const cur = s >= .5 ? next : i;
    if (cur !== facilityState.current || !panels[cur].classList.contains('current')) setCurrent(cur);

    const from = along[stops[i]];
    const to = i < count - 1 ? along[stops[i + 1]] : from;
    active?.style.setProperty('stroke-dashoffset', String(1 - (from + (to - from) * range(f, .5, 1))));
    stage.style.setProperty('--area-progress', p.toFixed(4));
  });

  return () => {
    stop();
    layer = -1;
    panels.forEach((_, k) => rest(k));
    wipe(...panels);
    active?.style.removeProperty('stroke-dashoffset');
    stage.style.removeProperty('--area-progress');
  };
}

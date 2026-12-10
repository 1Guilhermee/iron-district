import {clamp} from '../lib/math';
import {driveStage, wipe} from '../lib/stage';
import {onFrame} from '../lib/scroll';
import {classState} from './state';

/**
 * Modalidades. Desktop: the section is pinned and its progress sets the rail's scrollLeft.
 * Smaller screens: native scroll with snap. Either way one `sync` reads the rail once, using
 * card centres measured on resize, and only touches the DOM when something actually changed.
 */
export function classesMotion(stage: HTMLElement, reduced: boolean): () => void {
  const rail = stage.querySelector<HTMLElement>('[data-motion=class-rail]');
  if (!rail) return () => {};
  const cards = Array.from(rail.querySelectorAll<HTMLElement>('[data-motion=class-card]'));
  const count = cards.length;
  const label = stage.querySelector<HTMLElement>('.controls > span');
  const bar = stage.querySelector<HTMLElement>('.reel-progress span');
  const photos = cards.map(card => card.querySelector<HTMLElement>('.class-photo img'));
  const links = cards.map(card => card.querySelector<HTMLAnchorElement>('a.class-book'));
  const pinnedQuery = matchMedia('(min-width: 900px) and (min-height: 680px)');
  const nf = (n: number) => 'Modalidade ' + (n + 1) + ' de ' + count;

  let centers: number[] = [];
  let cardWidth = 1;
  let max = 0;
  let width = 0;
  let measured = '';
  const measure = () => {
    centers = cards.map(card => card.offsetLeft + card.offsetWidth / 2);
    cardWidth = cards[0]?.offsetWidth || 1;
    max = rail.scrollWidth - rail.clientWidth;
    width = rail.clientWidth;
    measured = width + ':' + rail.scrollWidth;
  };
  measure();

  let current = -1;
  let lastLeft = -1;
  const setCurrent = (n: number) => {
    if (n === current) return;
    if (current >= 0) { cards[current].classList.remove('current'); if (links[current]) links[current]!.tabIndex = -1; }
    cards[n].classList.add('current');
    if (links[n]) links[n]!.tabIndex = 0;
    current = n;
    classState.index = n;
    if (classState.target === n) classState.target = null;
    if (label) label.textContent = nf(n);
  };
  cards.forEach((card, i) => { if (i !== 0) { const a = links[i]; if (a) a.tabIndex = -1; } card.classList.remove('current'); });

  const sync = (left: number) => {
    if (left === lastLeft) return;
    lastLeft = left;
    const center = left + width / 2;
    let nearest = 0;
    let best = Infinity;
    for (let i = 0; i < count; i++) {
      const distance = Math.abs(centers[i] - center);
      if (distance < best) { best = distance; nearest = i; }
      if (!reduced) {
        const d = Math.min(1, distance / (cardWidth * 1.2));
        cards[i].style.transform = 'scale(' + (1 - .12 * d).toFixed(4) + ')';
        const img = photos[i];
        if (img) {
          img.style.opacity = String(1 - .5 * d);
          img.style.transform = 'translate3d(' + (-6 * (centers[i] - center) / cardWidth).toFixed(2) + '%,0,0) scale(1.12)';
        }
      }
    }
    setCurrent(nearest);
    const value = max > 0 ? clamp(left / max) : 0;
    if (bar) bar.style.transform = 'scaleX(' + (1 / count + (1 - 1 / count) * value).toFixed(4) + ')';
  };

  // Native scrolling (touch, keyboard, snap, buttons on small screens): flag it, the frame loop does the work once.
  let dirty = true;
  const onScroll = () => { if (!(pinnedQuery.matches && !reduced)) dirty = true; };
  rail.addEventListener('scroll', onScroll, {passive: true});

  let stopStage = () => {};
  let stopFrame = () => {};
  if (!reduced) {
    stopStage = driveStage(stage, {mode: 'pin'}, p => {
      if (!pinnedQuery.matches) return;
      if (measured !== rail.clientWidth + ':' + rail.scrollWidth) measure();
      const desired = Math.round(p * max);
      if (rail.scrollLeft !== desired) rail.scrollLeft = desired;
      sync(rail.scrollLeft);
    });
  }
  stopFrame = onFrame(() => {
    if (!dirty) return;
    dirty = false;
    if (measured !== rail.clientWidth + ':' + rail.scrollWidth) measure();
    sync(rail.scrollLeft);
  });
  const onResize = () => { measure(); dirty = true; lastLeft = -1; };
  addEventListener('resize', onResize);

  return () => {
    stopStage(); stopFrame();
    rail.removeEventListener('scroll', onScroll);
    removeEventListener('resize', onResize);
    wipe(bar, ...cards, ...photos);
  };
}

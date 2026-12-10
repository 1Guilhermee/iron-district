import {content} from '../content';
import {easeOutCubic, range, smoothstep} from '../lib/math';
import {driveStage, wipe} from '../lib/stage';

type Disposer = () => void;
const px = (n: number) => n.toFixed(2) + 'px';
const q = <T extends Element>(root: ParentNode, selector: string) => root.querySelector<T>(selector);

/** Diferenciais: a dark curtain lifts off the main photo; the ID seal turns with the page. */
export function highlightsMotion(section: HTMLElement): Disposer {
  const stops: Disposer[] = [];
  const layout = q<HTMLElement>(section, '.highlight-layout');
  const media = q<HTMLElement>(section, '[data-motion=highlight-media]');
  const image = media && q<HTMLElement>(media, 'img');
  const caption = q<HTMLElement>(section, '.highlight-feature figcaption');
  const seal = q<HTMLElement>(section, '[data-motion=detail-photo]');
  const spin = seal && q<SVGGElement>(seal, '.seal-turn');
  if (layout && media) {
    stops.push(driveStage(media, {mode: 'enter', a: .92, b: .55, measure: layout}, e => {
      const t = easeOutCubic(e);
      media.style.setProperty('--curtain', (1 - easeOutCubic(range(e, 0, .75))).toFixed(4));
      if (image) image.style.transform = 'translate3d(0,' + (6 * (1 - t)).toFixed(2) + '%,0) scale(' + (1.18 - .18 * t).toFixed(4) + ')';
      if (caption) caption.style.transform = 'translate3d(0,' + px(20 * (1 - range(e, .4, .9))) + ',0)';
    }));
  }
  if (seal && spin) {
    stops.push(driveStage(seal, {mode: 'enter', a: 1, b: 1.3}, e => {
      spin.style.transform = 'rotate(' + (120 * e).toFixed(2) + 'deg)';
    }));
  }
  return () => { stops.forEach(stop => stop()); wipe(media, image, caption, spin); };
}

/** Sobre: the photo swings into place around its left edge; the counters count on integer changes only. */
export function aboutMotion(section: HTMLElement): Disposer {
  const stops: Disposer[] = [];
  const body = q<HTMLElement>(section, '.about-body');
  const photo = q<HTMLElement>(section, '[data-motion=about-image]');
  const stats = q<HTMLElement>(section, '.stats');
  const counters = Array.from(section.querySelectorAll<HTMLElement>('[data-amount]'));
  const nf = new Intl.NumberFormat('pt-BR');
  const small = matchMedia('(max-width: 767px)');
  if (body && photo) {
    stops.push(driveStage(photo, {mode: 'enter', a: .9, b: .75, measure: body}, e => {
      const t = easeOutCubic(e);
      const shift = small.matches ? 16 : 48;
      photo.style.transform = 'perspective(1200px) translate3d(' + px(shift * (1 - t)) + ',0,0) rotateY(' + (-16 * (1 - t)).toFixed(2) + 'deg) scale(' + (.92 + .08 * t).toFixed(4) + ')';
    }));
  }
  if (stats && counters.length) {
    const shown = counters.map(() => -1);
    stops.push(driveStage(stats, {mode: 'enter', a: .97, b: .37}, e => {
      counters.forEach((counter, i) => {
        const stat = content.about.stats[i];
        const n = Math.round(e * stat.amount);
        if (n === shown[i]) return;
        shown[i] = n;
        counter.textContent = nf.format(n) + stat.suffix;
      });
    }));
  }
  return () => { stops.forEach(stop => stop()); wipe(photo); };
}

/** Document offset from the offsetParent chain: unaffected by transforms, and correct when a perspective/transform ancestor is the offsetParent. */
function documentTop(el: HTMLElement) {
  let top = 0;
  for (let node: HTMLElement | null = el; node; node = node.offsetParent as HTMLElement | null) top += node.offsetTop;
  return top;
}

/** Planos: cards rise one after another with a slight tilt, settling early; the featured card draws its top bar. */
export function plansMotion(section: HTMLElement): Disposer {
  const grid = q<HTMLElement>(section, '[data-motion=plan-grid]');
  if (!grid) return () => {};
  const cards = Array.from(grid.querySelectorAll<HTMLElement>('[data-motion=plan-card]'));
  const stacked = matchMedia('(max-width: 767px)');
  cards.forEach((card, i) => card.style.setProperty('--card-i', String(i)));
  const lift = (card: HTMLElement, e: number, index: number) => {
    const t = easeOutCubic(range(e, index * .08, index * .08 + .29));
    card.style.transform = 'translate3d(0,' + px(48 * (1 - t)) + ',0) rotateX(' + (14 * (1 - t)).toFixed(2) + 'deg)';
    if (card.classList.contains('featured')) card.style.setProperty('--bar', range(e, index * .08 + .2, index * .08 + .55).toFixed(4));
  };
  const stops: Disposer[] = [];
  // Wide: one progress for the grid, staggered per card. Stacked: each card enters on its own.
  stops.push(driveStage(grid, {mode: 'enter', a: .9, b: .6}, e => { if (!stacked.matches) cards.forEach((card, i) => lift(card, e, i)); }));
  cards.forEach(card => {
    stops.push(driveStage(card, {
      mode: 'enter', a: .95, b: .45,
      // offsetTop ignores the card's own transform, so the box stays put while it animates.
      measure: () => ({top: documentTop(card), height: card.offsetHeight}),
    }, e => { if (stacked.matches) lift(card, e, 0); }));
  });
  return () => { stops.forEach(stop => stop()); wipe(...cards); };
}

/** Treino: the photo/video opens from a frame to full bleed; the copy settles up. */
export function trialMotion(scene: HTMLElement): Disposer {
  const media = q<HTMLElement>(scene, '.trial-media');
  const layer = media && q<HTMLElement>(media, '.loop-video, img');
  const copy = q<HTMLElement>(scene, '.trial-content');
  const small = matchMedia('(max-width: 767px)');
  const stop = driveStage(scene, {mode: 'enter', a: 1, b: .85}, e => {
    const t = smoothstep(e);
    const [y, x] = small.matches ? [8, 4] : [14, 8];
    if (media) media.style.clipPath = t >= .999 ? '' : 'inset(' + (y * (1 - t)).toFixed(2) + '% ' + (x * (1 - t)).toFixed(2) + '% round ' + px(6 * (1 - t)) + ')';
    if (layer) layer.style.transform = 'scale(' + (1.25 - .25 * easeOutCubic(e)).toFixed(4) + ')';
    if (copy) copy.style.transform = 'translate3d(0,' + px(32 * (1 - range(e, .35, 1))) + ',0)';
  });
  return () => { stop(); wipe(media, layer, copy); };
}

/** Footer: the wordmark rises letter by letter and is complete when the page ends. */
export function wordmarkMotion(mark: HTMLElement): Disposer {
  const wrap = mark.parentElement;
  const letters = Array.from(mark.querySelectorAll<HTMLElement>('.wordmark-letter'));
  if (!wrap) return () => {};
  const stop = driveStage(mark, {
    mode: 'enter', a: 1,
    // Travel until the end of the page, so the last letter lands exactly at the bottom.
    b: geometry => {
      const atEnd = innerHeight - (geometry.top - Math.max(0, document.documentElement.scrollHeight - innerHeight));
      return Math.max(.1, atEnd * .9 / innerHeight);
    },
    measure: wrap,
  }, q => {
    letters.forEach((letter, k) => {
      const t = easeOutCubic(range(q, k * .03, k * .03 + .5));
      letter.style.transform = 'translate3d(0,' + (110 * (1 - t)).toFixed(2) + '%,0)';
    });
  });
  return () => { stop(); wipe(...letters); };
}


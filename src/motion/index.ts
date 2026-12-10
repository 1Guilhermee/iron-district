import {aboutMotion, highlightsMotion, plansMotion, trialMotion, wordmarkMotion} from './scenes';
import {classesMotion} from './classes';
import {facilitiesMotion} from './facilities';
import {heroMotion} from './hero';
import {videoMotion} from './video';

/**
 * Registers every scroll scene once, keyed on `data-motion`. All of them run on the one frame loop
 * in `lib/scroll.ts` through `driveStage`; none touch React state. Reduced motion registers no
 * scroll scene: the CSS pose is the page (only the counters' final text and the rail labels stay live).
 */
export function initMotion(reduced: boolean): () => void {
  const disposers: (() => void)[] = [];
  const find = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector);
  const add = (el: HTMLElement | null, start: (el: HTMLElement) => () => void) => { if (el) disposers.push(start(el)); };

  add(find('[data-motion=classes]'), el => classesMotion(el, reduced));
  if (!reduced) {
    add(find('[data-motion=hero]'), heroMotion);
    add(find('.highlights'), highlightsMotion);
    add(find('.about'), aboutMotion);
    add(find('[data-motion=facilities]'), facilitiesMotion);
    add(find('.plans'), plansMotion);
    add(find('[data-motion=trial-scene]'), trialMotion);
    add(find('[data-motion=wordmark]'), wordmarkMotion);
    disposers.push(videoMotion());
  }
  return () => disposers.forEach(dispose => dispose());
}

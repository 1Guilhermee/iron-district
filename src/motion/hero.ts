import {easeOutCubic, range, smoothstep} from '../lib/math';
import {driveStage, wipe} from '../lib/stage';
import {heroState} from './state';

/** Hero handoff: copy leaves in three speeds, the object takes the scene, a veil dissolves into the next section. */
export function heroMotion(stage: HTMLElement): () => void {
  const q = <T extends HTMLElement>(selector: string) => stage.querySelector<T>(selector);
  const copy = q('[data-motion=hero-copy]');
  const title = q('[data-motion=hero-title]');
  const text = q('[data-motion=hero-text]');
  const actions = q('[data-motion=hero-actions]');
  const canvas = q<HTMLCanvasElement>('.hero-object');
  const veil = q('.hero-veil');
  const mobile = matchMedia('(max-width: 767px)');

  const stop = driveStage(stage, {mode: 'pin'}, p => {
    const [h1, para, cta] = mobile.matches ? [-60, -36, -16] : [-120, -70, -30];
    const lift = easeOutCubic(range(p, .04, .5));
    if (title) title.style.transform = 'translate3d(0,' + (h1 * lift).toFixed(1) + 'px,0)';
    if (text) text.style.transform = 'translate3d(0,' + (para * lift).toFixed(1) + 'px,0)';
    if (actions) actions.style.transform = 'translate3d(0,' + (cta * lift).toFixed(1) + 'px,0)';
    if (copy) copy.style.opacity = String(1 - smoothstep(range(p, .5, .68)));
    // Hidden buttons must not take focus; the heading and text stay readable for assistive tech.
    if (actions) actions.inert = p > .68;
    if (canvas) canvas.style.opacity = String(1 - smoothstep(range(p, .72, .96)));
    if (veil instanceof HTMLElement) veil.style.opacity = String(smoothstep(range(p, .84, 1)));
    stage.style.setProperty('--hero-progress', p.toFixed(4));
    heroState.progress = p;
    // Nothing is drawn once the canvas is fully faded: skip the GPU work, keep the last pose.
    if (p < .97 || !heroState.drawn) heroState.object?.update(p);
    heroState.drawn = p >= .97;
  });

  return () => {
    stop();
    wipe(title, text, actions, copy, canvas, veil);
    if (actions) actions.inert = false;
    stage.style.removeProperty('--hero-progress');
  };
}

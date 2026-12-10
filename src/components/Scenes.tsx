import {useEffect, useRef} from 'react';
import {content as c} from '../content';
import {images} from '../media';
import {goToStage} from '../lib/stage';
import {classState, facilityState, heroState} from '../motion/state';
import {route, routePath, stops, zones} from '../motion/route';
import {LoopVideo, Photo, Picture} from './Media';
import type {TrialChoice} from './Forms';
import {fill} from './Plans';

function Chevron({next = false}: {next?: boolean}) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={next ? 'm9 5 7 7-7 7' : 'm15 5-7 7 7 7'} /></svg>;
}

/** The scroll-driven values (copy, canvas, veil, `--hero-progress`) are written by `motion/hero.ts`; this component only owns the WebGL object. */
export function Hero({reduced}: {reduced: boolean}) {
  const stage = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const node = stage.current;
    const surface = canvas.current;
    if (!node || !surface) return;
    let disposed = false;
    let object: ReturnType<typeof import('../three/heroObject').createHeroObject> | undefined;
    let observer: ResizeObserver | undefined;

    const draw = () => {
      if (!object) return;
      object.update(reduced ? .16 : heroState.progress);
      if (reduced) node.style.setProperty('--hero-progress', '.16');
    };
    void import('../three/heroObject').then(({createHeroObject}) => {
      if (disposed) return;
      const quality = matchMedia('(max-width: 767px)').matches || navigator.hardwareConcurrency <= 4 ? 'low' : 'high';
      const high = quality === 'high';
      if (!surface.getContext('webgl2', {alpha: true, antialias: high, powerPreference: high ? 'high-performance' : 'low-power'})) return;
      object = createHeroObject(surface, {quality});
      heroState.object = reduced ? undefined : object;
      observer = new ResizeObserver(([entry]) => {
        object?.resize(entry.contentRect.width, entry.contentRect.height);
        draw();
      });
      observer.observe(surface);
      draw();
    }).catch(() => { surface.hidden = true; });

    return () => {
      disposed = true;
      heroState.object = undefined;
      observer?.disconnect();
      object?.dispose();
    };
  }, [reduced]);

  return <section id="top" ref={stage} className="hero stage" aria-labelledby="hero-title" data-motion="hero">
    <div className="pin hero-pin">
      <div className="hero-back"><Picture cuts={images.hero} alt="" eager /></div>
      <div className="hero-light" aria-hidden="true" />
      <canvas ref={canvas} className="hero-object" aria-hidden="true" />
      <div className="hero-fog" aria-hidden="true" />
      <div className="hero-shade" aria-hidden="true" />
      {!reduced && <div className="hero-veil" aria-hidden="true" />}
      <div className="wrap hero-copy" data-motion="hero-copy">
        <h1 id="hero-title" data-motion="hero-title">{c.hero.title}</h1>
        <p data-motion="hero-text">{c.hero.description}</p>
        <div className="actions" data-motion="hero-actions"><a className="button primary" href="#planos">{c.hero.cta.plans}</a>
          <a className="button" href="#experimental">{c.hero.cta.trial}</a></div>
      </div>
      {!reduced && <span className="hero-hint">{c.hero.scrollHint}</span>}
    </div>
  </section>;
}

export function Facilities({reduced}: {reduced: boolean}) {
  const stage = useRef<HTMLElement>(null);
  const areas = c.facilities.areas;
  const count = areas.length;

  const goTo = (i: number) => {
    const node = stage.current;
    if (!node) return;
    const next = Math.max(0, Math.min(count - 1, i));
    facilityState.target = next;
    goToStage(node, (next + .3) / count);
  };
  /** Quick repeated clicks add up: each one starts from the last requested area, not the one on screen. */
  const step = (offset: number) => goTo((facilityState.target ?? facilityState.current) + offset);

  return <>
    <div className="structure-intro" aria-hidden="true"><LoopVideo name="estrutura-flythrough" /></div>
    <section className={'facilities stage' + (reduced ? ' reduced' : '')} ref={stage} id="estrutura" aria-labelledby="facilities-title" data-motion="facilities">
      <div className="pin facilities-pin">
        <div className="wrap facility-layout">
          <div className="facility-controls">
            <h2 id="facilities-title">{c.facilities.title}</h2>
            <svg className="floor-plan" viewBox="0 0 420 288" aria-hidden="true">
              <path className="plan-wall" d="M28 276H4V4H416V276H72" />
              {zones.map(([x,y,w,h], i) => <g key={i} className={'zone' + (reduced ? ' current' : '')} onClick={reduced ? undefined : () => goTo(i)}>
                <rect x={x + 3} y={y + 3} width={w - 6} height={h - 6} />
                <text x={x + 9} y={y + 18}>{String(i + 1).padStart(2, '0')}</text>
                <text className="zone-name" x={x + 9} y={y + h - 11}>{areas[i].short}</text>
              </g>)}
              <path className="route-ghost" d={routePath} />
              <path className="route-active" d={routePath} pathLength="1" />
              {stops.map((stop, i) => <circle key={i} className="route-point" cx={route[stop][0]} cy={route[stop][1]} r="4.5" />)}
              <text className="plan-entrance" x="50" y="287" textAnchor="middle">{c.facilities.entrance}</text>
            </svg>
            <p className="visually-hidden">{c.facilities.planLabel}</p>
            {!reduced && <ol className="area-index" aria-label="Áreas">
              {areas.map((area, i) => <li key={area.name}><button type="button" onClick={() => goTo(i)}>
                <span aria-hidden="true">{String(i + 1).padStart(2, '0')}</span> <span className="area-index-name">{area.short}</span></button></li>)}
            </ol>}
          </div>
          <div className="facility-stage">
            <div className="facility-panels">
              {areas.map((area, i) => <article key={area.name} className={'area-panel' + (reduced || i === 0 ? ' current' : '')} data-motion="area-panel"
                inert={!reduced && i !== 0} aria-hidden={!reduced && i !== 0 ? true : undefined}>
                <div className="area-image"><Photo image={images.facilities[i]} alt={area.imageAlt} eager={!reduced && i < 2} sizes="(max-width: 767px) 100vw, 70vw" /></div>
                <div className="area-caption">
                  <p className="readout area-code">{String(i + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}</p>
                  <div><h3>{area.name}</h3><p>{area.description}</p><p className="readout">{area.specs}</p></div>
                </div>
              </article>)}
            </div>
            {!reduced && <div className="controls area-controls">
              <button className="icon-button" aria-label={c.facilities.navigation.previous} onClick={() => step(-1)}><Chevron /></button>
              <span className="area-status" aria-live="polite">Área 1 de {count}</span>
              <button className="icon-button" aria-label={c.facilities.navigation.next} onClick={() => step(1)}><Chevron next /></button>
            </div>}
          </div>
        </div>
      </div>
    </section>
  </>;
}

/** Scroll, depth and the current-card state are handled by `motion/classes.ts`; the buttons only choose a target. */
export function Classes({reduced, book}: {reduced: boolean; book: (choice: TrialChoice) => void}) {
  const stage = useRef<HTMLElement>(null);
  const rail = useRef<HTMLUListElement>(null);
  const count = c.classes.items.length;

  const navigate = (offset: number) => {
    const track = rail.current;
    const node = stage.current;
    if (!track || !node) return;
    const next = Math.min(count - 1, Math.max(0, (classState.target ?? classState.index) + offset));
    classState.target = next;
    const el = track.children[next] as HTMLElement;
    const max = track.scrollWidth - track.clientWidth;
    const x = Math.min(max, Math.max(0, el.offsetLeft + (el.offsetWidth - track.clientWidth) / 2));
    if (matchMedia('(min-width: 900px) and (min-height: 680px)').matches && !reduced && max > 0) goToStage(node, x / max);
    else track.scrollTo({left: x, behavior: reduced ? 'instant' : 'smooth'});
  };

  return <section id="modalidades" className="classes stage" ref={stage} aria-labelledby="classes-title" data-motion="classes">
    <div className="pin classes-pin">
      <div className="wrap classes-heading"><h2 id="classes-title">{c.classes.title}</h2>
        <div className="controls"><button className="icon-button" aria-label={c.classes.navigation.previous} onClick={() => navigate(-1)}><Chevron /></button>
          <span>Modalidade 1 de {count}</span>
          <button className="icon-button" aria-label={c.classes.navigation.next} onClick={() => navigate(1)}><Chevron next /></button></div>
      </div>
      <ul ref={rail} className="class-rail" data-motion="class-rail" data-lenis-prevent-horizontal tabIndex={0} aria-label="Galeria de modalidades" onKeyDown={event => {
        if (event.target !== event.currentTarget || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        navigate(event.key === 'ArrowLeft' ? -1 : 1);
      }}>
        {c.classes.items.map((item,i) => <li key={item.name} className={i === 0 ? 'current' : undefined} data-motion="class-card">
          <div className="class-photo"><Photo image={images.classes[i]} alt={item.imageAlt} /></div>
          <p className="readout class-number" aria-hidden="true">{String(i + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}</p>
          <h3>{item.name}</h3><p className="readout">{item.duration} · {item.intensity}</p><p>{item.description}</p>
          <a className="class-book" href="#trial-form" onClick={() => book({mode: String(i + 1), date: '', time: ''})}>{fill(c.classes.try, {name: item.name})}</a>
        </li>)}
      </ul>
      <div className="wrap reel-foot"><div className="reel-progress" aria-hidden="true"><span /></div>
        <a href="#horarios">{c.classes.book}</a></div>
    </div>
  </section>;
}

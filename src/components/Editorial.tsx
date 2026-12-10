import {useEffect, useState} from 'react';
import {content as c} from '../content';
import {config, localClock, openingStatus} from '../config';
import {images} from '../media';
import {ContactLinks, Hours} from './Chrome';
import {dateForDay, DemoForm} from './Forms';
import type {TrialChoice} from './Forms';
import {LoopVideo, Photo} from './Media';
import {fill} from './Plans';

/** Scroll values are written by `motion/scenes.ts`. */
/** Geometric ID plate: the outer ring turns with the page (see `motion/scenes.ts`); the centre stays still. */
function IdSeal() {
  const ticks = Array.from({length: 48}, (_, i) => {
    const a = i * Math.PI / 24;
    const [r1, r2] = [i % 4 === 0 ? 96 : 100, 108];
    return 'M' + (120 + r1 * Math.cos(a)).toFixed(2) + ' ' + (120 + r1 * Math.sin(a)).toFixed(2) + 'L' + (120 + r2 * Math.cos(a)).toFixed(2) + ' ' + (120 + r2 * Math.sin(a)).toFixed(2);
  }).join('');
  return <svg className="id-seal" viewBox="0 0 240 240" aria-hidden="true">
    <g className="seal-turn">
      <circle className="seal-ring" cx="120" cy="120" r="112" />
      <path className="seal-ticks" d={ticks} />
      <polygon className="seal-hex" points="120,38 191,79 191,161 120,202 49,161 49,79" />
    </g>
    <rect className="seal-plate" x="84" y="84" width="72" height="72" />
    <text className="seal-text" x="120" y="135" textAnchor="middle">ID</text>
  </svg>;
}

export function Highlights() {
  const first = c.highlights.items[0];
  const pad = (n: number) => String(n).padStart(2, '0');
  return <section className="section highlights" id="diferenciais"><div className="wrap">
    <h2>{c.highlights.title}</h2>
    <div className="highlight-layout">
      <figure className="highlight-feature">
        <div className="highlight-media" data-motion="highlight-media">
          <Photo image={images.highlights} alt={c.highlights.imageAlt} sizes="(max-width: 1023px) 100vw, 60vw" />
        </div>
        <figcaption><h3>{first.title}</h3><p>{first.description}</p></figcaption>
      </figure>
      <div className="highlight-side">
        <ol className="highlight-list">
          {c.highlights.items.slice(1).map((item, i) => <li key={item.title}>
            <p className="readout" aria-hidden="true">{pad(i + 1)}</p><div><h3>{item.title}</h3><p>{item.description}</p></div>
          </li>)}
        </ol>
        <div className="detail-photo" data-motion="detail-photo"><IdSeal /></div>
      </div>
    </div>
  </div></section>;
}

export function About() {
  return <section id="sobre" className="section about"><div className="wrap">
    <h2 className="about-title">{c.about.title}</h2>
    <div className="about-body">
      <div className="editorial-image" data-motion="about-image"><Photo image={images.about} alt={c.about.imageAlt} sizes="(max-width: 767px) 100vw, 58vw" /></div>
      <p className="lead">{c.about.description}</p>
    </div>
  </div>
  <div className="stats-band"><div className="wrap">
    <p className="demo-tag">{c.about.statsDisclaimer}</p>
    <dl className="stats">{c.about.stats.map(stat => <div key={stat.label}>
      <dd><span className="visually-hidden">{stat.value}</span><span data-amount aria-hidden="true">{stat.value}</span></dd><dt>{stat.label}</dt>
    </div>)}</dl>
  </div></div></section>;
}

export function Coaches() {
  return <section id="treinadores" className="section"><div className="wrap">
    <h2>{c.coaches.title}</h2><p className="demo-tag">{c.coaches.disclaimer}</p>
    <div className="coach-grid">{c.coaches.items.map((item,i) => <article key={item.name}>
      <div className="portrait"><Photo image={images.coaches[i]} alt={item.imageAlt} sizes="(max-width: 1023px) 50vw, 25vw" />
        <p className="readout coach-tag">{item.specialty}</p></div>
      <div className="coach-info"><h3>{item.name}</h3><p>{item.description}</p><p>{item.experience}</p></div>
    </article>)}</div>
  </div></section>;
}

export function Schedule({book}: {book: (choice: TrialChoice) => void}) {
  const copy = c.schedule;
  const [day,setDay] = useState(() => localClock().day);
  const [mode,setMode] = useState('');
  const days = Object.values(copy.day);
  const rows = copy.items[day].filter(row => mode === '' || String(row.mode) === mode);
  const clock = localClock();
  const next = day === clock.day ? rows.find(row => row.time > clock.time)?.time : undefined;
  return <section className="section schedule" id="horarios"><div className="wrap schedule-layout">
    <div className="schedule-side"><h2>{copy.title}</h2>
    <div className="schedule-controls">
      <div className="days" role="group" aria-label="Dia da semana">{days.map((label,i) => <button type="button" key={label}
        aria-pressed={i === day} onClick={() => setDay(i)}>{label}</button>)}</div>
      <div className="field"><label htmlFor="filter-mode">{copy.filter.label}</label>
        <select id="filter-mode" value={mode} onChange={event => setMode(event.target.value)}>
          <option value="">{copy.filter.all}</option>{c.classes.items.map((item,i) => <option value={i} key={item.name}>{item.name}</option>)}
        </select></div>
    </div></div>
    {rows.length ? <ul className="schedule-list" aria-label={'Aulas de ' + days[day]}>
      {rows.map(row => <li key={row.time} className={row.time === next ? 'next' : undefined}>
        <time dateTime={row.time}>{row.time}{row.time === next && <small>{copy.next}</small>}</time>
        <div><strong>{c.classes.items[row.mode].name}</strong><span>{c.coaches.items[row.coach].name} · {row.duration}</span></div>
        <a href="#experimental" aria-label={copy.book + ': ' + c.classes.items[row.mode].name + ', ' + row.time}
          onClick={() => book({mode:String(row.mode+1),date:dateForDay(day,row.time),time:row.time})}>{copy.book}</a></li>)}
    </ul> : <p role="status">{copy.empty}</p>}
  </div></section>;
}

export function Testimonials() {
  return <section id="depoimentos" className="section testimonials"><div className="wrap">
    <h2>{c.testimonials.title}</h2><p className="demo-tag">{c.testimonials.disclaimer}</p>
    <div className="quote-grid">{c.testimonials.items.map((item,i) => <figure key={item.name}>
      <blockquote>{item.quote}</blockquote><figcaption>
        <div className="avatar"><Photo image={images.testimonials[i]} alt={item.imageAlt} sizes="80px" /></div>
        <div><strong>{item.name}</strong><p>{item.duration} · {item.rating}</p></div>
      </figcaption></figure>)}</div>
  </div></section>;
}

export function Trial({choice}: {choice?: TrialChoice}) {
  const [mode,setMode] = useState('');
  const selected = mode ? c.classes.items[Number(mode) - 1] : undefined;
  return <section id="experimental" className="trial">
    <div className="trial-scene" data-motion="trial-scene">
      <div className="trial-media"><LoopVideo name="cta-loop" label={c.trial.imageAlt} /></div>
      <div className="wrap trial-content"><h2>{c.trial.title}</h2><p>{c.trial.description}</p>
        <a className="button primary" href="#trial-form">{c.trial.cta}</a></div>
    </div>
    <div className="wrap trial-form editorial-grid">
      <aside className="trial-aside"><h3>{c.trial.aside.title}</h3>
        <ol>{c.trial.aside.items.map(item => <li key={item}>{item}</li>)}</ol>
        <div className="trial-choice" aria-live="polite"><p className="readout">{c.trial.aside.selected}</p>
          {selected ? <p><strong>{selected.name}</strong> · {selected.duration} · {selected.intensity}</p> : <p>{c.trial.aside.none}</p>}</div>
        <p className="demo-tag">{c.trial.disclaimer}</p></aside>
      <DemoForm kind="trial" choice={choice} onModeChange={setMode} />
    </div>
  </section>;
}

export function Location() {
  const [status,setStatus] = useState(() => openingStatus());
  useEffect(() => {
    const id = window.setInterval(() => setStatus(openingStatus()), 1000 * 15);
    return () => window.clearInterval(id);
  }, []);
  const copy = c.location;
  const [copied,setCopied] = useState('');
  const copyAddress = async () => {
    try { await navigator.clipboard.writeText(config.address); setCopied(c.location.copy.done); }
    catch { setCopied(c.location.copy.failed); }
  };
  const message = fill(status.open ? copy.openStatus.open : copy.openStatus.closed,{time:status.time}) + (status.tomorrow ? ' amanhã' : '');
  return <section id="contato" className="section location"><div className="wrap editorial-grid">
    <div><h2>{copy.title}</h2><address>{config.address}</address>
      <div className="copy-address"><button type="button" className="button" onClick={copyAddress}>{copy.copy.label}</button>
        <p role="status">{copied}</p></div>
      <p>{copy.addressNote}</p>
      <p>{copy.parking}</p><ContactLinks />
      <h3>{copy.hours.title}</h3><Hours />
      <p className={'open-status' + (status.open ? ' is-open' : '')}><span aria-hidden="true" />{message}</p>
      <p className="readout">{copy.openStatus.timezone}</p>
    </div>
    <div className="location-map">
      <svg viewBox="0 0 430 330" role="img" aria-label={copy.map.label}>
        <g className="map-blocks">
          <path d="M0 0H98L92 104L0 116Z" /><path d="M122 0H246L250 74L124 90Z" /><path d="M270 0H430V44L276 62Z" />
          <path d="M0 136L96 124L104 232L0 246Z" /><path d="M120 122L254 104L262 204L128 220Z" /><path d="M280 98L430 78V172L290 190Z" />
          <path d="M0 266L106 252L110 330H0Z" /><path d="M134 246L268 228L280 330H140Z" /><path d="M300 210L430 194V262L306 284Z" />
        </g>
        <path className="map-streets" d="M-10 112L440 54M-10 240L440 185M106 -10L162 340M254 -10L318 340M-10 305L440 266" />
        <path className="map-route" d="M-10 240L193 215L174 89" />
        <text className="map-street-name" transform="translate(300 200) rotate(-7)">{copy.map.street}</text>
        <rect className="map-poi" x="160" y="76" width="28" height="22" rx="3" /><text className="map-label" x="196" y="92">{copy.map.station}</text>
        <rect className="map-poi" x="300" y="120" width="22" height="22" rx="3" /><text className="map-label" x="291" y="160">{copy.map.parking}</text>
        <circle cx="193" cy="215" r="12" />
        <text x="211" y="235">IRON DISTRICT</text>
      </svg><p>Mapa ilustrativo · Bairro Estação</p>
    </div>
  </div></section>;
}

export function Faq() {
  return <section id="faq" className="section"><div className="wrap editorial-grid">
    <h2>{c.faq.title}</h2>
    <div className="faq-list">{c.faq.items.map(item => <details key={item.question}><summary>{item.question}</summary><p>{item.answer}</p></details>)}</div>
  </div></section>;
}

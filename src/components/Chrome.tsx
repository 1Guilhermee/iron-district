import {useEffect, useRef, useState} from 'react';
import {content as c} from '../content';
import {config, whatsappUrl} from '../config';
import {useFitText} from '../hooks/useFitText';
import {fill} from './Plans';

const links = [
  ['top', c.nav.home], ['estrutura', c.nav.facilities], ['modalidades', c.nav.classes],
  ['planos', c.nav.plans], ['treinadores', c.nav.coaches], ['contato', c.nav.contact],
];

export function Header() {
  const [open,setOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const menu = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const node = header.current;
    if (!node) return;
    const navLinks = node.querySelectorAll<HTMLAnchorElement>('.site-nav a[data-section]');
    const sections = Array.from(document.querySelectorAll<HTMLElement>('main > section[id]'));
    // The section crossing a line 36% down the viewport is the current one; no per-frame measuring.
    const crossing = new Set<Element>();
    let previous: string | undefined;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => entry.isIntersecting ? crossing.add(entry.target) : crossing.delete(entry.target));
      const active = sections.filter(section => crossing.has(section)).pop()?.id ?? previous ?? sections[0]?.id;
      if (active === previous) return;
      previous = active;
      navLinks.forEach(link => {
        if (link.hash === '#' + active) link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      });
    }, {rootMargin: '-36% 0px -64% 0px'});
    sections.forEach(section => observer.observe(section));
    return () => observer.disconnect();
  }, []);
  return <header ref={header} className="site-header" onKeyDown={event => {
    if (event.key !== 'Escape' || !open) return;
    setOpen(false); menu.current?.focus();
  }}>
    <a className="skip-link" href="#conteudo">Ir para o conteúdo</a>
    <div className="wrap header-inner">
      <a className="brand" href="#top" onClick={() => setOpen(false)}><img src="/logo-horizontal.svg" alt="IRON DISTRICT Training Club" width="160" height="40" /></a>
      <button ref={menu} className="icon-button menu-toggle" aria-expanded={open} aria-controls="site-nav"
        aria-label={open ? c.nav.menu.close : c.nav.menu.open} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={open ? 'M5 5l14 14M19 5L5 19' : 'M3 7h18M3 12h18M3 17h18'} /></svg></button>
      <nav id="site-nav" className={'site-nav' + (open ? ' open' : '')} aria-label="Navegação principal">
        {links.map(([id,label]) => <a key={id} href={'#' + id} data-section onClick={() => setOpen(false)}>{label}</a>)}
        <a className="button primary" href="#planos" onClick={() => setOpen(false)}>{c.nav.cta}</a>
      </nav>
    </div>
  </header>;
}

export function Hours() {
  const labels = Object.values(c.schedule.day);
  const groups = config.hours.reduce<{from: number; to: number; start: string; end: string}[]>((rows,[start,end],i) => {
    const last = rows[rows.length - 1];
    if (last?.start === start && last.end === end) last.to = i;
    else rows.push({from:i,to:i,start,end});
    return rows;
  }, []);
  return <ul className="hours">
    {groups.map(({from,to,start,end}) => <li key={from}><span>{labels[from]}{from !== to && ' a ' + labels[to].toLowerCase()}</span><span className="readout">{start}–{end}</span></li>)}
  </ul>;
}

export function ContactLinks() {
  const whatsapp = whatsappUrl();
  return <div className="contact-links">
    {config.phone && <a href={'tel:' + config.phone.replace(/[^+\d]/g,'')}>{config.phone}</a>}
    {whatsapp && <a href={whatsapp} target="_blank" rel="noreferrer">WhatsApp</a>}
    {config.instagram && <a href={'https://www.instagram.com/' + encodeURIComponent(config.instagram.replace(/^@/,'')) + '/'} target="_blank" rel="noreferrer">{config.instagram}</a>}
  </div>;
}

export function Footer() {
  const wordmark = useFitText<HTMLSpanElement>();
  return <footer className="site-footer">
    <div className="wrap">
      <div className="footer-grid">
        <div className="footer-brand"><a href="#top" className="brand"><img src="/logo-horizontal.svg" alt="IRON DISTRICT Training Club" width="160" height="40" /></a>
          <p>{c.footer.description}</p>
          <h3>{c.footer.contact.title}</h3><address>{config.address}</address><ContactLinks /></div>
        <div><h3>{c.footer.explore}</h3><ul>{links.map(([id,label]) => <li key={id}><a href={'#' + id}>{label}</a></li>)}</ul></div>
        <div><h3>{c.footer.classes.title}</h3><ul>{c.classes.items.slice(0, 4).map(item => <li key={item.name}><a href="#modalidades">{item.name}</a></li>)}
          <li><a href="#modalidades">{c.footer.classes.all} →</a></li></ul>
          <h3 className="footer-sub">{c.footer.plans.title}</h3><ul>{c.plans.items.map(item => <li key={item.name}><a href="#planos">{item.name}</a></li>)}</ul></div>
        <div><h3>{c.footer.hours.title}</h3><Hours /></div>
      </div>
      <div className="legal">
        <details id="privacidade"><summary>{c.footer.legal.privacy}</summary>
          <p>Os dados digitados ficam na página durante a demonstração. Os formulários não enviam nem armazenam dados e são apagados ao recarregar a página.</p></details>
        <a href="#termos" onClick={() => {const terms = document.querySelector<HTMLDetailsElement>('#termos'); if (terms) terms.open = true;}}>{c.footer.legal.terms}</a>
      </div>
      <div className="wordmark-wrap" aria-hidden="true"><span className="wordmark" ref={wordmark} data-motion="wordmark">
        {Array.from(c.footer.wordmark).map((letter, i) => <span key={i} className="wordmark-letter">{letter === ' ' ? ' ' : letter}</span>)}</span></div>
      <div className="footer-end"><p>{c.footer.disclaimer}</p><p>{fill(c.footer.copyright,{year:String(new Date().getFullYear())})}</p></div>
    </div>
  </footer>;
}

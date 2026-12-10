import {useEffect, useLayoutEffect, useState} from 'react';
import {config, formatPrice, priceFor} from './config';
import {Header, Footer} from './components/Chrome';
import {About, Coaches, Faq, Highlights, Location, Schedule, Testimonials, Trial} from './components/Editorial';
import {DemoForm} from './components/Forms';
import type {TrialChoice} from './components/Forms';
import {Plans} from './components/Plans';
import {Classes, Facilities, Hero} from './components/Scenes';
import {content as c} from './content';
import {useReducedMotion} from './hooks/useReducedMotion';
import {scrollToHash, startScroll} from './lib/scroll';
import {initMotion} from './motion';

export default function App() {
  const reduced = useReducedMotion();
  const [annual,setAnnual] = useState(false);
  const [plan,setPlan] = useState<{value: string}>();
  const [choice,setChoice] = useState<TrialChoice>();
  const [selectedPlan,setSelectedPlan] = useState('');
  useEffect(() => startScroll(reduced), [reduced]);
  // Before first paint, so scenes start in their opening pose instead of flashing their final one.
  useLayoutEffect(() => initMotion(reduced), [reduced]);
  useEffect(() => {
    if (location.hash) {
      const frame = requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
      return () => cancelAnimationFrame(frame);
    }
  }, []);

  const choose = (index: number) => {
    setPlan({value: String(index + 1)});
    scrollToHash('#pre-matricula');
    window.setTimeout(() => document.getElementById('enrollment-plan')?.focus({preventScroll: true}), 60);
  };

  useEffect(() => {
    const navigate = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || !(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
      const target = link?.hash && document.getElementById(link.hash.slice(1));
      if (!target || !link || target.id === 'conteudo') return;
      event.preventDefault();
      if (target instanceof HTMLDetailsElement) target.open = true;
      if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
      target.focus({preventScroll: true});
      scrollToHash(link.hash);
    };
    document.addEventListener('click', navigate);
    return () => document.removeEventListener('click', navigate);
  }, []);

  return <>
    <Header />
    <main id="conteudo" tabIndex={-1}>
      <Hero reduced={reduced} />
      <Highlights />
      <About />
      <Facilities key={String(reduced)} reduced={reduced} />
      <Classes reduced={reduced} book={setChoice} />
      <Plans annual={annual} setAnnual={setAnnual} choose={choose} />
      <section id="pre-matricula" className="section enrollment">
        <div className="wrap editorial-grid">
          <div><h2>{c.enrollment.title}</h2><p className="lead">{c.enrollment.description}</p>
            <PlanCard index={selectedPlan ? Number(selectedPlan) - 1 : -1} annual={annual} setAnnual={setAnnual} /></div>
          <DemoForm kind="enrollment" plan={plan} annual={annual} onPlanChange={setSelectedPlan} />
        </div>
      </section>
      <Coaches />
      <Schedule book={setChoice} />
      <Testimonials />
      <Trial choice={choice} />
      <Location />
      <Faq />
    </main>
    <Footer />
  </>;
}

function PlanCard({index, annual, setAnnual}: {index: number; annual: boolean; setAnnual: (value: boolean) => void}) {
  const p = c.plans;
  const item = p.items[index];
  return <div className="plan-summary" aria-live="polite">
    <p className="readout">{c.enrollment.card.title}</p>
    {item ? <>
      <h3>{item.name}</h3>
      <p className="plan-summary-price"><strong>{formatPrice(priceFor(index, annual))}</strong> {annual
        ? p.billing.annualLabel + ' · total de ' + formatPrice(priceFor(index, true) * 12)
        : p.billing.monthlyLabel}</p>
    </> : <p>{c.enrollment.card.empty}</p>}
    <div className="segmented" role="group" aria-label={c.enrollment.card.cycle}>
      <button type="button" aria-pressed={!annual} onClick={() => setAnnual(false)}>{p.billing.monthly}</button>
      <button type="button" aria-pressed={annual} onClick={() => setAnnual(true)}>{p.billing.annual} <span>−{config.annualDiscount}%</span></button>
    </div>
  </div>;
}

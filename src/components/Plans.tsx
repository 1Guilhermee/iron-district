import {useState} from 'react';
import {content as c} from '../content';
import {config, formatPrice, priceFor} from '../config';
import {Dialog} from './Forms';

export const fill = (text: string, values: Record<string,string>) =>
  text.replace(/\{(\w+)\}/g, (token,key: string) => values[key] ?? token);

const thresholds = [0,0,1,1,1,1,2,2,2];

export function Plans({annual, setAnnual, choose}: {
  annual: boolean; setAnnual: (value: boolean) => void; choose: (index: number) => void;
}) {
  const [detail, setDetail] = useState<number | null>(null);
  const p = c.plans;
  const features = Object.values(p.compare.feature);
  const included = (plan: number, feature: number) => plan >= thresholds[feature];
  const mark = (yes: boolean) => <span aria-label={yes ? p.compare.value.included : p.compare.notIncludedLabel}>{yes ? '✓' : p.compare.value.notIncluded}</span>;
  return <section id="planos" className="section plans">
    <div className="wrap">
      <div className="split-title"><h2>{p.title}</h2>
        <div className="segmented" role="group" aria-label="Periodicidade do plano">
          <button type="button" aria-pressed={!annual} onClick={() => setAnnual(false)}>{p.billing.monthly}</button>
          <button type="button" aria-pressed={annual} onClick={() => setAnnual(true)}>{p.billing.annual} <span>−{config.annualDiscount}%</span></button>
        </div>
      </div>
      <p className="demo-strip">{p.disclaimer}{annual && ' ' + p.billing.annualNote.replace('15%', config.annualDiscount + '%')}</p>
      <div className="plan-grid" data-motion="plan-grid">
        {p.items.map((item,i) => <article className={'plan-card' + (i === 1 ? ' featured' : '')} key={item.name} data-motion="plan-card">
          <div className="plan-tag">{i === 1 && <span>{p.badge.recommended}</span>}</div>
          <h3>{item.name}</h3><p className="plan-audience">{item.audience}</p>
          <div className="price"><strong>{formatPrice(priceFor(i,annual))}</strong>
            <span>{annual ? p.billing.annualLabel + ' · total de ' + formatPrice(priceFor(i,true) * 12) : p.billing.monthlyLabel}</span></div>
          <ul className="plan-diffs">{item.differences.map(text => <li key={text}>{text}</li>)}</ul>
          <div className="plan-actions">
            <button className={'button' + (i === 1 ? ' primary' : '')} type="button" onClick={() => choose(i)}>{item.cta}</button>
            <button className="text-button" type="button" onClick={() => setDetail(i)} aria-label={item.detailsLink + ' ' + item.name}>{item.detailsLink}</button>
          </div>
        </article>)}
      </div>
      <div className="comparison">
        <h3>{p.compare.title}</h3>
        <table aria-label={p.compare.ariaLabel}>
          <thead><tr><th scope="col">Benefício</th>{p.items.map(item => <th scope="col" key={item.name}>{item.name}</th>)}</tr></thead>
          <tbody>{features.map((label,i) => <tr key={label}><th scope="row">{label}</th>
            {p.items.map((item,index) => <td key={item.name}>{mark(included(index,i))}</td>)}
          </tr>)}</tbody>
        </table>
        <ul className="comparison-list" aria-label={p.compare.ariaLabel}>
          {features.map((label,i) => <li key={label}><strong>{label}</strong>
            <dl>{p.items.map((item,index) => <div key={item.name}><dt>{item.name}</dt><dd>{mark(included(index,i))}</dd></div>)}</dl>
          </li>)}
        </ul>
        <div className="comparison-cta"><p className="readout">{p.compare.cta}</p>
          <div className="actions">{p.items.map((item,i) => <button key={item.name} type="button"
            className={'button' + (i === 1 ? ' primary' : '')} onClick={() => choose(i)}>{item.cta}</button>)}</div>
        </div>
      </div>
      <details id="termos"><summary>{p.terms.title}</summary><p>{p.terms.body.replace('15%', config.annualDiscount + '%')}</p></details>
    </div>
    {detail !== null && <Dialog title={fill(p.details.title,{plan:p.items[detail].name})} close={() => setDetail(null)} closeLabel={p.details.close}>
      <p className="readout">{annual
        ? fill(p.details.priceAnnual,{monthlyEquivalent:formatPrice(priceFor(detail,true)),annualTotal:formatPrice(priceFor(detail,true)*12)})
        : fill(p.details.priceMonthly,{price:formatPrice(priceFor(detail,false))})}</p>
      <ul>{p.items[detail].benefits.map(benefit => <li key={benefit}>{benefit}</li>)}</ul>
      <p>{p.details.disclaimer}</p>
      <button type="button" className="button primary" onClick={() => {const plan = detail; setDetail(null); choose(plan);}}>
        {fill(p.details.choose,{plan:p.items[detail].cta.replace('Escolher ','')})}</button>
    </Dialog>}
  </section>;
}

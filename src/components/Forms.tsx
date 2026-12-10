import {useEffect, useId, useRef, useState} from 'react';
import type {FormEvent, ReactNode} from 'react';
import {content as c} from '../content';
import {formatPrice, localClock, priceFor, whatsappUrl} from '../config';

export function Dialog({title, close, children, closeLabel = c.common.close}: {
  title: string; close: () => void; children: ReactNode; closeLabel?: string;
}) {
  const box = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = box.current;
    if (!dialog) return;
    const trigger = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({preventScroll: true});
    };
  }, []);
  return <dialog ref={box} aria-labelledby={id} data-lenis-prevent onCancel={event => {event.preventDefault(); close();}}>
    <div className="dialog-heading"><h3 id={id}>{title}</h3><button type="button" className="icon-button" onClick={close} aria-label={closeLabel}>×</button></div>
    {children}
  </dialog>;
}

export type TrialChoice = {mode: string; date: string; time: string};

export function dateForDay(day: number, time: string, now = new Date()) {
  const local = localClock(now);
  const delta = (day - local.day + 7) % 7;
  const [year, month, date] = local.date.split('-').map(Number);
  const choice = new Date(Date.UTC(year, month - 1, date + (delta === 0 && time <= local.time ? 7 : delta)));
  return choice.toISOString().slice(0, 10);
}

function slotsFor(date: string, mode: string) {
  if (!date || !mode) return [];
  const now = localClock();
  const day = (new Date(date + 'T12:00:00Z').getUTCDay() + 6) % 7;
  if (date < now.date) return [];
  return (c.schedule.items[day] ?? []).filter(slot => String(slot.mode + 1) === mode && (date !== now.date || slot.time > now.time));
}

const dayLabel = new Intl.DateTimeFormat('pt-BR', {timeZone: 'UTC', weekday: 'short', day: '2-digit', month: '2-digit'});

/** Next 14 days in the club's time zone, labelled in pt-BR (dd/mm) regardless of the browser locale. */
export function upcomingDates(now = localClock()) {
  const [year, month, day] = now.date.split('-').map(Number);
  return Array.from({length: 14}, (_, i) => {
    const date = new Date(Date.UTC(year, month - 1, day + i));
    return {value: date.toISOString().slice(0, 10), label: (i === 0 ? 'Hoje, ' : i === 1 ? 'Amanhã, ' : '') + dayLabel.format(date).replace('.', '')};
  });
}

function maskPhone(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length < 3) return digits ? '(' + digits : '';
  const split = digits.length === 11 ? 7 : 6;
  const number = digits.slice(2, split) + (digits.length > split ? '-' + digits.slice(split) : '');
  return '(' + digits.slice(0, 2) + ') ' + number;
}

const nameWord = /\p{L}{1,}/u;
// At least two words with letters ("Maria Silva"); digits or symbols alone do not count.
const fullName = (name: string) => name.split(/\s+/).filter(word => nameWord.test(word)).length >= 2;
// local@domain.tld: no spaces, a single @, dotted domain labels and a 2+ letter TLD.
const emailPattern = /^[^\s@.]+(?:\.[^\s@.]+)*@(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/;
const maxLengths = {name: 80, email: 120, phone: 15} as const;
const phonePattern = /^[1-9]\d(?:[2-8]\d{7}|9\d{8})$/;

export function DemoForm({kind, plan, annual = false, choice, onPlanChange, onModeChange}: {
  kind: 'enrollment' | 'trial'; plan?: {value: string}; annual?: boolean; choice?: TrialChoice;
  onPlanChange?: (value: string) => void; onModeChange?: (value: string) => void;
}) {
  const enrollment = kind === 'enrollment';
  const [errors, setErrors] = useState<Record<string,string>>({});
  const [summary, setSummary] = useState<string[][] | null>(null);
  const [phone, setPhone] = useState('');
  const [selectedPlan, setSelectedPlan] = useState(plan?.value ?? '');
  const [mode, setMode] = useState(choice?.mode ?? '');
  const [date, setDate] = useState(choice?.date ?? '');
  const [time, setTime] = useState(choice?.time ?? '');
  const copy = c[kind];
  const prefix = kind + '-';
  const now = localClock();
  const slots = slotsFor(date, mode);
  const [summaryAnnual, setSummaryAnnual] = useState(false);
  const clearError = (key: string) => setErrors(previous => {
    if (!previous[key]) return previous;
    return {...previous, [key]: ''};
  });
  useEffect(() => { onPlanChange?.(selectedPlan); }, [onPlanChange, selectedPlan]);
  useEffect(() => { onModeChange?.(mode); }, [onModeChange, mode]);
  useEffect(() => {
    if (!plan) return;
    setSelectedPlan(plan.value);
    setErrors(previous => ({...previous, plan: ''}));
  }, [plan]);
  useEffect(() => {
    if (!choice) return;
    setMode(choice.mode); setDate(choice.date); setTime(choice.time);
    setErrors({});
  }, [choice]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const read = (key: string) => String(fields.get(key) ?? '').trim();
    const name = read('name');
    const email = read('email');
    const e = c.enrollment.errors;
    const t = c.trial.errors;
    const invalid: Record<string,string> = {};
    if (!name) invalid.name = enrollment ? e.name.required : t.required;
    else if (!fullName(name) || name.length > maxLengths.name) invalid.name = enrollment ? e.name.invalid : t.name;
    if (!phone) invalid.phone = enrollment ? e.phone.required : t.required;
    else if (!phonePattern.test(phone.replace(/\D/g, ''))) invalid.phone = enrollment ? e.phone.invalid : t.phone;
    if (!email) invalid.email = enrollment ? e.email.required : t.required;
    else if (!emailPattern.test(email) || email.length > maxLengths.email) invalid.email = enrollment ? e.email.invalid : t.email;
    if (enrollment) {
      if (!selectedPlan) invalid.plan = e.plan.required;
      if (!read('window')) invalid.window = e.time.required;
      if (!fields.has('privacy')) invalid.privacy = e.privacy.required;
    } else {
      if (!mode) invalid.mode = t.required;
      if (!date) invalid.date = t.required;
      else if (date < now.date) invalid.date = 'Escolha hoje ou uma data futura.';
      if (!slotsFor(date, mode).some(slot => slot.time === time)) invalid.time = 'Escolha um horário disponível.';
    }
    setErrors(invalid);
    if (Object.keys(invalid).length) {
      const first = Array.from(event.currentTarget.elements).find(element => element instanceof HTMLElement && invalid[(element as HTMLInputElement).name]);
      if (first instanceof HTMLElement) first.focus();
      return;
    }

    const rows = [[copy.fields.name.label, name], [copy.fields.phone.label, phone], [copy.fields.email.label, email]];
    if (enrollment) {
      const index = Number(selectedPlan) - 1;
      const price = priceFor(index, annual);
      rows.push([c.enrollment.fields.plan.label, c.plans.items[index].name],
        ['Valor demonstrativo', formatPrice(price) + ' / mês' + (annual ? ' · total anual de ' + formatPrice(price * 12) : '')],
        [c.enrollment.fields.time.label, read('window')]);
      setSummaryAnnual(annual);
    } else {
      rows.push([c.trial.fields.class.label, c.classes.items[Number(mode) - 1].name],
        [c.trial.fields.date.label, upcomingDates().find(item => item.value === date)?.label ?? date.split('-').reverse().join('/')], [c.trial.fields.time.label, time]);
    }
    setSummary(rows);
  }

  function field(key: string, label: string, control: ReactNode, helper?: string) {
    return <div className="field"><label htmlFor={prefix + key}>{label}</label>{control}
      {helper && !errors[key] && <p className="field-help" id={prefix + key + '-help'}>{helper}</p>}
      {errors[key] && <p className="field-error" id={prefix + key + '-error'}>{errors[key]}</p>}</div>;
  }

  const attrs = (key: string, helper = false) => ({
    id: prefix + key, name: key, required: true, 'aria-invalid': Boolean(errors[key]),
    'aria-describedby': errors[key] ? prefix + key + '-error' : helper ? prefix + key + '-help' : undefined,
  });
  const fieldText = (key: 'name' | 'phone' | 'email', type: string, autoComplete: string) => {
    const options = copy.fields[key];
    return field(key, options.label, <input {...attrs(key)} type={type} autoComplete={autoComplete} placeholder={options.placeholder}
      value={key === 'phone' ? phone : undefined} maxLength={maxLengths[key]} onChange={event => {
        if (key === 'phone') setPhone(maskPhone(event.target.value));
        clearError(key);
      }} />);
  };
  const enroll = c.enrollment.fields;
  const trial = c.trial.fields;
  const whatsapp = whatsappUrl();
  const dates = upcomingDates(now);
  const timeHelper = !mode || !date ? trial.time.helper : undefined;
  const steps = (current: number) => <ol className="form-steps" aria-label={c.forms.stepsLabel}>
    {c.forms.steps.map((label, i) => <li key={label} aria-current={i === current ? 'step' : undefined}>{label}</li>)}
  </ol>;

  return <>
    <form className="demo-form" id={prefix + 'form'} noValidate onSubmit={submit}>
      <div className="form-head">{steps(0)}<p className="form-outcome">{copy.outcome} {c.forms.allRequired}</p></div>
      <fieldset className="form-group"><legend>{c.forms.choice}</legend>
      {enrollment ? <>
        {field('plan', enroll.plan.label, <select {...attrs('plan')} value={selectedPlan} onChange={event => {setSelectedPlan(event.target.value); clearError('plan');}}>
          <option value="">{enroll.plan.placeholder}</option>{c.plans.items.map((item,i) => <option key={item.name} value={i + 1}>{item.name}</option>)}
        </select>)}
        {field('window', enroll.time.label, <select {...attrs('window')} defaultValue="" onChange={() => clearError('window')}>
          <option value="">{enroll.time.placeholder}</option>{enroll.time.options.map(item => <option key={item}>{item}</option>)}
        </select>)}
      </> : <>
        {field('mode', trial.class.label, <select {...attrs('mode')} value={mode} onChange={event => {setMode(event.target.value); setTime(''); clearError('mode');}}>
          <option value="">{trial.class.placeholder}</option>{c.classes.items.map((item,i) => <option key={item.name} value={i + 1}>{item.name}</option>)}
        </select>)}
        {field('date', trial.date.label, <select {...attrs('date', true)} value={date}
          onChange={event => {setDate(event.target.value); setTime(''); clearError('date');}}>
          <option value="">{trial.date.placeholder}</option>
          {dates.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>, trial.date.helper)}
        {field('time', trial.time.label, <select {...attrs('time', Boolean(timeHelper))} value={time} onChange={event => {setTime(event.target.value); clearError('time');}}>
          <option value="">{date && mode && !slots.length ? 'Sem horários para esta data' : trial.time.placeholder}</option>
          {slots.map(slot => <option key={slot.time}>{slot.time}</option>)}
        </select>, timeHelper)}
      </>}
      </fieldset>
      <fieldset className="form-group"><legend>{c.forms.personal}</legend>
      {fieldText('name','text','name')}
      {fieldText('phone','tel','tel-national')}
      {fieldText('email','email','email')}
      {enrollment && <div className="form-wide">
        <div className="checkbox"><input {...attrs('privacy')} type="checkbox" onChange={() => clearError('privacy')} />
          <label htmlFor={prefix + 'privacy'}>{enroll.privacy.label}</label></div>
        {errors.privacy && <p className="field-error" id={prefix + 'privacy-error'}>{errors.privacy}</p>}
        <a href="#privacidade">{c.common.privacyLink}</a>
      </div>}
      </fieldset>
      {Object.values(errors).some(Boolean) && <p className="field-error" role="alert">{c.common.formError}</p>}
      <div className="form-submit"><button className="button primary" type="submit">{copy.submit}</button>
        <p className="readout">{c.forms.nothingSent}</p></div>
    </form>
    {summary && <Dialog title={copy.confirmation.title} close={() => setSummary(null)}>
      {steps(1)}
      <p>{copy.confirmation.body}</p>
      {enrollment && <h4>{c.enrollment.summary.title} · {summaryAnnual ? c.plans.billing.annual : c.plans.billing.monthly}</h4>}
      <dl className="summary">{summary.map(([title,value]) => <div key={title}><dt>{title}</dt><dd>{value}</dd></div>)}</dl>
      <div className="actions">
        <button className="button primary" type="button" onClick={() => setSummary(null)}>{enrollment ? c.enrollment.confirmation.edit : c.trial.confirmation.close}</button>
        {enrollment && whatsapp && <a className="button" href={whatsapp} target="_blank" rel="noreferrer">{c.enrollment.whatsapp.label}</a>}
      </div>
    </Dialog>}
  </>;
}

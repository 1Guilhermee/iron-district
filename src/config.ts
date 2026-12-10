export const config = {
  prices: [8990, 12990, 17990],
  annualDiscount: 15,
  whatsapp: '',
  phone: '',
  instagram: '',
  address: 'Rua das Oficinas, 000 — Bairro Estação, Cidade Exemplo — SP, CEP 00000-000',
  timeZone: 'America/Sao_Paulo',
  hours: [
    ['05:00', '23:00'], ['05:00', '23:00'], ['05:00', '23:00'],
    ['05:00', '23:00'], ['05:00', '23:00'], ['07:00', '18:00'], ['08:00', '14:00'],
  ],
};

const brl = new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL'});
export const formatPrice = (cents: number) => brl.format(cents / 100);
export const priceFor = (index: number, annual: boolean) =>
  annual ? Math.round(config.prices[index] * (100 - config.annualDiscount) / 100) : config.prices[index];

const formatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: config.timeZone, weekday: 'short', year: 'numeric',
  month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function localClock(date = new Date()) {
  const parts = Object.fromEntries(formatter.formatToParts(date).map(({type, value}) => [type, value]));
  return {
    day: days.indexOf(parts.weekday),
    date: [parts.year, parts.month, parts.day].join('-'),
    time: parts.hour + ':' + parts.minute,
  };
}

export function openingStatus(date = new Date()) {
  const {day, time} = localClock(date);
  const [opens, closes] = config.hours[day];
  if (time < opens) return {open: false, time: opens, tomorrow: false};
  if (time < closes) return {open: true, time: closes, tomorrow: false};
  return {open: false, time: config.hours[(day + 1) % 7][0], tomorrow: true};
}

export const whatsappUrl = () => {
  const digits = config.whatsapp.replace(/\D/g, '');
  return /^\d{10,15}$/.test(digits) ? 'https://wa.me/' + digits : '';
};

export interface Media {
  src: string;
  width: number;
  height: number;
}

const media = (file: string, width: number, height: number): Media => ({src: '/media/' + file, width, height});

const areas = ['recepcao', 'vestiario', 'musculacao', 'pesos-livres', 'cardio', 'funcional', 'estudio', 'descanso'];
const classes = ['musculacao', 'funcional', 'hiit', 'spinning', 'cross', 'pilates', 'boxe', 'alongamento'];

/** Single media map: every photo on the page comes from here. */
export const images = {
  hero: [media('hero-bg-d.webp', 2400, 1350), media('hero-bg-m.webp', 1080, 1920)],
  facilities: areas.map(name => media('area-' + name + '.webp', 1800, 1200)),
  classes: classes.map(name => media('mod-' + name + '.webp', 1200, 1500)),
  coaches: [1, 2, 3, 4].map(i => media('coach-' + i + '.webp', 1000, 1250)),
  testimonials: [2, 1, 4, 3, 5].map(i => media('aluno-' + i + '.webp', 600, 600)),
  trial: [media('cta-atleta.webp', 2400, 1350), media('cta-atleta-m.webp', 1080, 1920)],
  highlights: media('diferencial-equipamentos.webp', 1800, 1200),
  detail: media('diferencial-detalhe.webp', 1800, 1200),
  about: media('sobre-comunidade.webp', 1800, 1200),
};

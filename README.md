# IRON DISTRICT — Training Club

Site de uma academia premium **fictícia**, feito como demonstração. A página conta a história do espaço enquanto a pessoa rola: um kettlebell em 3D no topo, um tour pela estrutura, modalidades, planos, equipe, horários e formulários.

> **Aviso de demonstração**
> - A IRON DISTRICT não existe. Nomes, depoimentos, endereço, telefone, horários e preços são fictícios.
> - **Nada é enviado.** Os formulários só mostram um resumo na própria página; nenhum dado sai do navegador.
> - Não há matrícula, agendamento nem cobrança reais.

## Tecnologias

- **Vite 6**, **React 19**, **TypeScript**, **Tailwind CSS v4**
- **[three](https://threejs.org)**: kettlebell 3D do topo, carregado só quando precisa
- **[Lenis](https://github.com/darkroomengineering/lenis)**: rolagem suave
- Animações guiadas pela rolagem em um único loop de quadros, sem estado do React durante a rolagem
- Sem back-end, sem cookies, sem rastreamento e sem chamadas a outros sites

## Como rodar

Precisa do **Node.js 20.19+** (ou 22.12+).

```bash
npm install        # instala as dependências
npm run dev        # site em http://localhost:3006
npm run lint       # confere os tipos do TypeScript
npm run build      # gera a versão final em dist/
npm run preview    # serve a pasta dist/ em http://localhost:3006
```

## Deploy

O projeto está pronto para a **Vercel** (plano gratuito):

1. Na Vercel, clique em **Add New → Project** e importe este repositório.
2. A Vercel reconhece o Vite sozinha: build `npm run build`, saída `dist`.
3. Clique em **Deploy**.

O `vercel.json` já aplica os cabeçalhos de segurança: política de conteúdo (CSP), HSTS, proteção contra iframe e cache longo para arquivos.

> Se você alterar os blocos `<style>` do `index.html`, o hash deles muda e o CSP passa a bloquear esses estilos. Atualize os valores `sha256-…` do `style-src` em `vercel.json`.

### Aparecer no Google

Por ser demonstração, o site está escondido dos buscadores em três lugares: `noindex` no `index.html`, `X-Robots-Tag` no `vercel.json` e `Disallow: /` no `robots.txt` gerado no build (`vite.config.ts`). Para publicar de verdade, retire os três. Se quiser gerar o `sitemap.xml`, defina a variável `SITE_URL` com o endereço do site.

## Estrutura

```
├─ index.html          página base, metadados e fontes locais
├─ vercel.json         cabeçalhos de segurança e cache
├─ vite.config.ts      build: gera robots.txt e sitemap.xml
├─ src/
│  ├─ App.tsx          ordem das seções e estado compartilhado
│  ├─ content.ts       todo o texto do site (pt-BR)
│  ├─ config.ts        preços, fuso de Brasília, status "aberto agora"
│  ├─ media.ts         lista das imagens
│  ├─ components/      seções da página
│  ├─ hooks/           movimento reduzido, revelações, ajuste de texto
│  ├─ lib/             rolagem suave e loop único de quadros
│  ├─ motion/          animações de cada cena
│  ├─ three/           kettlebell 3D
│  └─ index.css        tema e estilos
└─ public/
   ├─ media/           fotos em WebP
   ├─ video/           vídeos MP4/WebM e capas
   └─ fonts/           fontes WOFF2 locais e licenças
```

## Seções

Hero · Diferenciais · Sobre · Estrutura (tour com 8 áreas) · Modalidades · Planos (mensal/anual) · Pré-matrícula · Treinadores · Horários · Depoimentos · Treino experimental · Contato · FAQ · Rodapé

## Acessibilidade

Navegação por teclado, foco visível, textos alternativos, avisos lidos por leitores de tela e respeito ao "reduzir movimento" do sistema: as cenas animadas viram páginas estáticas e os vídeos mostram só a imagem de capa.

## Créditos

- **Fontes** (SIL Open Font License 1.1): Barlow Condensed, Manrope e IBM Plex Mono. Ver `public/fonts/LICENSES.txt`.
- **Imagens e vídeos:** apenas ilustrativos.

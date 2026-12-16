'use strict';

const root = document.querySelector('#content');
const navigation = document.querySelector('#nav');
const menu = document.querySelector('.menu');
const collator = new Intl.Collator('ru', { numeric: true, sensitivity: 'base' });
const workById = new Map(works.map(work => [work.id, work]));
const routes = {
  catalog: 'Каталог',
  about: 'Статьи о Серове',
  chronicle: 'Хроника жизни и творчества',
  exhibition: 'О выставке',
  credits: 'О программе',
};
const collections = {
  painting: 'Живопись',
  drawing: 'Рисунок',
  print: 'Гравюра',
  attributed: 'Ранее приписываемые В. А. Серову',
  former: 'Ранее принадлежавшие Русскому музею',
};
const pageSize = 24;
const catalogPeriods = [1870, 1880, 1890, 1900, 1910];

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}
const e = escapeHtml;
const workUrl = (work, params = '') => '#/art/' + encodeURIComponent(work.id) + params;
const catalogUrl = params => '#/catalog' + params;
const paragraphs = value => value.split('\n').filter(line => line.trim()).map(line => '<p>' + e(line) + '</p>').join('');
const heading = (title, lead = '', before = '') =>
  '<header class="shell page-hero">' + before + '<h1>' + e(title) + '</h1>' +
  (lead ? '<p class="lead">' + e(lead) + '</p>' : '') + '</header>';

function workImage(work, lazy = true) {
  const size = work.imageSize ? ' width="' + work.imageSize[0] + '" height="' + work.imageSize[1] + '"' : '';
  return '<img src="' + e(work.image) + '" alt="' + e(work.title) + '"' + size +
    (lazy ? ' loading="lazy" decoding="async"' : ' fetchpriority="high"') + '>';
}

function card(work, params = '', lazy = true) {
  const cover = work.image
    ? '<div class="card-image">' + workImage(work, lazy) + '</div>'
    : '<div class="card-image unavailable">Репродукция недоступна</div>';
  return '<a class="card" href="' + e(workUrl(work, params)) + '">' + cover +
    '<div class="card-copy"><p>' + e(collections[work.collection]) + ' · ' + e(work.year) +
    '</p><h3>' + e(work.title) + '</h3></div></a>';
}

function home() {
  const hero = workById.get('Ж-4307');
  const selected = ['Ж-4283', 'Ж-4311', 'Ж-4310'].map(id => workById.get(id));
  const links = [
    ['exhibition', routes.exhibition, 'Владимир Леняшин о юбилейной выставке 2005 года'],
    ...edition.essays.map(essay => ['essay/' + essay.id, essay.title, essay.author]),
    ['chronicle', routes.chronicle, 'Биографическая летопись Владимира Круглова'],
  ];
  return '<section class="hero"><div class="shell hero-grid"><div class="hero-copy">' +
    '<p class="eyebrow">Из собрания Русского музея</p><h1>Валентин<br>Серов</h1>' +
    '<p class="lead">Живопись и графика. Мультимедийное издание к 140-летию со дня рождения художника.</p>' +
    '<a class="button primary" href="#/catalog">Открыть каталог</a>' +
    '</div><figure class="hero-art"><a href="' + workUrl(hero) + '">' + workImage(hero, false) +
    '</a><figcaption>' + e(hero.title) + ', ' + e(hero.year) + '</figcaption></figure></div></section>' +
    '<section class="shell home-section"><div class="section-heading"><h2>Избранные произведения</h2>' +
    '<a class="text-link" href="#/catalog">Все произведения</a></div>' +
    '<div class="grid">' + selected.map(work => card(work, '', false)).join('') + '</div></section>' +
    '<section class="reading-band"><div class="shell home-section reading-grid"><h2>Материалы издания</h2>' +
    linkList(links) + '</div></section>';
}

function linkList(links) {
  return '<ul class="link-list">' + links.map(([path, title, note]) =>
    '<li><a href="#/' + path + '"><strong>' + e(title) + '</strong><small>' + e(note) +
    '</small></a></li>').join('') + '</ul>';
}

function catalog() {
  const categories = Object.entries(collections).map(([id, title]) => '<option value="' + id + '">' + e(title) + '</option>');
  const periods = catalogPeriods.map(year => '<option value="' + year + '">' + year + '-' + (year + 9) + '</option>');
  return heading('Каталог', 'Живопись, рисунки и гравюры из мультимедийного издания Русского музея.') +
    '<section class="shell catalog"><form class="toolbar" id="catalog-form">' +
    '<label class="search-field">Поиск<input id="search" name="q" type="search" autocomplete="off" ' +
    'placeholder="Название, год или инвентарный номер"></label>' +
    '<label>Раздел<select id="filter" name="kind"><option value="all">Все разделы</option>' + categories.join('') + '</select></label>' +
    '<label>Период<select name="period"><option value="all">Все годы</option>' + periods.join('') + '</select></label>' +
    '<label>Указатель<select name="sort"><option value="year">Хронологический</option>' +
    '<option value="name">Алфавитный</option></select></label>' +
    '</form><div class="catalog-summary"><p id="catalog-count" role="status"></p>' +
    '<button class="quiet-button" type="button" data-reset hidden>Сбросить фильтры</button></div>' +
    '<div id="catalog-results" class="grid"></div><div id="catalog-pages" class="pager"></div></section>';
}

const normalized = value => String(value ?? '').toLocaleLowerCase('ru').replaceAll('ё', 'е')
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const yearOf = work => Number(work.year.match(/\d{4}/)?.[0] ?? 9999);

function closeWord(term, word) {
  if (word.includes(term)) return true;
  if (!/^\p{L}{4,}$/u.test(term) || !/^\p{L}+$/u.test(word)) return false;
  const limit = term.length >= 6 ? 2 : 1;
  word = word.slice(0, term.length + limit);
  if (term.length - word.length > limit) return false;
  const matrix = Array.from({ length: term.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= word.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= term.length; i++) {
    for (let j = 1; j <= word.length; j++) {
      const cost = Number(term[i - 1] !== word[j - 1]);
      matrix[i][j] = Math.min(matrix[i - 1][j] + 1, matrix[i][j - 1] + 1, matrix[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && term[i - 1] === word[j - 2] && term[i - 2] === word[j - 1]) {
        matrix[i][j] = Math.min(matrix[i][j], matrix[i - 2][j - 2] + 1);
      }
    }
  }
  return matrix[term.length].slice(term.length - limit).some(distance => distance <= limit);
}

const searchWords = new Map(works.map(work => [work.id,
  normalized([work.title, work.year, work.inventory, work.id, work.series, collections[work.collection]].join(' ')).split(' '),
]));

function filteredWorks(params) {
  const terms = normalized((params.get('q') ?? '').slice(0, 150)).split(' ').filter(Boolean);
  const kind = params.get('kind');
  const period = Number(params.get('period'));
  const result = works.filter(work =>
    (!Object.hasOwn(collections, kind) || kind === work.collection) &&
    (kind !== 'Портрет' || work.category === 'Портрет') &&
    (kind !== 'other' || work.category !== 'Портрет') &&
    (!catalogPeriods.includes(period) || (
      yearOf(work) <= period + 9 && lastYearOf(work) >= period
    )) &&
    terms.every(term => searchWords.get(work.id).some(word => closeWord(term, word))));
  return result.sort((a, b) => (params.get('sort') === 'name' ? collator.compare(a.title, b.title) : yearOf(a) - yearOf(b)) ||
    (a.sourceOrder ?? 0) - (b.sourceOrder ?? 0) || collator.compare(a.title, b.title));
}

function lastYearOf(work) {
  const years = work.year.match(/\d{4}/g) ?? [];
  const last = years.at(-1);
  return Number(last ?? 0) + (last && work.year.endsWith(last + '-е') ? 9 : 0);
}

function queryString(params) {
  const value = params.toString();
  return value ? '?' + value : '';
}

function pageParams(params, page) {
  const copy = new URLSearchParams(params);
  if (page > 1) copy.set('page', page);
  else copy.delete('page');
  return queryString(copy);
}

function setupCatalog(params) {
  const form = document.querySelector('#catalog-form');
  const { q, kind, period, sort } = form.elements;
  const reset = root.querySelector('[data-reset]');
  const results = root.querySelector('#catalog-results');
  q.value = params.get('q') ?? '';
  q.maxLength = 150;
  kind.value = Object.hasOwn(collections, params.get('kind')) ? params.get('kind') : 'all';
  period.value = catalogPeriods.includes(Number(params.get('period'))) ? params.get('period') : 'all';
  sort.value = params.get('sort') === 'name' ? 'name' : 'year';
  const draw = () => {
    const found = filteredWorks(params);
    const nPages = Math.ceil(found.length / pageSize);
    const page = Math.max(1, Math.min(nPages, Number.parseInt(params.get('page'), 10) || 1));
    const first = (page - 1) * pageSize;
    root.querySelector('#catalog-count').textContent = found.length
      ? (first + 1) + '-' + Math.min(first + pageSize, found.length) + ' из ' + found.length
      : 'Найдено 0 произведений';
    reset.hidden = !params.has('q') && !params.has('kind') && !params.has('sort') && !params.has('period');
    results.innerHTML = found.length
      ? found.slice(first, first + pageSize).map(work => card(work, pageParams(params, page))).join('')
      : '<p class="empty">По вашему запросу ничего не найдено.</p>';
    const link = (to, label) => '<a class="button" href="' + e(catalogUrl(pageParams(params, to))) + '">' + label + '</a>';
    root.querySelector('#catalog-pages').innerHTML = nPages > 1
      ? (page > 1 ? link(page - 1, 'Назад') : '') + '<span>Страница ' + page + ' из ' + nPages + '</span>' +
        (page < nPages ? link(page + 1, 'Далее') : '')
      : '';
  };
  const update = () => {
    params = new URLSearchParams();
    if (q.value.trim()) params.set('q', q.value.trim());
    if (kind.value !== 'all') params.set('kind', kind.value);
    if (period.value !== 'all') params.set('period', period.value);
    if (sort.value !== 'year') params.set('sort', sort.value);
    history.replaceState(null, '', catalogUrl(queryString(params)));
    draw();
  };
  let timer;
  form.addEventListener('submit', event => { event.preventDefault(); clearTimeout(timer); update(); });
  q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(update, 110); });
  form.addEventListener('change', event => {
    if (event.target === q) return;
    clearTimeout(timer);
    update();
  });
  reset.addEventListener('click', () => { form.reset(); update(); q.focus(); });
  draw();
}

function detail(work, params) {
  if (!work) return missing();
  const found = filteredWorks(params);
  const i = found.indexOf(work);
  const qs = queryString(params);
  const prev = i > 0 ? found[i - 1] : null;
  const next = i >= 0 ? found[i + 1] : null;
  const navigationLink = (item, label) => item
    ? '<a href="' + e(workUrl(item, qs)) + '"><span>' + label + '</span><strong>' + e(item.title) + '</strong></a>' : '';
  const fields = [
    ['Техника и размер', work.material], ['Местонахождение', work.location],
    ['Подпись и надписи', work.inscription], ['Поступление', work.acquisition], ['Инвентарный номер', work.inventory],
  ].filter(([, value]) => value).map(([title, value]) => '<dt>' + title + '</dt><dd>' + e(value) + '</dd>');
  const images = work.image ? [{
    image: work.image,
    label: work.imageSourcePage ? 'Музейная репродукция' : 'Лицевая сторона',
    zoom: work.zoom,
  }, ...(work.variants ?? [])] : [];
  return '<article class="detail"><div class="shell detail-grid"><div>' +
    '<a class="back" href="' + e(catalogUrl(qs)) + '">В каталог</a>' +
    '<figure class="detail-art">' + (images.length
      ? '<button class="art-zoom" type="button" data-view="' + e(images[0].zoom ?? images[0].image) +
        '" data-alt="' + e(work.title) + '" aria-label="Открыть изображение">' + workImage(work, false) + '</button>'
      : '<div class="unavailable">Репродукция недоступна</div>') + '</figure>' +
    (images.length > 1 ? '<div class="art-variants">' + images.map((item, index) =>
      '<button class="quiet-button" type="button" data-variant="' + index + '" data-image="' + e(item.image) +
      '" data-zoom="' + e(item.zoom ?? item.image) + '" data-label="' + e(item.label) + '" aria-pressed="' +
      (index === 0) + '">' + e(item.label) + '</button>').join('') + '</div>' : '') +
    '</div><div class="detail-copy"><p class="eyebrow">' + e(collections[work.collection]) + '</p>' +
    '<h1>' + e(work.title) + '</h1><p class="lead">' + e(work.year) + '</p>' +
    (work.series ? '<p class="series">' + e(work.series) + '</p>' : '') +
    (fields.length ? '<dl>' + fields.join('') + '</dl>' : '') +
    (work.description ? '<div class="description">' + paragraphs(work.description) + '</div>' : '') +
    (work.imageSourcePage ? '<p class="source-note"><a href="' + e(work.imageSourcePage) +
      '">Репродукция в Виртуальном Русском музее</a></p>' : '') +
    '</div></div><div class="shell detail-nav" aria-label="Соседние произведения">' +
    navigationLink(prev, 'Предыдущее') + navigationLink(next, 'Следующее') + '</div></article>';
}

const essays = edition.essays.map(essay => ['essay/' + essay.id, essay.title, essay.author]);

function articles() {
  return heading(routes.about) + '<section class="shell reading-grid home-section"><h2>Вступительные статьи</h2>' +
    linkList(essays) + '</section>';
}

function illustration(item) {
  const label = item.caption ?? item.title ?? '';
  const sourceLink = item.imageSourcePage
    ? '<a class="text-link" href="' + e(item.imageSourcePage) + '">В Третьяковской галерее</a>' : '';
  const picture = item.image
    ? '<button type="button" class="art-zoom" data-view="' + e(item.zoom ?? item.image) +
    '" data-alt="' + e(label) + '" aria-label="' + e('Открыть изображение: ' + label) + '"><img src="' + e(item.image) +
    '" alt="' + e(label) + '" loading="lazy"></button>' : '';
  return '<figure class="illustration">' + picture + '<figcaption>' + e(label) + '</figcaption>' + sourceLink +
    (item.work && workById.has(item.work) ? '<a class="text-link" href="' + workUrl(workById.get(item.work)) +
      '">Открыть карточку</a>' : '') + '</figure>';
}

function illustrationGallery(figures) {
  return figures?.length ? '<div class="illustration-list">' + figures.map(illustration).join('') + '</div>' : '';
}

function essayParagraphs(text, notes) {
  if (!notes?.length) return paragraphs(text);
  return text.split('\n').filter(line => line.trim()).map(line => {
    const linked = e(line).replace(/\[(\d{1,2})\]/g, (match, number) => Number(number) <= notes.length
      ? '<a class="note-reference" data-note="' + number + '" href="#note-' + number +
        '" aria-label="Примечание ' + number + '">' + match + '</a>' : match);
    return '<p>' + linked + '</p>';
  }).join('');
}

function essayPage(essay) {
  if (!essay) return missing();
  const body = essay.pages.map(page => '<div class="essay-section"><div class="prose">' +
    essayParagraphs(page.text, essay.notes) + '</div>' + illustrationGallery(page.figures) + '</div>').join('');
  const back = '<a class="back" href="#/about">К статьям</a>';
  return heading(essay.title, essay.author, back) + '<article class="shell article">' + body +
    (essay.notes?.length ? '<details class="notes"><summary>Примечания</summary><ol>' +
      essay.notes.map((note, index) => '<li id="note-' + (index + 1) + '" tabindex="-1">' + e(note) + '</li>')
        .join('') + '</ol></details>' : '') +
    '</article>';
}

function chronicle(params) {
  const active = edition.chronicle.find(part => part.id === params.get('period'));
  const periods = active ? [active] : edition.chronicle;
  const links = edition.chronicle.map(part => '<a href="#/chronicle?period=' + part.id + '"' +
    (active === part ? ' aria-current="page"' : '') + '>' + e(part.title) + '</a>');
  const body = periods.map(part => '<section class="timeline-part"><h2>' + e(part.title) + '</h2>' +
    '<ol class="timeline">' + part.events.map(event => '<li><h3>' + e(event.year) + '</h3><div class="prose">' +
      paragraphs(event.text) + '</div></li>').join('') + '</ol>' +
    illustrationGallery(part.figures) + '</section>').join('');
  return heading(routes.chronicle, 'Владимир Круглов') + '<div class="shell article">' +
    '<div class="chapter-picker" aria-label="Периоды хроники"><a href="#/chronicle"' +
    (!active ? ' aria-current="page"' : '') + '>Все годы</a>' + links.join('') + '</div>' + body + '</div>';
}

function exhibition() {
  return heading(routes.exhibition, 'Валентин Серов. К 140-летию со дня рождения') +
    '<section class="shell film-page"><div class="film-content"><video controls controlslist="nodownload" playsinline preload="metadata" ' +
    'poster="assets/film-poster.jpg" aria-label="О выставке. Владимир Леняшин">' +
    '<source src="assets/serov-film.mp4" type="video/mp4">Ваш браузер не воспроизводит видео.</video></div>' +
    '<div class="film-copy"><p class="eyebrow">Государственный Русский музей · 2005</p>' +
    '<h2>Владимир Леняшин о выставке</h2><p>Доктор искусствоведения, заведующий отделом живописи второй половины XIX - начала XX века.</p>' +
    '<a class="text-link" href="#/essay/portrait">Читать статью Владимира Леняшина</a></div></section>';
}

function credits() {
  return heading(routes.credits, 'Мультимедийное издание «Валентин Александрович Серов»') +
    '<section class="shell article"><p>Государственный Русский музей. Серия «Русские художники».</p>' +
    '<dl class="credits">' + edition.credits.map(([label, name]) => '<div><dt>' + e(label) + '</dt><dd>' + e(name) +
      '</dd></div>').join('') + '</dl></section>';
}

function missing() {
  return heading('Страница не найдена') + '<div class="shell article"><a class="button" href="#/">На главную</a></div>';
}

function parseRoute() {
  const [path, query] = (location.hash.slice(1) || '/').split('?');
  return [path, new URLSearchParams(query)];
}

function route(focus = false) {
  if (location.hash === '#content') { root.focus(); return; }
  const [path, params] = parseRoute();
  const [, name, id] = path.split('/');
  let title = routes[name];
  let content;
  if (path === '/') content = home();
  else if (path === '/catalog') content = catalog();
  else if (path === '/about') content = articles();
  else if (path === '/exhibition' || path === '/film') { content = exhibition(); title = routes.exhibition; }
  else if (path === '/chronicle') content = chronicle(params);
  else if (path === '/credits') content = credits();
  else if (name === 'art') {
    let work;
    try { work = workById.get(decodeURIComponent(id)); } catch { /* malformed bookmark */ }
    title = work?.title;
    content = detail(work, params);
  } else if (name === 'essay') {
    const essay = edition.essays.find(item => item.id === id);
    title = essay?.title;
    content = essayPage(essay);
  } else content = missing();
  root.innerHTML = content;
  document.title = (title ? title + ' - ' : '') + 'Валентин Серов';
  const menuPath = { art: 'catalog', essay: 'about', film: 'exhibition' }[name] ?? name;
  navigation.querySelectorAll('a').forEach(link => {
    if (link.hash === '#/' + menuPath) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  navigation.classList.remove('open');
  menu.setAttribute('aria-expanded', 'false');
  if (path === '/catalog') setupCatalog(params);
  scrollTo({ top: 0, behavior: 'instant' });
  if (focus) root.focus({ preventScroll: true });
}

const viewer = document.createElement('dialog');
viewer.className = 'art-lightbox';
viewer.setAttribute('aria-label', 'Просмотр изображения');
viewer.innerHTML = '<div class="lightbox-tools"><button type="button" data-scale aria-pressed="false">В исходном размере</button>' +
  '<button type="button" data-close aria-label="Закрыть" autofocus>×</button></div><img alt="">';
document.body.append(viewer);

function openImage(button) {
  const image = viewer.querySelector('img');
  image.alt = button.dataset.alt;
  image.src = button.dataset.view;
  viewer.classList.remove('actual-size');
  const scale = viewer.querySelector('[data-scale]');
  scale.setAttribute('aria-pressed', 'false');
  scale.textContent = 'В исходном размере';
  viewer.showModal();
}

viewer.addEventListener('click', event => {
  if (event.target === viewer || event.target.closest('[data-close]')) viewer.close();
  if (event.target.closest('[data-scale]')) {
    const actual = viewer.classList.toggle('actual-size');
    const button = viewer.querySelector('[data-scale]');
    button.textContent = actual ? 'Уместить в окне' : 'В исходном размере';
    button.setAttribute('aria-pressed', String(actual));
  }
});

root.addEventListener('click', event => {
  const open = event.target.closest('[data-view]');
  if (open) openImage(open);
  const variant = event.target.closest('[data-variant]');
  if (variant) {
    const button = root.querySelector('.detail-art [data-view]');
    const img = button.querySelector('img');
    const caption = root.querySelector('h1').textContent + ' - ' + variant.dataset.label;
    img.removeAttribute('width');
    img.removeAttribute('height');
    img.src = variant.dataset.image;
    img.alt = caption;
    button.dataset.view = variant.dataset.zoom;
    button.dataset.alt = caption;
    root.querySelectorAll('[data-variant]').forEach(item => item.setAttribute('aria-pressed', String(item === variant)));
  }
  const reference = event.target.closest('[data-note]');
  if (reference) {
    event.preventDefault();
    root.querySelector('.notes').open = true;
    root.querySelector('#note-' + reference.dataset.note)?.focus();
  }
});
document.querySelector('.skip').addEventListener('click', event => { event.preventDefault(); root.focus(); });
menu.addEventListener('click', () => menu.setAttribute('aria-expanded', String(navigation.classList.toggle('open'))));
addEventListener('hashchange', () => route(true));
route();

/* M+ · MoMA · Centre Pompidou hub — renders the comparison tables from the
   shipped data files. All numbers on the page come from these three files:
   data/alliance.json, data/comparison-3way.json, data/shared-artists.json. */
const fmt = n => n.toLocaleString('en-US');
const pct = (n, d) => d ? (100 * n / d).toFixed(1) + '%' : '—';
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ORDER = ['mplus', 'moma', 'pompidou'];
const LABEL = { mplus: 'M+', moma: 'MoMA', pompidou: 'Centre Pompidou' };

async function load(p) {
  const r = await fetch(p);
  if (!r.ok) throw new Error('failed to load ' + p + ' (' + r.status + ')');
  return r.json();
}

function table(headers, rows, firstColLeft) {
  return '<table class="data"><thead><tr>' + headers.map(h => '<th>' + esc(h) + '</th>').join('') +
    '</tr></thead><tbody>' + rows.map(r =>
    '<tr>' + r.map((c, i) => '<td' + (i === 0 && firstColLeft !== false ? '' : ' class="num"') + '>' + c + '</td>').join('') + '</tr>'
  ).join('') + '</tbody></table>';
}

function linkCell(e) {
  const out = [];
  if (e.links && e.links.mplus) out.push('<a href="' + esc(e.links.mplus.url) + '">M+</a>');
  if (e.links && e.links.moma) out.push('<a href="' + esc(e.links.moma.url) + '">MoMA</a>');
  if (e.links && e.links.pompidou) out.push('<a href="' + esc(e.links.pompidou.url) + '">Pompidou</a>');
  return out.join(' · ') || '—';
}

function artistRow(e) {
  const mark = e.match === 'reversed' ? ' ‡' : '';
  const name = esc(e.name) + (e.nameTC ? ' ' + esc(e.nameTC) : '') + mark;
  return [name, esc(e.nationality || '—'),
    e.counts.mplus != null ? fmt(e.counts.mplus) : '—',
    e.counts.moma != null ? fmt(e.counts.moma) : '—',
    e.counts.pompidou != null ? fmt(e.counts.pompidou) : '—',
    linkCell(e)];
}

Promise.all([
  load('data/alliance.json?v=1'),
  load('data/comparison-3way.json?v=1'),
  load('data/shared-artists.json?v=2'),
]).then(([al, comp, shared]) => {
  /* --- timeline --- */
  document.getElementById('timeline-list').innerHTML = al.timeline.map(t =>
    '<li><span class="d">' + esc(t.date) + '</span>' + esc(t.event) + '</li>').join('');

  /* --- explorer cards --- */
  document.getElementById('explorer-cards').innerHTML = al.museums.map(m => {
    const c = comp.museums[m.id];
    return '<div class="card"><h3>' + esc(m.name) + ' <span class="founded">· ' + esc(m.city) + ', founded ' + m.founded + '</span></h3>' +
      '<p>' + esc(m.identity) + '</p>' +
      '<p class="counts"><b>' + fmt(c.total_records) + '</b> records · <b>' + fmt(c.total_artists) + '</b> artists</p>' +
      '<p class="links"><a href="' + esc(m.explorer) + '">Open the ' + esc(m.name) + ' Collection Explorer</a>' +
      '<a href="' + esc(m.collection_url) + '">Official collection</a></p></div>';
  }).join('');

  /* --- scale --- */
  const maxRec = Math.max(...ORDER.map(id => comp.museums[id].total_records));
  const barCls = { mplus: '', moma: 'moma', pompidou: 'pomp' };
  document.getElementById('scale-bars').innerHTML = ORDER.map(id => {
    const c = comp.museums[id];
    return '<div class="bar-row"><span class="lbl">' + esc(LABEL[id]) + '</span>' +
      '<span class="bar-track"><span class="bar-fill ' + barCls[id] + '" style="display:block;width:' +
      (100 * c.total_records / maxRec).toFixed(1) + '%"></span></span>' +
      '<span class="num">' + fmt(c.total_records) + '</span></div>';
  }).join('');
  document.getElementById('scale-table').innerHTML = table(
    ['Museum', 'Records', 'Artists', 'Share of all records'],
    ORDER.map(id => {
      const c = comp.museums[id];
      const total = ORDER.reduce((s, k) => s + comp.museums[k].total_records, 0);
      return [esc(LABEL[id]), fmt(c.total_records), fmt(c.total_artists), pct(c.total_records, total)];
    }));

  /* --- region --- */
  const regions = ['East Asia', 'South & SE Asia', 'Europe', 'Americas', 'Middle East & Africa', 'Oceania', 'Other'];
  document.getElementById('region-table').innerHTML = table(
    ['Region', 'M+', 'MoMA', 'Centre Pompidou'],
    regions.map(r => [
      esc(r),
      comp.region.mplus[r] != null ? fmt(comp.region.mplus[r]) + ' <span class="muted">(' + pct(comp.region.mplus[r], comp.museums.mplus.total_records) + ')</span>' : '—',
      comp.region.moma[r] != null ? fmt(comp.region.moma[r]) + ' <span class="muted">(' + pct(comp.region.moma[r], comp.museums.moma.total_records) + ')</span>' : '—',
      comp.region.pompidou[r] != null ? fmt(comp.region.pompidou[r]) + ' <span class="muted">(' + pct(comp.region.pompidou[r], comp.museums.pompidou.total_records) + ')</span>' : '—',
    ]));

  /* --- country top 10s --- */
  document.getElementById('country-tables').innerHTML = ORDER.map(id => {
    const rows = Object.entries(comp.country[id])
      .filter(([k]) => k !== 'Not stated')
      .sort((a, b) => b[1] - a[1]).slice(0, 10);
    const ns = comp.country[id]['Not stated'] || 0;
    return '<div><h3>' + esc(LABEL[id]) + '</h3>' + table(
      ['Country', 'Records'],
      rows.map(([k, v]) => [esc(k), fmt(v)])) +
      '<p class="small muted">Not stated: ' + fmt(ns) + ' (' + pct(ns, comp.museums[id].total_records) + ').</p></div>';
  }).join('');

  /* --- decade (pre-1900 aggregated; rows must sum to each museum's total) --- */
  const decKeys = ['1900s', '1910s', '1920s', '1930s', '1940s', '1950s', '1960s', '1970s', '1980s', '1990s', '2000s', '2010s', '2020s'];
  const pre1900 = id => Object.entries(comp.decade[id])
    .filter(([k]) => k !== 'Not dated' && k < '1900s')
    .reduce((s, [, v]) => s + v, 0);
  const decRows = [['<b>Before 1900</b>', '<b>' + fmt(pre1900('mplus')) + '</b>',
    '<b>' + fmt(pre1900('moma')) + '</b>', '<b>' + fmt(pre1900('pompidou')) + '</b>']]
    .concat(decKeys.map(d => [
      esc(d),
      fmt(comp.decade.mplus[d] || 0),
      fmt(comp.decade.moma[d] || 0),
      fmt(comp.decade.pompidou[d] || 0),
    ]));
  decRows.push(['<b>Not dated</b>', '<b>' + fmt(comp.decade.mplus['Not dated'] || 0) + '</b>',
    '<b>' + fmt(comp.decade.moma['Not dated'] || 0) + '</b>',
    '<b>' + fmt(comp.decade.pompidou['Not dated'] || 0) + '</b>']);
  document.getElementById('decade-table').innerHTML = table(
    ['Decade', 'M+', 'MoMA', 'Centre Pompidou'], decRows);

  /* --- departments + categories --- */
  document.getElementById('department-tables').innerHTML = ORDER.map(id => {
    const rows = Object.entries(comp.department[id]).sort((a, b) => b[1] - a[1]);
    return '<div><h3>' + esc(LABEL[id]) + '</h3>' + table(
      ['Area / department', 'Records'],
      rows.map(([k, v]) => [esc(k), fmt(v)])) + '</div>';
  }).join('');
  document.getElementById('category-tables').innerHTML = ORDER.map(id => {
    const rows = Object.entries(comp.category[id]).sort((a, b) => b[1] - a[1]).slice(0, 8);
    return '<div><h3>' + esc(LABEL[id]) + '</h3>' + table(
      ['Category', 'Records'],
      rows.map(([k, v]) => [esc(k), fmt(v)])) + '</div>';
  }).join('');

  /* --- shared artists: three-way full table --- */
  document.getElementById('three-way-table').innerHTML = table(
    ['Artist', 'Nationality', 'M+', 'MoMA', 'Pompidou', 'Links'],
    shared.three_way.map(artistRow));

  /* --- shared artists: pairwise top 50 each --- */
  const pairs = [
    ['mplus_moma', 'M+ and MoMA only (' + shared.summary.mplus_moma_only + ' artists)'],
    ['mplus_pompidou', 'M+ and Centre Pompidou only (' + shared.summary.mplus_pompidou_only + ' artists)'],
    ['moma_pompidou', 'MoMA and Centre Pompidou only (' + shared.summary.moma_pompidou_only + ' artists)'],
  ];
  document.getElementById('pairwise-lists').innerHTML = pairs.map(([key, label]) => {
    const list = shared[key];
    const top = list.slice(0, 50);
    return '<details><summary>' + esc(label) + ' — top 50 by combined records (full list in data/shared-artists.json)</summary>' +
      table(['Artist', 'Nationality', 'M+', 'MoMA', 'Pompidou', 'Links'], top.map(artistRow)) +
      '</details>';
  }).join('');

  /* --- data as of --- */
  const src = comp.meta.sources;
  document.getElementById('data-as-of').innerHTML =
    '<li><strong>M+</strong> — ' + esc(src.mplus.dataset) + ' — data as of ' + esc(src.mplus.data_as_of) + '</li>' +
    '<li><strong>MoMA</strong> — ' + esc(src.moma.dataset) + ' — data as of ' + esc(src.moma.data_as_of) + '</li>' +
    '<li><strong>Centre Pompidou</strong> — ' + esc(src.pompidou.dataset) + ' — data as of ' + esc(src.pompidou.data_as_of) + '</li>';
}).catch(err => {
  document.querySelector('main').insertAdjacentHTML('afterbegin',
    '<div class="callout warn"><strong>Data failed to load:</strong> ' + esc(err.message) +
    '. The static text on this page is intact, but the tables need the data files.</div>');
});

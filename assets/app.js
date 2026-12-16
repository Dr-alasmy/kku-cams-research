{
const D = window.CAMS_DATA;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = n => new Intl.NumberFormat('en-US').format(n);

const T = {
  en: {uni:'King Khalid University', college:'College of Applied Medical Sciences', sub:'Research publications dashboard · Main campus, Abha',
    logoKku:'KKU logo', logoCams:'CAMS logo', tOverview:'Overview', tDepts:'Departments', tFaculty:'Researchers', tPubs:'Publications', tAbout:'Data and method',
    years:'Years', foot:'College of Applied Medical Sciences, King Khalid University, Abha', updated:'Data updated',
    loading:'Loading publications…',
    ovTitle:(n,a,b)=>`${fmt(n)} publications by the college, ${a}–${b}`,
    ovLead:'Publications where at least one author is affiliated with the College of Applied Medical Sciences, King Khalid University (main campus, Abha). Each paper is counted once for the college, and once for every department that took part.',
    kPubs:'Publications', kCites:'Citations', kAuthors:'Researchers', kOA:'Open access', kYear:y=>`Published in ${y}`, kAvg:'Citations per paper',
    vsPrev:(p)=>`${p>=0?'+':''}${p}% on the previous year`,
    hTopDept:'Top publishing department', hTopFac:'Top publishing researcher', hTopCited:'Most cited publication', hTopYear:'Most productive year',
    pubsN:n=>`${fmt(n)} publications`, citesN:n=>`${fmt(n)} citations`,
    trend:'Publications per year by department', byDept:'Publications by department', topFac:'Top 10 researchers by publications',
    topCited:'Top 10 researchers by citations', journals:'Leading journals', multi:'A paper written by several departments appears in each of them.',
    deptsTitle:'Academic departments', deptsLead:'Select a department to see its trend, its faculty members and its publications.',
    faculty:'Researchers', facN:n=>`${fmt(n)} researchers`, listedN:n=>`${fmt(n)} listed on the college website`, cites:'Citations', pubs:'Publications', hidx:'h-index', active:'Active years', rank:'Rank', dept:'Department', name:'Name',
    facTitle:'Researchers', facLead:'Everyone whose affiliation in a published paper is the College of Applied Medical Sciences, main campus, Abha. The department comes from the affiliation in the papers. Names, ranks and Arabic names are completed from the college website where the person is listed there.',
    curOnly:'Listed on the college website', allAff:'All researchers', search:'Search', allDepts:'All departments', allSources:'All sources', unassigned:'Department not identified',
    pubTitle:'All publications', sortYear:'Newest first', sortCites:'Most cited first', sortTitle:'Title A–Z', shown:(a,b)=>`Showing ${fmt(a)} of ${fmt(b)}`,
    prev:'Previous', next:'Next', page:(a,b)=>`Page ${a} of ${b}`, csv:'Download CSV', back:'← Back', current:'Listed on the college website', former:'Identified from publications',
    coauth:'Frequent co-authors in the college', profile:'Profiles', noPubs:'No publications found in the open sources for this period.',
    journal:'Journal', type:'Type', sources:'Found in',
    aboutTitle:'Data sources and method',
    lang:'العربية',
    ranks:{}
  },
  ar: {uni:'جامعة الملك خالد', college:'كلية العلوم الطبية التطبيقية', sub:'منصة النشر العلمي · المقر الرئيسي، أبها',
    logoKku:'شعار الجامعة', logoCams:'شعار الكلية', tOverview:'نظرة عامة', tDepts:'الأقسام العلمية', tFaculty:'الباحثون', tPubs:'الأبحاث المنشورة', tAbout:'البيانات والمنهجية',
    years:'السنوات', foot:'كلية العلوم الطبية التطبيقية، جامعة الملك خالد، أبها', updated:'آخر تحديث للبيانات',
    loading:'جارٍ تحميل الأبحاث…',
    ovTitle:(n,a,b)=>`${fmt(n)} بحثاً منشوراً للكلية بين ${a} و${b}`,
    ovLead:'الأبحاث التي يكون أحد مؤلفيها على الأقل منتسباً إلى كلية العلوم الطبية التطبيقية بجامعة الملك خالد (المقر الرئيسي، أبها). يُحتسب البحث مرة واحدة للكلية، ومرة لكل قسم شارك فيه.',
    kPubs:'الأبحاث المنشورة', kCites:'الاستشهادات', kAuthors:'الباحثون', kOA:'الوصول المفتوح', kYear:y=>`منشورة في ${y}`, kAvg:'متوسط الاستشهادات للبحث',
    vsPrev:(p)=>`${p>=0?'+':''}${p}% مقارنة بالعام السابق`,
    hTopDept:'القسم الأعلى نشراً', hTopFac:'الباحث الأعلى نشراً', hTopCited:'البحث الأكثر استشهاداً', hTopYear:'العام الأعلى إنتاجاً',
    pubsN:n=>`${fmt(n)} بحثاً`, citesN:n=>`${fmt(n)} استشهاداً`,
    trend:'الأبحاث المنشورة سنوياً حسب القسم', byDept:'الأبحاث حسب القسم', topFac:'أعلى ١٠ باحثين نشراً',
    topCited:'أعلى ١٠ باحثين استشهاداً', journals:'أبرز المجلات', multi:'البحث المشترك بين أكثر من قسم يُحتسب لكل قسم منها.',
    deptsTitle:'الأقسام العلمية', deptsLead:'اختر قسماً لعرض تطوّر نشره وأعضائه وأبحاثه.',
    faculty:'الباحثون', facN:n=>`${fmt(n)} باحثاً`, listedN:n=>`منهم ${fmt(n)} مدرجون في موقع الكلية`, cites:'الاستشهادات', pubs:'الأبحاث', hidx:'مؤشر h', active:'سنوات النشر', rank:'الرتبة', dept:'القسم', name:'الاسم',
    facTitle:'الباحثون', facLead:'كل من ذُكر في بحث منشور انتسابه إلى كلية العلوم الطبية التطبيقية بالمقر الرئيسي في أبها. يُحدد القسم من الانتساب المذكور في الأبحاث، وتُستكمل الأسماء العربية والرتب من موقع الكلية لمن هو مدرج فيه.',
    curOnly:'المدرجون في موقع الكلية', allAff:'جميع الباحثين', search:'بحث', allDepts:'جميع الأقسام', allSources:'جميع المصادر', unassigned:'قسم غير محدد',
    pubTitle:'جميع الأبحاث', sortYear:'الأحدث أولاً', sortCites:'الأكثر استشهاداً', sortTitle:'العنوان أبجدياً', shown:(a,b)=>`عرض ${fmt(a)} من ${fmt(b)}`,
    prev:'السابق', next:'التالي', page:(a,b)=>`صفحة ${a} من ${b}`, csv:'تنزيل CSV', back:'→ رجوع', current:'مدرج في موقع الكلية', former:'حُدد من الأبحاث المنشورة',
    coauth:'أبرز المؤلفين المشاركين من الكلية', profile:'الملفات التعريفية', noPubs:'لم يُعثر على أبحاث في المصادر المفتوحة لهذه الفترة.',
    journal:'المجلة', type:'النوع', sources:'المصادر',
    aboutTitle:'مصادر البيانات والمنهجية',
    lang:'English',
    ranks:{'Professor':'أستاذ','Associate Professor':'أستاذ مشارك','Assistant Professor':'أستاذ مساعد','Lecturer':'محاضر','Teaching Assistant':'معيد'}
  }
};
let L = 'en';
try { L = localStorage.getItem('cams-lang') || 'en'; } catch (e) {}
const t = (k, ...a) => { const v = T[L][k] ?? T.en[k]; return typeof v === 'function' ? v(...a) : v; };
const deptName = id => { const d = D.departments.find(x => x.id === id); return d ? d[L] : t('unassigned'); };
const aName = a => (L === 'ar' && a.ar) ? a.ar : a.name;
const rankName = r => r ? (T[L].ranks[r] || r) : '';
const DEPTS = D.departments.map(d => d.id);
const COLORS = ['var(--c1)','var(--c2)','var(--c3)','var(--c4)','var(--c5)','var(--c6)'];
const dColor = id => COLORS[Math.max(0, DEPTS.indexOf(id))];

/* ---------- years ---------- */
const years = D.works.map(w => w.y).filter(Boolean);
const thisYear = new Date().getFullYear();
const minY = Math.max(Math.min(...years), 1990), maxY = Math.min(Math.max(...years), thisYear + 1);
let y1 = minY, y2 = maxY;
const ySel = () => {
  const opts = []; for (let y = maxY; y >= minY; y--) opts.push(y);
  $('#y1').innerHTML = opts.slice().reverse().map(y => `<option${y===y1?' selected':''}>${y}</option>`).join('');
  $('#y2').innerHTML = opts.map(y => `<option${y===y2?' selected':''}>${y}</option>`).join('');
};
const inRange = w => w.y && w.y >= y1 && w.y <= y2;

/* ---------- metrics ---------- */
let W = [], AM = [];
function compute() {
  W = D.works.filter(inRange);
  AM = D.authors.map(() => ({p: 0, c: 0, cs: [], f: 9999, l: 0}));
  for (const w of W) for (const i of w.a) {
    const m = AM[i]; m.p++; m.c += w.c; m.cs.push(w.c); m.f = Math.min(m.f, w.y); m.l = Math.max(m.l, w.y);
  }
  for (const m of AM) { m.cs.sort((a, b) => b - a); let h = 0; while (h < m.cs.length && m.cs[h] >= h + 1) h++; m.h = h; }
}
const hIndex = ws => { const c = ws.map(w => w.c).sort((a, b) => b - a); let h = 0; while (h < c.length && c[h] >= h + 1) h++; return h; };
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
const countBy = (arr, f) => { const m = new Map(); for (const x of arr) for (const k of [].concat(f(x))) if (k != null) m.set(k, (m.get(k) || 0) + 1); return m; };

/* ---------- small renderers ---------- */
const bars = (rows, cls = '') => {
  const max = Math.max(1, ...rows.map(r => r.v));
  return `<div class="bars">${rows.map(r => `<div class="bar ${cls}"><span class="lbl" dir="auto" title="${esc(r.l)}">${r.href ? `<a href="${r.href}">${esc(r.l)}</a>` : esc(r.l)}</span><span class="track"><span class="fill" style="width:${(r.v / max * 100).toFixed(1)}%${r.col ? ';background:' + r.col : ''}"></span></span><span class="num">${fmt(r.v)}</span></div>`).join('')}</div>`;
};
const kpis = items => `<div class="kpis">${items.map(k => `<div class="kpi"><div class="v">${k.v}</div><div class="l">${esc(k.l)}</div>${k.d ? `<div class="d">${esc(k.d)}</div>` : ''}</div>`).join('')}</div>`;
const authorLink = i => { const a = D.authors[i]; return `<a href="#person-${i}">${esc(aName(a))}</a>`; };

/* year chart: stacked by department when stack=true */
const charts = [];
function yearChart(id, ws, stack) {
  charts.push({id, ws, stack});
  return `<svg class="chart" id="${id}" role="img" aria-label="${esc(t('trend'))}"></svg>` +
    (stack ? `<div class="legend">${DEPTS.map(d => `<span><i style="background:${dColor(d)}"></i>${esc(deptName(d))}</span>`).join('')}</div>` : '');
}
function drawCharts() {
  for (const c of charts) {
    const svg = document.getElementById(c.id); if (!svg) continue;
    const w = svg.clientWidth || 600, h = svg.clientHeight || 260, pl = 40, pb = 24, pt = 10, rtl = L === 'ar';
    let s0 = y1; { const cnt = countBy(c.ws, w => w.y); while (s0 < y2 - 9 && (cnt.get(s0) || 0) < 3) s0++; }
    const ys = []; for (let y = s0; y <= y2; y++) ys.push(y);
    const data = ys.map(y => { const r = {y, tot: 0}; for (const d of DEPTS) r[d] = 0; return r; });
    for (const wk of c.ws) { const r = data[wk.y - s0]; if (!r) continue; r.tot++; if (c.stack) for (const d of wk.d) r[d]++; }
    const max = Math.max(1, ...data.map(r => c.stack ? Math.max(r.tot, sum(DEPTS, d => r[d])) : r.tot));
    const step = (w - pl - 8) / ys.length, bw = Math.max(2, step * .72);
    const Y = v => h - pb - (v / max) * (h - pb - pt);
    const X = i => rtl ? (w - pl) - (i + 1) * step + (step - bw) / 2 : pl + i * step + (step - bw) / 2;
    let s = '';
    const ticks = 4; for (let k = 0; k <= ticks; k++) { const v = Math.round(max * k / ticks); const yy = Y(v);
      s += `<line class="ax" x1="${rtl ? 0 : pl}" x2="${rtl ? w - pl : w}" y1="${yy}" y2="${yy}"/><text x="${rtl ? w - pl + 6 : pl - 6}" y="${yy + 4}" text-anchor="${rtl ? 'start' : 'end'}">${fmt(v)}</text>`; }
    const every = Math.ceil(ys.length / Math.max(1, Math.floor((w - pl) / 46)));
    data.forEach((r, i) => {
      if (c.stack) { let acc = 0; for (const d of DEPTS) { if (!r[d]) continue; s += `<rect x="${X(i)}" y="${Y(acc + r[d])}" width="${bw}" height="${Y(acc) - Y(acc + r[d])}" fill="${dColor(d)}"><title>${r.y} · ${esc(deptName(d))}: ${r[d]}</title></rect>`; acc += r[d]; } }
      else s += `<rect x="${X(i)}" y="${Y(r.tot)}" width="${bw}" height="${h - pb - Y(r.tot)}" fill="var(--brand)"><title>${r.y}: ${r.tot}</title></rect>`;
      if (i % every === 0 || i === ys.length - 1) s += `<text x="${X(i) + bw / 2}" y="${h - 6}" text-anchor="middle">${r.y}</text>`;
    });
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.innerHTML = s;
  }
}
const ro = new ResizeObserver(() => drawCharts());
ro.observe(document.body);

const spark = (ws) => {
  const ys = []; for (let y = y1; y <= y2; y++) ys.push(0);
  for (const w of ws) if (w.y >= y1 && w.y <= y2) ys[w.y - y1]++;
  const max = Math.max(1, ...ys), n = ys.length;
  const pts = ys.map((v, i) => `${(L === 'ar' ? n - 1 - i : i) / Math.max(1, n - 1) * 100},${40 - v / max * 36}`).join(' ');
  return `<svg class="spark" viewBox="0 0 100 42" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="var(--gold)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
};

/* ---------- publication list (shared) ---------- */
const PL = {};
function pubList(key, ws, opts = {}) {
  const st = PL[key] = Object.assign({q: '', dept: '', src: '', sort: 'y', page: 1}, PL[key] || {}, {ws, opts});
  const srcs = [...new Set(D.works.flatMap(w => w.s))];
  return `<div class="tools">
    <input type="search" id="${key}-q" placeholder="${esc(t('search'))}" value="${esc(st.q)}" aria-label="${esc(t('search'))}">
    ${opts.noDept ? '' : `<select id="${key}-d" aria-label="${esc(t('dept'))}"><option value="">${esc(t('allDepts'))}</option>${DEPTS.map(d => `<option value="${d}"${st.dept === d ? ' selected' : ''}>${esc(deptName(d))}</option>`).join('')}</select>`}
    <select id="${key}-s" aria-label="${esc(t('sources'))}"><option value="">${esc(t('allSources'))}</option>${srcs.map(s => `<option${st.src === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>
    <select id="${key}-o" aria-label="sort"><option value="y"${st.sort === 'y' ? ' selected' : ''}>${esc(t('sortYear'))}</option><option value="c"${st.sort === 'c' ? ' selected' : ''}>${esc(t('sortCites'))}</option><option value="t"${st.sort === 't' ? ' selected' : ''}>${esc(t('sortTitle'))}</option></select>
    <button class="btn ghost" type="button" id="${key}-csv">${esc(t('csv'))}</button>
  </div><div id="${key}-out"></div>`;
}
function filtered(st) {
  const q = st.q.trim().toLowerCase();
  let r = st.ws.filter(w => (!st.dept || w.d.includes(st.dept)) && (!st.src || w.s.includes(st.src)) &&
    (!q || (w.t + ' ' + (w.v || '') + ' ' + (w.doi || '') + ' ' + w.a.map(i => D.authors[i].name + ' ' + D.authors[i].ar).join(' ')).toLowerCase().includes(q)));
  r = r.slice().sort(st.sort === 'c' ? (a, b) => b.c - a.c : st.sort === 't' ? (a, b) => a.t.localeCompare(b.t) : (a, b) => (b.y - a.y) || (b.c - a.c));
  return r;
}
function renderList(key) {
  const st = PL[key], out = document.getElementById(key + '-out'); if (!out) return;
  const r = filtered(st), per = 25, pages = Math.max(1, Math.ceil(r.length / per));
  st.page = Math.min(st.page, pages);
  const slice = r.slice((st.page - 1) * per, st.page * per);
  out.innerHTML = `<div class="count">${esc(t('shown', slice.length, r.length))}</div>` +
    (r.length ? `<ul class="pubs">${slice.map(w => `<li><div class="t">${w.doi ? `<a href="https://doi.org/${esc(w.doi)}" target="_blank" rel="noopener">${esc(w.t)}</a>` : esc(w.t)}</div>
      <div class="meta">${esc(w.y || '')}${w.v ? ' · ' + esc(w.v) : ''} · ${esc(t('citesN', w.c))}${w.oa ? ' · OA' : ''}${w.pmid ? ` · <a href="https://pubmed.ncbi.nlm.nih.gov/${esc(w.pmid)}/" target="_blank" rel="noopener">PMID ${esc(w.pmid)}</a>` : ''}</div>
      <div class="au">${w.a.map(authorLink).join(', ')}${w.n && w.n > w.a.length ? ` <span class="count">(+${w.n - w.a.length})</span>` : ''}</div>
      <div>${w.d.map(d => `<span class="tag">${esc(deptName(d))}</span>`).join('')}${w.s.map(s => `<span class="tag">${esc(s)}</span>`).join('')}</div></li>`).join('')}</ul>` : `<p>${esc(t('noPubs'))}</p>`) +
    (pages > 1 ? `<div class="pager"><button class="btn ghost" type="button" data-pg="-1"${st.page === 1 ? ' disabled' : ''}>${esc(t('prev'))}</button><span class="count">${esc(t('page', st.page, pages))}</span><button class="btn ghost" type="button" data-pg="1"${st.page === pages ? ' disabled' : ''}>${esc(t('next'))}</button></div>` : '');
  out.querySelectorAll('[data-pg]').forEach(b => b.onclick = () => { st.page += +b.dataset.pg; renderList(key); out.scrollIntoView({block: 'start'}); });
}
function bindList(key) {
  const st = PL[key]; if (!st) return;
  const on = (sfx, ev, f) => { const el = document.getElementById(key + sfx); if (el) el.addEventListener(ev, f); };
  on('-q', 'input', e => { st.q = e.target.value; st.page = 1; renderList(key); });
  on('-d', 'change', e => { st.dept = e.target.value; st.page = 1; renderList(key); });
  on('-s', 'change', e => { st.src = e.target.value; st.page = 1; renderList(key); });
  on('-o', 'change', e => { st.sort = e.target.value; renderList(key); });
  on('-csv', 'click', () => {
    const r = filtered(st), q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [['Title','Year','Journal','DOI','PMID','Citations','Open access','Departments','College authors','Sources']]
      .concat(r.map(w => [w.t, w.y, w.v, w.doi, w.pmid, w.c, w.oa ? 'yes' : 'no', w.d.map(d => deptName(d)).join('; '), w.a.map(i => D.authors[i].name).join('; '), w.s.join('; ')]));
    const blob = new Blob(['﻿' + rows.map(x => x.map(q).join(',')).join('\n')], {type: 'text/csv'});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'cams-publications.csv'; a.click();
  });
  renderList(key);
}

/* ---------- views ---------- */
function vOverview() {
  const cur = D.authors.map((a, i) => i).filter(i => AM[i].p);
  const last = y2 >= thisYear && y1 < thisYear ? thisYear - 1 : y2, lastN = W.filter(w => w.y === last).length, prevN = W.filter(w => w.y === last - 1).length;
  const delta = prevN ? Math.round((lastN - prevN) / prevN * 100) : null;
  const cites = sum(W, w => w.c);
  const dc = countBy(W, w => w.d);
  const deptRows = DEPTS.map(d => ({l: deptName(d), v: dc.get(d) || 0, href: '#dept-' + d, col: dColor(d)})).sort((a, b) => b.v - a.v);
  const topF = cur.filter(i => AM[i].p).sort((a, b) => AM[b].p - AM[a].p || AM[b].c - AM[a].c);
  const topC = cur.filter(i => AM[i].c).sort((a, b) => AM[b].c - AM[a].c);
  const topW = W.slice().sort((a, b) => b.c - a.c)[0];
  const yc = countBy(W, w => w.y); const bestY = [...yc.entries()].sort((a, b) => b[1] - a[1])[0];
  const jr = [...countBy(W, w => w.v).entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  return `<h2>${esc(t('ovTitle', W.length, y1, y2))}</h2><p class="lead">${esc(t('ovLead'))}</p>` +
    kpis([{v: fmt(W.length), l: t('kPubs')}, {v: fmt(cites), l: t('kCites'), d: t('kAvg') + ': ' + (W.length ? (cites / W.length).toFixed(1) : 0)},
      {v: fmt(lastN), l: t('kYear', last), d: delta == null ? '' : t('vsPrev', delta)},
      {v: fmt(cur.length), l: t('kAuthors'), d: t('listedN', cur.filter(i => D.authors[i].current).length)},
      {v: W.length ? Math.round(W.filter(w => w.oa).length / W.length * 100) + '%' : '–', l: t('kOA')}]) +
    `<div class="hl">
      ${deptRows[0] ? `<div class="card"><div class="k">${esc(t('hTopDept'))}</div><div class="n"><a href="#dept-${DEPTS.find(d => deptName(d) === deptRows[0].l)}">${esc(deptRows[0].l)}</a></div><div class="m">${esc(t('pubsN', deptRows[0].v))}</div></div>` : ''}
      ${topF[0] != null ? `<div class="card"><div class="k">${esc(t('hTopFac'))}</div><div class="n">${authorLink(topF[0])}</div><div class="m">${esc(deptName(D.authors[topF[0]].dept))} · ${esc(t('pubsN', AM[topF[0]].p))} · ${esc(t('citesN', AM[topF[0]].c))}</div></div>` : ''}
      ${topW ? `<div class="card"><div class="k">${esc(t('hTopCited'))}</div><div class="n" style="font-size:16px">${topW.doi ? `<a href="https://doi.org/${esc(topW.doi)}" target="_blank" rel="noopener">${esc(topW.t)}</a>` : esc(topW.t)}</div><div class="m">${esc(topW.y)} · ${esc(t('citesN', topW.c))}</div></div>` : ''}
      ${bestY ? `<div class="card"><div class="k">${esc(t('hTopYear'))}</div><div class="n">${bestY[0]}</div><div class="m">${esc(t('pubsN', bestY[1]))}</div></div>` : ''}
    </div>
    <div class="box" style="margin-bottom:22px"><h3>${esc(t('trend'))}</h3>${yearChart('ch-ov', W, true)}<div class="note">${esc(t('multi'))}</div></div>
    <div class="grid2">
      <div class="box"><h3>${esc(t('byDept'))}</h3>${bars(deptRows)}</div>
      <div class="box"><h3>${esc(t('journals'))}</h3>${bars(jr.map(([l, v]) => ({l, v})), 'gold')}</div>
      <div class="box"><h3>${esc(t('topFac'))}</h3>${bars(topF.slice(0, 10).map(i => ({l: aName(D.authors[i]), v: AM[i].p, href: '#person-' + i, col: dColor(D.authors[i].dept)})))}</div>
      <div class="box"><h3>${esc(t('topCited'))}</h3>${bars(topC.slice(0, 10).map(i => ({l: aName(D.authors[i]), v: AM[i].c, href: '#person-' + i})), 'gold')}</div>
    </div>`;
}
function vDepartments() {
  return `<h2>${esc(t('deptsTitle'))}</h2><p class="lead">${esc(t('deptsLead'))}</p><div class="depts">${DEPTS.map(d => {
    const ws = W.filter(w => w.d.includes(d)), fac = D.authors.filter((a, i) => a.dept === d && AM[i].p).length;
    return `<a class="dept" href="#dept-${d}"><div class="nm">${esc(deptName(d))}</div><div class="row"><div><b>${fmt(ws.length)}</b><span>${esc(t('pubs'))}</span></div><div><b>${fmt(sum(ws, w => w.c))}</b><span>${esc(t('cites'))}</span></div><div><b>${fac}</b><span>${esc(t('faculty'))}</span></div></div>${spark(ws)}</a>`;
  }).join('')}</div>`;
}
function vDept(d) {
  const ws = W.filter(w => w.d.includes(d));
  const mem = D.authors.map((a, i) => i).filter(i => D.authors[i].dept === d && AM[i].p).sort((a, b) => AM[b].p - AM[a].p || AM[b].c - AM[a].c);
  const jr = [...countBy(ws, w => w.v).entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  return `<a class="back" href="#departments">${esc(t('back'))}</a><h2>${esc(deptName(d))}</h2>` +
    kpis([{v: fmt(ws.length), l: t('kPubs')}, {v: fmt(sum(ws, w => w.c)), l: t('kCites')}, {v: hIndex(ws), l: t('hidx')}, {v: fmt(mem.length), l: t('faculty')}]) +
    `<div class="box" style="margin-bottom:22px"><h3>${esc(t('trend').replace(/ by department| حسب القسم/, ''))}</h3>${yearChart('ch-d', ws, false)}</div>
    <div class="grid2"><div class="box"><h3>${esc(t('faculty'))} (${fmt(mem.length)})</h3>${bars(mem.slice(0, 25).map(i => ({l: aName(D.authors[i]), v: AM[i].p, href: '#person-' + i})))}</div>
    <div class="box"><h3>${esc(t('journals'))}</h3>${bars(jr.map(([l, v]) => ({l, v})), 'gold')}</div></div>
    <h3>${esc(t('pubTitle'))}</h3>${pubList('pd', ws, {noDept: true})}`;
}
const FS = {page: 1, cur: false, q: '', dept: '', sort: 'p', dir: -1};
function vFaculty() {
  return `<h2>${esc(t('facTitle'))}</h2><p class="lead">${esc(t('facLead'))}</p><div class="tools">
    <input type="search" id="f-q" placeholder="${esc(t('search'))}" value="${esc(FS.q)}" aria-label="${esc(t('search'))}">
    <select id="f-d" aria-label="${esc(t('dept'))}"><option value="">${esc(t('allDepts'))}</option>${DEPTS.map(d => `<option value="${d}"${FS.dept === d ? ' selected' : ''}>${esc(deptName(d))}</option>`).join('')}</select>
    <select id="f-c" aria-label="filter"><option value="0"${FS.cur ? '' : ' selected'}>${esc(t('allAff'))}</option><option value="1"${FS.cur ? ' selected' : ''}>${esc(t('curOnly'))}</option></select>
  </div><div id="f-out"></div>`;
}
function renderFac() {
  const q = FS.q.trim().toLowerCase();
  let ids = D.authors.map((a, i) => i).filter(i => { const a = D.authors[i];
    return (!FS.cur || a.current) && (FS.cur || AM[i].p) && (!FS.dept || a.dept === FS.dept) && (!q || (a.name + ' ' + a.ar).toLowerCase().includes(q)); });
  const key = {n: i => aName(D.authors[i]), d: i => deptName(D.authors[i].dept), p: i => AM[i].p, c: i => AM[i].c, h: i => AM[i].h};
  ids.sort((a, b) => { const x = key[FS.sort](a), y = key[FS.sort](b); return (typeof x === 'string' ? x.localeCompare(y) : x - y) * FS.dir || AM[b].p - AM[a].p; });
  const th = (k, l, n) => `<th data-k="${k}" class="${n ? 'n' : ''}">${esc(l)}${FS.sort === k ? (FS.dir < 0 ? ' ▼' : ' ▲') : ''}</th>`;
  $('#f-out').innerHTML = `<div class="count">${esc(t('facN', ids.length))}</div><table class="stack"><thead><tr>${th('n', t('name'))}${th('d', t('dept'))}<th>${esc(t('rank'))}</th>${th('p', t('pubs'), 1)}${th('c', t('cites'), 1)}${th('h', t('hidx'), 1)}<th class="n">${esc(t('active'))}</th></tr></thead><tbody>${ids.slice((FS.page - 1) * 50, FS.page * 50).map(i => { const a = D.authors[i], m = AM[i];
    return `<tr class="click" data-i="${i}"><td><a href="#person-${i}">${esc(aName(a))}</a>${a.current ? ` <span class="tag cur">${esc(t('current'))}</span>` : ''}</td><td>${esc(deptName(a.dept))}</td><td>${esc(rankName(a.rank))}</td><td class="n">${fmt(m.p)}</td><td class="n">${fmt(m.c)}</td><td class="n">${m.h}</td><td class="n" dir="ltr">${m.p ? m.f + '–' + m.l : ''}</td></tr>`; }).join('')}</tbody></table>${ids.length > 50 ? `<div class="pager"><button class="btn ghost" type="button" data-fp="-1"${FS.page === 1 ? ' disabled' : ''}>${esc(t('prev'))}</button><span class="count">${esc(t('page', FS.page, Math.ceil(ids.length / 50)))}</span><button class="btn ghost" type="button" data-fp="1"${FS.page * 50 >= ids.length ? ' disabled' : ''}>${esc(t('next'))}</button></div>` : ''}`;
  $('#f-out').querySelectorAll('[data-fp]').forEach(b => b.onclick = () => { FS.page += +b.dataset.fp; renderFac(); $('#f-out').scrollIntoView({block: 'start'}); });
  $('#f-out').querySelectorAll('th[data-k]').forEach(h => h.onclick = () => { const k = h.dataset.k; FS.dir = FS.sort === k ? -FS.dir : (k === 'n' || k === 'd' ? 1 : -1); FS.sort = k; FS.page = 1; renderFac(); });
  $('#f-out').querySelectorAll('tr.click').forEach(r => r.onclick = e => { if (e.target.tagName !== 'A') location.hash = 'person-' + r.dataset.i; });
}
function bindFac() {
  $('#f-q').oninput = e => { FS.q = e.target.value; FS.page = 1; renderFac(); };
  $('#f-d').onchange = e => { FS.dept = e.target.value; FS.page = 1; renderFac(); };
  $('#f-c').onchange = e => { FS.cur = e.target.value === '1'; FS.page = 1; renderFac(); };
  renderFac();
}
function vPerson(i) {
  const a = D.authors[i]; if (!a) return '';
  const ws = W.filter(w => w.a.includes(i)), m = AM[i];
  const co = [...countBy(ws, w => w.a.filter(x => x !== i)).entries()].sort((x, y) => y[1] - x[1]).slice(0, 8);
  return `<a class="back" href="#faculty">${esc(t('back'))}</a><h2>${esc(aName(a))}</h2>
    <p class="lead">${L === 'ar' && a.ar ? esc(a.name) + ' · ' : ''}${esc(rankName(a.rank))}${a.rank ? ' · ' : ''}<a href="#dept-${esc(a.dept)}">${esc(deptName(a.dept))}</a>${a.role ? ' · ' + esc(a.role) : ''} · <span class="tag ${a.current ? 'cur' : ''}">${esc(a.current ? t('current') : t('former'))}</span></p>` +
    kpis([{v: fmt(m.p), l: t('pubs')}, {v: fmt(m.c), l: t('cites')}, {v: m.h, l: t('hidx')}, {v: m.p ? m.f + '–' + m.l : '–', l: t('active')}]) +
    `<div class="grid2"><div class="box"><h3>${esc(t('pubs'))}</h3>${yearChart('ch-p', ws, false)}</div>
    <div class="box"><h3>${esc(t('coauth'))}</h3>${co.length ? bars(co.map(([j, v]) => ({l: aName(D.authors[j]), v, href: '#person-' + j}))) : ''}
    ${a.openalex && a.openalex.length ? `<h3 style="margin-top:16px">${esc(t('profile'))}</h3>${a.openalex.map(id => `<a href="https://openalex.org/authors/${esc(id)}" target="_blank" rel="noopener">OpenAlex ${esc(id)}</a>`).join('<br>')}` : ''}</div></div>
    <h3>${esc(t('pubTitle'))}</h3>${pubList('pp', ws, {})}`;
}
function vPublications() { return `<h2>${esc(t('pubTitle'))}</h2>${pubList('pa', W, {})}`; }
function vAbout() {
  const src = Object.entries(D.sources).sort((a, b) => b[1] - a[1]);
  const only = {}; for (const w of D.works) if (w.s.length === 1) only[w.s[0]] = (only[w.s[0]] || 0) + 1;
  const noDept = D.works.filter(w => !w.d.length).length;
  const en = `
    <p>Publications are collected automatically from open bibliographic databases by searching for the college affiliation (“College of Applied Medical Sciences, King Khalid University”) and the names of its departments. An author counts as a member of the college when the affiliation printed in the paper names the college or one of its departments at King Khalid University. Affiliations that name a branch campus (for example Khamis Mushait or Muhayil) are excluded.</p>
    <ul>
      <li><b>OpenAlex</b>: the main source. It indexes most journals covered by Scopus and Web of Science and gives citation counts.</li>
      <li><b>PubMed</b> and <b>Europe PMC</b>: biomedical literature with author affiliations; they add papers that OpenAlex has not linked to the university.</li>
      <li><b>Crossref</b>: affiliation search and DOI details such as journal names and citation counts.</li>
      <li><b>Scopus, Web of Science and Google Scholar</b> do not offer open access to their data. Exports from Scopus (CSV) and Web of Science (tab-delimited) through the university subscription can be added to the <code>data/imports</code> folder and are merged on the next update.</li>
    </ul>
    <p>Records found in more than one source are merged by DOI, PubMed ID or title. The list of researchers is built from the papers themselves: everyone whose affiliation is the college counts, including former faculty, staff and students. The same person written in different ways (for example “Mohammed S. Alqahtani” and “Mohammed Saeed Alqahtani” in the same department) is merged into one profile. The college website’s staff lists are used only to add Arabic names and academic ranks. Citation counts change daily and differ between databases.</p>`;
  const ar = `
    <p>تُجمع الأبحاث آلياً من قواعد البيانات المفتوحة بالبحث عن انتساب الكلية («كلية العلوم الطبية التطبيقية، جامعة الملك خالد») وأسماء أقسامها. يُعد المؤلف منتسباً للكلية إذا ذُكرت الكلية أو أحد أقسامها في جامعة الملك خالد في عنوان انتسابه في البحث. ويُستبعد الانتساب لفروع الكلية خارج المقر الرئيسي (مثل خميس مشيط ومحايل).</p>
    <ul>
      <li><b>OpenAlex</b>: المصدر الرئيسي، ويغطي معظم المجلات المفهرسة في سكوبس وويب أوف ساينس مع أعداد الاستشهادات.</li>
      <li><b>PubMed</b> و<b>Europe PMC</b>: أدبيات الطب الحيوي مع انتساب المؤلفين، وتضيف أبحاثاً لم يربطها OpenAlex بالجامعة.</li>
      <li><b>Crossref</b>: البحث بالانتساب واستكمال بيانات المعرّف الرقمي DOI مثل اسم المجلة وعدد الاستشهادات.</li>
      <li><b>سكوبس وويب أوف ساينس وجوجل سكولار</b> لا تتيح بياناتها بشكل مفتوح. يمكن إضافة ملفات التصدير من سكوبس (CSV) وويب أوف ساينس عبر اشتراك الجامعة إلى مجلد <code>data/imports</code> لتُدمج في التحديث التالي.</li>
    </ul>
    <p>تُدمج السجلات المكررة بين المصادر بحسب DOI أو رقم PubMed أو العنوان. تُبنى قائمة الباحثين من الأبحاث المنشورة نفسها: يُحتسب كل من ذُكر انتسابه للكلية، بمن فيهم الأعضاء السابقون والموظفون والطلاب. ويُدمج الاسم الواحد المكتوب بصيغ مختلفة في القسم نفسه في ملف واحد. أما قوائم أعضاء هيئة التدريس في موقع الكلية فتُستخدم فقط لإضافة الأسماء العربية والرتب العلمية. أعداد الاستشهادات تتغير يومياً وتختلف بين قواعد البيانات.</p>`;
  return `<h2>${esc(t('aboutTitle'))}</h2><div class="prose">${L === 'ar' ? ar : en}</div>
    <div class="grid2"><div class="box"><h3>${L === 'ar' ? 'السجلات حسب المصدر' : 'Records by source'}</h3>${bars(src.map(([l, v]) => ({l, v})))}<div class="note">${L === 'ar' ? 'يظهر البحث الواحد في أكثر من مصدر.' : 'One paper can appear in several sources.'}</div></div>
    <div class="box"><h3>${L === 'ar' ? 'ما أضافه كل مصدر وحده' : 'Found in one source only'}</h3>${bars(Object.entries(only).sort((a, b) => b[1] - a[1]).map(([l, v]) => ({l, v})), 'gold')}<div class="note">${L === 'ar' ? `أبحاث بلا قسم محدد: ${fmt(noDept)}` : `Publications with no department identified: ${fmt(noDept)}`}</div></div></div>`;
}

/* ---------- routing ---------- */
function route() {
  const h = (location.hash || '#overview').slice(1);
  let v = h, arg = null;
  if (h.startsWith('dept-')) { v = 'dept'; arg = h.slice(5); }
  else if (h.startsWith('person-')) { v = 'person'; arg = +h.slice(7); }
  if (!document.getElementById('v-' + v)) v = 'overview';
  compute(); charts.length = 0;
  const html = {overview: vOverview, departments: vDepartments, dept: () => vDept(arg), faculty: vFaculty, person: () => vPerson(arg), publications: vPublications, about: vAbout}[v]();
  document.querySelectorAll('section.view').forEach(s => { s.classList.remove('on'); s.innerHTML = ''; });
  const sec = document.getElementById('v-' + v); sec.innerHTML = html; sec.classList.add('on');
  const tab = v === 'dept' ? 'departments' : v === 'person' ? 'faculty' : v;
  document.querySelectorAll('nav.tabs a').forEach(a => a.dataset.v === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (v === 'faculty') bindFac();
  for (const k of ['pd', 'pp', 'pa']) if (document.getElementById(k + '-out')) bindList(k);
  requestAnimationFrame(drawCharts);
}
function applyLang() {
  document.documentElement.lang = L; document.documentElement.dir = L === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach(e => { if (e.tagName !== 'IMG') e.textContent = t(e.dataset.i18n); });
  $('#lang').textContent = t('lang');
  document.title = L === 'ar' ? 'منصة النشر العلمي - كلية العلوم الطبية التطبيقية' : 'CAMS research dashboard';
}
/* logos: shown when the official files are placed in assets/logos/ */
document.querySelectorAll('.logo-ph[data-src]').forEach(ph => {
  const srcs = ph.dataset.src.split(' ');
  const img = new Image(); img.className = 'logo'; img.alt = ph.textContent;
  img.onload = () => ph.replaceWith(img);
  img.onerror = () => { if (srcs.length) img.src = srcs.shift(); };
  img.src = srcs.shift();
});
$('#lang').onclick = () => { L = L === 'en' ? 'ar' : 'en'; try { localStorage.setItem('cams-lang', L); } catch (e) {} applyLang(); route(); };
$('#y1').onchange = e => { y1 = +e.target.value; if (y1 > y2) { y2 = y1; ySel(); } route(); };
$('#y2').onchange = e => { y2 = +e.target.value; if (y2 < y1) { y1 = y2; ySel(); } route(); };
window.addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); });
$('#loading').remove();
$('#upd').textContent = D.generated;
ySel(); applyLang(); route();
}

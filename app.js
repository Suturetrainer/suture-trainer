{
const page = location.pathname.split('/').pop().replace(/\.html$/, '') || 'index';
const query = new URLSearchParams(location.search);
// Links from the one-page version of the site.
const moved = { '#practice': 'patterns.html', '#product': 'product.html', '#order': 'order.html', '#faq': 'faq.html' }[location.hash];
if (page === 'index' && moved) location.replace(moved);

document.querySelector('footer').innerHTML = window.ST_LAYOUT.footer;
document.querySelector('.tabbar').innerHTML = window.ST_LAYOUT.tabbar;

const { whatsapp, phone } = window.ST_CONTACT || {};
const local = n => n.replace(/^20(\d{3})(\d{3})(\d{4})$/, '+20 $1 $2 $3');
const reach = [
  whatsapp && [`https://wa.me/${whatsapp}`, 'WhatsApp', 'واتساب', `<bdi dir="ltr">${local(whatsapp)}</bdi>`, 'M4 20l1.3-4A8.5 8.5 0 1 1 8.5 19zM9 9c0 3.5 2.5 6 6 6'],
  phone && [`tel:+${phone}`, 'Call us', 'اتصل بينا', `<bdi dir="ltr">${local(phone)}</bdi>`, 'M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z'],
  ['https://www.google.com/maps/search/?api=1&query=Mokattam+Cairo', 'Where we are', 'مكاننا', '<span data-ar="المقطم، القاهرة">Mokattam, Cairo</span>', 'M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'],
].filter(Boolean).map(([href, en, ar, value, d]) => `<li><a href="${href}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg><b data-ar="${ar}">${en}</b>${value}</a></li>`).join('');
document.querySelectorAll('.reach').forEach(ul => { ul.innerHTML = reach; });

const $ = id => document.getElementById(id);
let lang = 'en';
const L = (en, ar) => (lang === 'ar' ? ar : en);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, calm ? 0 : ms));

/* ---------- The practice pad ---------- */
// Same layout as zone 1 of the printed guided board: B 2 | 1 A on each row.
const ROWS = [70, 170, 270, 370];
const DOTS = {};
ROWS.forEach((y, r) => {
  DOTS[2 * r + 1] = [232, y];
  DOTS[2 * r + 2] = [148, y];
  DOTS['ACEG'[r]] = [306, y];
  DOTS['BDFH'[r]] = [74, y];
});

const STITCHES = [
  { id: 'interrupted', en: 'Simple interrupted', ar: 'المنفصلة', code: '120', repeat: ['340', '560', '780'],
    use: ['Most wounds, because each stitch has its own knot.', 'أغلب الجروح، لأن كل غرزة بعقدتها.'],
    con: ['Slower than a continuous stitch.', 'أبطأ من المتصلة.'] },
  { id: 'continuous', en: 'Continuous (running)', ar: 'المتصلة', code: '01234', sup: '²', repeat: ['5678'], joined: true,
    use: ['Long wounds with little tension, because it is fast.', 'الجروح الطويلة اللي جلدها مش مشدود، لأنها سريعة.'],
    con: ['If the thread breaks, the whole line can open.', 'لو الخيط اتقطع، ممكن الخياطة كلها تفك.'] },
  { id: 'horizontal', en: 'Horizontal mattress', ar: 'المرتبة الأفقية', code: '12430', repeat: ['56870'],
    use: ['Skin that is fragile or under tension.', 'الجلد المشدود أو الضعيف.'],
    con: ['Pulled too tight, it can strangle the skin and leave a mark.', 'لو اتشدت زيادة، تخنق الجلد وتسيب أثر.'] },
  { id: 'vertical', en: 'Vertical mattress', ar: 'المرتبة الرأسية', code: 'AB210', repeat: ['CD430', 'EF650', 'GH870'],
    use: ['Places where the skin edges tend to roll inward.', 'الأماكن اللي حروف الجلد فيها بتتني لجوه.'],
    con: ['It can leave marks, so its use on the face is limited.', 'ممكن تسيب علامات، فاستخدامها في الوش محدود.'] },
  { id: 'cruciate', en: 'Cruciate (cross)', ar: 'المتقاطعة', code: '12340', repeat: ['56780'],
    use: ['One stitch covers the length of two.', 'غرزة واحدة تغطي مسافة غرزتين.'],
    con: ['More thread shows on the surface.', 'الخيط باين أكتر على السطح.'] },
];

const woundPath = open => {
  const w = 15 * open + 1.5;
  return `M190 26C${190 + w} 120 ${190 + w} 320 190 414C${190 - w} 320 ${190 - w} 120 190 26Z`;
};
const line = (p, q, under) =>
  `<path class="thread ${under ? 'under' : 'draw'}" ${under ? '' : 'pathLength="1"'} d="M${p}L${q}"/>`;
const knotAt = ([x, y]) =>
  `<g class="thread"><path d="M${x - 2} ${y}l-13 -15M${x} ${y}l15 -14"/><circle cx="${x}" cy="${y}" r="5" fill="#101820"/></g>`;

// Draws character n of a code. `from` is the dot the thread arrives from.
function strand(code, n, from) {
  const c = code[n], pts = [...code.slice(0, n)].filter(k => k !== '0');
  if (c === '0') {
    if (!n) { const [x, y] = DOTS[code[1]]; return knotAt([x, y - 6]); }
    const a = DOTS[pts.at(-1)], b = DOTS[pts[0]];
    return line(a, b) + knotAt([a[0] + (b[0] - a[0]) * .82, a[1] + (b[1] - a[1]) * .82]);
  }
  if (pts.length) return line(DOTS[pts.at(-1)], DOTS[c], pts.length % 2 === 1);
  return from ? line(DOTS[from], DOTS[c]) : '';
}

// A small picture of a finished stitch, drawn from its code.
function stitchArt(s) {
  let last = s.joined && s.code.at(-1);
  const all = [...s.code].map((_, n) => strand(s.code, n)).join('')
    + s.repeat.map(code => [...code].map((_, n) => strand(code, n, n === 0 && last)).join('')).join('')
    + (s.joined ? knotAt(DOTS[8]) : '');
  return `<svg class="art" viewBox="40 22 300 396" aria-hidden="true"><path fill="#b3261e" d="${woundPath(0)}"/>
    ${Object.entries(DOTS).filter(([k]) => /\d/.test(k) || s.code.includes('A')).map(([, [x, y]]) => `<circle cx="${x}" cy="${y}" r="6"/>`).join('')}${all}</svg>`;
}

// Describes one step of a code: the needle goes in at one dot and out at the next.
function stepText(s, i) {
  const c = s.code[i], n = [...s.code.slice(0, i)].filter(k => k !== '0').length;
  if (c === '0') return i ? L('Tie the knot', 'اعقد') : L('Tie the starting knot', 'اعقد عقدة البداية');
  const far = /[A-H]/.test(c);
  return n % 2
    ? L(`Out at the ${far ? 'far' : 'near'} dot`, `اطلع من النقطة ${far ? 'البعيدة' : 'القريبة'}`)
    : L(`In at the ${far ? 'far' : 'near'} dot`, `ادخل من النقطة ${far ? 'البعيدة' : 'القريبة'}`);
}

function makePad(box, { onStep, onDone } = {}) {
  let s, i, busy, run = 0;
  box.innerHTML = `<div class="code" aria-hidden="true"></div>
    <p class="say" role="status"></p>
    <svg class="pad" viewBox="0 0 380 460" role="group" aria-label="${L('Training board', 'ماكت التدريب')}">
      <rect x="4" y="14" width="372" height="442" rx="26" fill="#c98f4a"/>
      <rect x="4" y="4" width="372" height="438" rx="26" fill="#fdd292"/>
      <path class="wound" fill="#b3261e" stroke="#7c1a14" stroke-width="1.5"/>
      <g class="dots">${Object.entries(DOTS).map(([k, [x, y]]) => {
        const near = /\d/.test(k), side = x > 190 ? 1 : -1;
        return `<g class="dot ${near ? 'near' : 'far'}" data-k="${k}" role="button" tabindex="0" aria-label="${L('Dot', 'النقطة')} ${k}">
          <circle class="ring" cx="${x}" cy="${y}" r="17"/><circle cx="${x}" cy="${y}" r="7" fill="#0b252d"/>
          <text x="${near ? x + side * 20 : x + side * 28}" y="${near ? y + 28 : y + 7}">${k}</text>
          <rect class="hit" x="${x - 34 + (near ? 0 : side * 8)}" y="${y - 34}" width="68" height="76" rx="14"/></g>`;
      }).join('')}</g>
      <g class="threads" style="pointer-events:none"></g>
    </svg>
    <div class="pad-actions"><button type="button" class="knot">${L('Tie the knot', 'اعقد')}</button><button type="button" class="show">${L('Show me', 'ورّيني')}</button><button type="button" class="reset">${L('Start again', 'من الأول')}</button></div>`;
  const q = c => box.querySelector(c);
  const threads = q('.threads'), wound = q('.wound'), say = q('.say');
  const add = h => threads.insertAdjacentHTML('beforeend', h);
  const close = f => wound.setAttribute('d', woundPath(1 - f));

  const draw = (code, n, from) => add(strand(code, n, from));

  function paint() {
    const c = s.code[i];
    q('.code').innerHTML = [...s.code].map((k, n) => `<span class="${n < i ? 'past' : n === i ? 'now' : ''}">${k}</span>`).join('') + (s.sup ? `<span class="sup">${s.sup}</span>` : '');
    box.querySelectorAll('.dot').forEach(d => d.classList.toggle('next', !busy && d.dataset.k === c));
    q('.knot').hidden = busy || c !== '0';
    q('.show').hidden = busy || i > 0;
    q('.reset').hidden = i === 0;
    if (c) {
      say.textContent = c === '0'
        ? L('Zero means knot. Tap “Tie the knot”.', 'الصفر معناه عقدة. دوس «اعقد».')
        : `${stepText(s, i)}: ${L('tap', 'دوس على')} ${c}`;
    }
    onStep?.(i);
  }

  async function advance() {
    const mine = run;
    draw(s.code, i);
    i++;
    if (i < s.code.length) return paint();
    busy = true;
    const parts = s.repeat.length + 1;
    close(1 / parts);
    paint();
    say.textContent = L('Now repeat the code to the end of the wound', 'ونكرر نفس الكود لآخر الجرح');
    let last = s.joined && s.code.at(-1);
    for (const [r, code] of s.repeat.entries()) {
      for (let n = 0; n < code.length; n++) {
        await wait(230);
        if (mine !== run) return;
        draw(code, n, n === 0 && last);
      }
      close((r + 2) / parts);
    }
    if (s.joined) { await wait(230); if (mine !== run) return; add(knotAt(DOTS[8])); }
    onDone?.(s);
    say.textContent = s.id === 'interrupted'
      ? L('You just read your first suture code, and the wound is closed.', 'كده قريت أول كود خياطة ليك، والجرح اتقفل.')
      : L('The wound is closed. Try another stitch.', 'الجرح اتقفل. جرّب غرزة تانية.');
  }

  function load(next) {
    run++; s = next || s; i = 0; busy = false;
    threads.innerHTML = ''; close(0); paint();
  }

  function press(d) {
    if (busy || i >= s.code.length) return;
    if (d.dataset.k === s.code[i]) return advance();
    d.classList.remove('wrong'); void d.getBoundingClientRect(); d.classList.add('wrong');
    say.textContent = s.code[i] === '0' ? L('The needle is done. Tap “Tie the knot”.', 'الإبرة خلصت طريقها. دوس «اعقد».')
      : L(`That is ${d.dataset.k}. The code asks for ${s.code[i]}.`, `دي ${d.dataset.k}. الكود عايز ${s.code[i]}.`);
  }
  q('.dots').addEventListener('click', e => { const d = e.target.closest('.dot'); if (d) press(d); });
  q('.dots').addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault(); press(e.target.closest('.dot'));
  });
  q('.knot').onclick = () => { if (!busy && s.code[i] === '0') advance(); };
  q('.reset').onclick = () => load();
  async function play() {
    const mine = run;
    while (mine === run && i < s.code.length) { advance(); await wait(850); }
  }
  q('.show').onclick = play;
  return {
    load, play,
    stop: () => { run++; },
    // Shows a finished code at once, with nothing left to tap.
    still(code) { run++; busy = true; threads.innerHTML = ''; close(0); [...code].forEach((_, n) => draw(code, n)); paint(); },
  };
}

// Which stitches this visitor has finished, remembered on this device only.
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage blocked: nothing is remembered */ } },
};
const done = new Set((store.get('st-done') || '').split(',').filter(id => STITCHES.some(s => s.id === id)));
function showProgress() {
  if (!$('progress')) return;
  $('progress').textContent = done.size === STITCHES.length
    ? L('You have done all five stitches.', 'خلّصت الخمس غرز كلهم.')
    : L(`${done.size} of ${STITCHES.length} stitches done`, `خلّصت ${done.size} من ${STITCHES.length} غرز`);
}
const stitchUrl = s => `stitch.html?s=${s.id}`;
const byId = id => STITCHES.find(s => s.id === id);
const pads = [];
function newPad(box, options) {
  const pad = makePad(box, options);
  pads.push(pad);
  return pad;
}

/* ---------- Stitch pictures that open each stitch ---------- */
function renderStitchLinks() {
  document.querySelectorAll('[data-stitches]').forEach(ul => {
    ul.innerHTML = STITCHES.map(s => `<li><a href="${stitchUrl(s)}"><span class="skin">${stitchArt(s)}</span><span>${L(s.en, s.ar)}</span></a></li>`).join('');
  });
  document.querySelectorAll('[data-stitch-cards]').forEach(ul => {
    ul.innerHTML = STITCHES.map(s => `<li><a href="${stitchUrl(s)}"><span class="skin">${stitchArt(s)}</span>
      <span class="card-text"><b>${L(s.en, s.ar)}</b><bdi class="card-code">${s.code}${s.sup || ''}</bdi><span>${L(...s.use)}</span>
      <span class="more">${done.has(s.id) ? L('Done. Practise again', 'خلّصتها. كررها') : L('Practise it', 'اتمرّن عليها')}</span></span></a></li>`).join('');
  });
}

/* ---------- One stitch: stitch.html?s=vertical ---------- */
const current = byId(query.get('s')) || STITCHES[0];
let autoplay = query.has('play');
function renderPractice() {
  if (!$('lab-pad')) return;
  const s = current, at = STITCHES.indexOf(s), prev = STITCHES[at - 1], next = STITCHES[at + 1];
  document.title = `${L(s.en, s.ar)} | Suture Trainer`;
  $('tabs').innerHTML = STITCHES.map(t => `<a href="${stitchUrl(t)}" ${t === s ? 'aria-current="page"' : ''} class="${done.has(t.id) ? 'got' : ''}">${L(t.en, t.ar)}</a>`).join('');
  $('tabs').querySelector('[aria-current]').scrollIntoView({ block: 'nearest', inline: 'center' });
  $('info').innerHTML = `<h1>${L(s.en, s.ar)}</h1>${L('', `<p class="en"><bdi>${s.en}</bdi></p>`)}
    <ol>${[...s.code].map((c, i) => `<li><b>${c}</b>${stepText(s, i)}</li>`).join('')}${s.sup ? `<li><b>${s.sup}</b>${L('Repeat to the end without cutting the thread', 'كرر لآخر الجرح من غير ما تقطع الخيط')}</li>` : ''}</ol>
    <dl><dt>${L('Good for', 'بتنفع في')}</dt><dd>${L(...s.use)}</dd><dt>${L('Watch out', 'عيبها')}</dt><dd>${L(...s.con)}</dd></dl>`;
  $('pager').innerHTML = (prev ? `<a class="btn line" href="${stitchUrl(prev)}">${L('Previous', 'اللي قبلها')}: ${L(prev.en, prev.ar)}</a>` : `<a class="btn line" href="patterns.html">${L('All patterns', 'كل الغرز')}</a>`)
    + (next ? `<a class="btn" href="${stitchUrl(next)}">${L('Next', 'اللي بعدها')}: ${L(next.en, next.ar)}</a>` : `<a class="btn" href="order.html">${L('Practise on the real board', 'اتمرّن على الماكت الحقيقي')}</a>`);
  const lab = newPad($('lab-pad'), {
    onStep: n => document.querySelectorAll('#info li').forEach((li, k) => li.classList.toggle('on', k === n)),
    onDone: () => {
      done.add(s.id); store.set('st-done', [...done].join(','));
      document.querySelector('#tabs [aria-current]').classList.add('got');
    },
  });
  lab.load(s);
  if (autoplay) { autoplay = false; lab.play(); }
}

/* ---------- The signs on the board: how-to-use.html ---------- */
let sign = ['numbers', 'letters', 'knot', 'path'].find(id => '#' + id === location.hash) || 'numbers';
let keyPad;
function showSign(id) {
  sign = id;
  document.querySelectorAll('#signs button').forEach(b => b.setAttribute('aria-pressed', b.id === id));
  $('key-pad').dataset.sign = id;
  keyPad.load(byId('interrupted'));
  if (id === 'knot') keyPad.still('120');
  if (id === 'path') keyPad.play();
}
function renderSigns() {
  if (!$('key-pad')) return;
  keyPad = newPad($('key-pad'));
  showSign(sign);
}
if ($('signs')) {
  $('signs').onclick = e => { const b = e.target.closest('button'); if (b) showSign(b.id); };
  addEventListener('hashchange', () => { const id = location.hash.slice(1); if ($('signs').querySelector(`button[id="${id}"]`)) showSign(id); });
}

/* ---------- Demo board and video library ---------- */
let demo, demoId = $('demo-pad')?.dataset.s, demoSeen = false;
function renderDemo() {
  if (!$('demo-pad')) return;
  demo = newPad($('demo-pad'));
  demo.load(byId(demoId));
  if (demoSeen) demo.play();
  if (!$('playlist')) return;
  $('playlist').innerHTML = STITCHES.map(s => `<button type="button" data-id="${s.id}" aria-pressed="${s.id === demoId}"><svg class="ico solid" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg><b>${L(s.en, s.ar)}</b><bdi>${s.code}${s.sup || ''}</bdi></button>`).join('');
}
if ($('demo-pad')) {
  // The demo starts once, when it first comes into view.
  const watch = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { watch.disconnect(); demoSeen = true; demo.play(); }
  }, { threshold: .6 });
  watch.observe($('demo-pad'));
}
if ($('playlist')) {
  $('playlist').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    demoId = b.dataset.id;
    document.querySelectorAll('#playlist button').forEach(x => x.setAttribute('aria-pressed', x === b));
    demo.load(byId(demoId)); demo.play();
    if (innerWidth <= 1180) $('demo-pad').scrollIntoView({ block: 'center' });
  };
}

const VIDEOS = window.ST_VIDEOS || {};
const LIBRARY = [
  { en: 'Suture techniques', ar: 'الغرز', items: STITCHES.map(s => ({ id: s.id, en: s.en, ar: s.ar, art: () => stitchArt(s), board: `${stitchUrl(s)}&play` })) },
  { en: 'The kit and the code', ar: 'الشنطة والكود', items: [
    { id: 'coding', en: 'Understanding the coding system', ar: 'افهم نظام الأكواد', art: () => stitchArt(STITCHES[0]), board: 'how-to-use.html#path' },
    { id: 'fixing', en: 'How to fix the board', ar: 'إزاي تثبّت الماكت', img: 'fix-thigh.jpg', read: 'how-to-use.html#fix' },
    { id: 'meet', en: 'Meet Suture Trainer', ar: 'اتعرّف على Suture Trainer', img: 'guided.png', read: 'product.html' },
    { id: 'unboxing', en: 'Unboxing the kit', ar: 'فتح الشنطة', img: 'hero-mobile.jpg', read: 'product.html' } ] },
];
function renderLibrary() {
  if (!$('library')) return;
  $('library').innerHTML = LIBRARY.map(g => `<h2>${L(g.en, g.ar)}</h2><ul class="cards vids" style="--n:${g.items.length}">${g.items.map(v => {
    const film = VIDEOS[v.id], plays = film || v.board;
    return `<li><a href="${film || v.board || v.read}"><span class="skin ${/hero|fix/.test(v.img) ? 'photo' : ''}">${v.art ? v.art() : `<img src="assets/${v.img}" alt="" loading="lazy">`}${plays ? '<svg class="play" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.5v11l9-5.5z"/></svg>' : ''}</span>
      <span class="card-text"><b>${L(v.en, v.ar)}</b><span class="more">${film ? L('Watch the video', 'شوف الفيديو') : v.board ? L('Play on the board', 'شغّلها على الماكت') : L('Video not filmed yet. Read it for now', 'الفيديو لسه ماتصورش. اقراها دلوقتي')}</span></span></a></li>`;
  }).join('')}</ul>`).join('');
}

/* ---------- 151 house officers: 80 felt under-prepared ---------- */
if ($('interns')) $('interns').innerHTML = Array.from({ length: 151 }, (_, n) => {
  const open = n < 80, tilt = open ? [-28, 19, -12, 34, -40][n % 5] : 0;
  return `<svg viewBox="0 0 24 24"><path d="M12 1v22" stroke="${open ? '#e7a39e' : '#a9c9d0'}" stroke-width="${open ? 5 : 1.5}"/><path d="M3 12h18" transform="rotate(${tilt} 12 12)" stroke="${open ? '#b3261e' : '#1f7386'}" stroke-width="3.4" stroke-linecap="round"/></svg>`;
}).join('');

/* ---------- Order form and contact form ---------- */
const form = $('form'), asking = !!$('note'), cfg = window.ST_CONFIG;
const preview = !!window.ST_PREVIEW;
if (preview && form) { $('preview-note').hidden = false; $('send').disabled = true; }

const picked = () => form.elements.interest.value;
function syncInterest() {
  if (!form) return;
  if (!asking) $('qty-box').hidden = picked() === 'course';
  $('send').textContent = {
    starter: L('Order Normal', 'اطلب Normal'), pro: L('Order Pro', 'اطلب Pro'), premium: L('Order Premium', 'اطلب Premium'), refill: L('Order boards', 'اطلب ماكتات'),
    question: L('Send my question', 'ابعت سؤالي'),
    course: L('Register my interest', 'سجّل اهتمامي'), institution: L('Request an offer', 'اطلب عرض'),
  }[picked()];
}
// order.html?for=refill&field=vet arrives with those answers chosen.
if (form && !asking) {
  const want = query.get('for');
  if ([...form.elements.interest].some(r => r.value === want)) form.elements.interest.value = want;
  if ([...$('field').options].some(o => o.value === query.get('field'))) $('field').value = query.get('field');
  document.querySelectorAll('[data-pick]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    form.elements.interest.value = a.dataset.pick; syncInterest();
    form.scrollIntoView({ block: 'nearest' }); $('name').focus({ preventScroll: true });
  }));
}
form?.addEventListener('change', e => { if (e.target.name === 'interest') syncInterest(); });

const latin = v => v.replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 1776);
const cleanPhone = v => latin(v).replace(/\D/g, '').replace(/^(00)?20(?=1)/, '0');

function check(row) {
  const errors = {
    name: row.full_name.length < 2 && L('Enter your name.', 'اكتب اسمك.'),
    phone: !/^01[0125]\d{8}$/.test(row.phone) && L('Enter an 11-digit Egyptian mobile number starting with 010, 011, 012 or 015.', 'اكتب رقم موبايل مصري من 11 رقم، يبدأ بـ 010 أو 011 أو 012 أو 015.'),
    field: !row.field && L('Choose your field.', 'اختار مجالك.'),
    ...(asking ? { note: row.note.length < 3 && L('Write your question.', 'اكتب سؤالك.') } : { qty: !(Number.isInteger(row.quantity) && row.quantity >= 1 && row.quantity <= 5000) && L('Enter a number from 1 to 5000.', 'اكتب عدد من 1 لـ 5000.') }),
    consent: !row.consent && L('We need your permission to call you.', 'محتاجين موافقتك عشان نقدر نكلمك.'),
  };
  let first;
  for (const [id, msg] of Object.entries(errors)) {
    $(id + '-e').textContent = msg || '';
    $(id).setAttribute('aria-invalid', !!msg);
    if (msg) first ??= $(id);
  }
  first?.focus();
  return !first;
}

form?.addEventListener('submit', async e => {
  e.preventDefault();
  if (preview || $('send').disabled) return;
  const interest = picked();
  const row = {
    full_name: $('name').value.trim(), phone: cleanPhone($('phone').value), field: $('field').value,
    organization: $('org').value.trim() || null, interest,
    note: asking ? $('note').value.trim() : null,
    quantity: asking || interest === 'course' ? 1 : Number(latin($('qty').value)), consent: $('consent').checked,
  };
  $('status').textContent = '';
  if (!check(row)) return;
  if ($('website').value) return; // filled only by bots
  $('send').disabled = true; $('send').textContent = L('Saving…', 'بنسجّل…');
  try {
    const res = await fetch(`${cfg.supabaseUrl}/rest/v1/reservations`, {
      method: 'POST', signal: AbortSignal.timeout(15000),
      headers: { apikey: cfg.supabaseKey, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(row),
    });
    if (!res.ok) throw new Error(res.status);
    $('done-text').textContent = L(`Thank you, ${row.full_name}. We will call you on ${row.phone}.`, asking ? `سؤالك وصل يا ${row.full_name}. هنكلمك على ${row.phone}.` : `سجّلنا طلبك يا ${row.full_name}. هنكلمك على ${row.phone}.`);
    form.reset(); syncInterest();
    form.hidden = true; $('done').hidden = false; $('done').focus();
  } catch {
    $('status').textContent = L(asking ? 'Your question was not sent. Check your connection and try again. It is still here.' : 'Your order was not saved. Check your connection and try again. Your details are still here.', asking ? 'السؤال ماتبعتش. اتأكد من النت ودوس تاني، كلامك لسه مكتوب.' : 'الطلب ماتسجلش. اتأكد من النت ودوس تاني، بياناتك لسه مكتوبة.');
    syncInterest();
  }
  $('send').disabled = false;
});
if (form) $('again').onclick = () => { $('done').hidden = true; form.hidden = false; $('name').focus(); };

/* ---------- Installable app: install.html ---------- */
const ua = navigator.userAgent;
const device = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'iphone'
  : /Android/.test(ua) ? 'android' : 'computer';
let installPrompt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; });
if ($('devices')) {
  const mine = document.querySelector(`[data-device=${device}]`);
  mine.open = true; mine.classList.add('mine');
  $('devices').prepend(mine);
  // Browsers inside other apps cannot install anything.
  $('in-app').hidden = !/FBAN|FBAV|Instagram|Line\/|Snapchat|TikTok|musical_ly|; wv\)/.test(ua);
  $('copy').onclick = async () => {
    try { await navigator.clipboard.writeText(location.href); $('copy').textContent = L('Copied', 'اتنسخ'); } catch { $('copy').textContent = location.href; }
  };
  document.querySelectorAll('[data-install]').forEach(b => { b.onclick = async () => {
    if (!installPrompt) { b.parentElement.classList.add('manual'); b.nextElementSibling.scrollIntoView({ block: 'center' }); return; }
    const p = installPrompt;
    installPrompt = null;
    await p.prompt();
  }; });
  addEventListener('appinstalled', () => { $('devices').hidden = true; $('installed').hidden = false; });
}
if ('serviceWorker' in navigator && !preview) {
  navigator.serviceWorker.register('sw.js').catch(() => { /* the site still works, just not offline */ });
}

/* ---------- Phone menu ---------- */
$('menu-btn').onclick = () => {
  const open = document.querySelector('.top').classList.toggle('open');
  $('menu-btn').setAttribute('aria-expanded', open);
};
addEventListener('keydown', e => {
  if (e.key === 'Escape' && document.querySelector('.top.open')) { $('menu-btn').click(); $('menu-btn').focus(); }
});

/* ---------- English and Arabic ---------- */
// English lives in the HTML; each translated element carries its Arabic in data-ar.
const texts = [...document.querySelectorAll('[data-ar]')].map(el => [el, el.innerHTML, el.dataset.ar]);
const alts = [...document.querySelectorAll('[data-alt-ar]')].map(el => [el, el.alt, el.dataset.altAr]);
function setLang(next) {
  lang = next;
  document.documentElement.lang = lang;
  document.documentElement.dir = L('ltr', 'rtl');
  texts.forEach(([el, en, ar]) => { el.innerHTML = L(en, ar); });
  alts.forEach(([el, en, ar]) => { el.alt = L(en, ar); });
  $('lang').textContent = L('عربي', 'English');
  $('lang').lang = L('ar', 'en');
  document.querySelectorAll('.err').forEach(p => { p.textContent = ''; });
  pads.splice(0).forEach(p => p.stop());
  renderStitchLinks(); renderPractice(); renderSigns(); renderDemo(); renderLibrary(); showProgress(); syncInterest();
}
$('lang').onclick = () => {
  setLang(L('ar', 'en'));
  store.set('st-lang', lang);
};
setLang(document.documentElement.lang); // layout.js has already read the saved choice
document.documentElement.classList.add('ready');
// The stitch pictures are drawn after loading, so go to the linked part once they are in place.
if (location.hash) $(location.hash.slice(1))?.scrollIntoView({ block: 'center' });
}

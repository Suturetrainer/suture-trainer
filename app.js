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
    fits: ['straight', 'long'],
    use: ['Most wounds, because each stitch has its own knot.', 'أغلب الجروح، لأن كل غرزة بعقدتها.'],
    con: ['Slower than a continuous stitch.', 'أبطأ من المتصلة.'] },
  { id: 'continuous', en: 'Continuous (running)', ar: 'المتصلة', code: '01234', sup: '²', repeat: ['5678'], joined: true,
    fits: ['straight', 'long'],
    use: ['Long wounds with little tension, because it is fast.', 'الجروح الطويلة اللي جلدها مش مشدود، لأنها سريعة.'],
    con: ['If the thread breaks, the whole line can open.', 'لو الخيط اتقطع، ممكن الخياطة كلها تفك.'] },
  { id: 'ford', en: 'Ford interlocking', ar: 'المتصلة المتشابكة', code: '012/34/', sup: '²', repeat: ['56/78/'], joined: true,
    fits: ['straight', 'long'],
    use: ['Long, straight wounds. A common choice for thick skin, such as cattle.', 'الجروح الطويلة المستقيمة. اختيار شائع للجلد السميك، زي جلد الأبقار.'],
    con: ['It uses more thread than the plain running stitch and is slower to take out.', 'بتاخد خيط أكتر من المتصلة العادية، وفكّها أبطأ.'] },
  { id: 'horizontal', en: 'Horizontal mattress', ar: 'المرتبة الأفقية', code: '12430', repeat: ['56870'],
    fits: ['gaping'],
    use: ['Skin that is fragile or under tension.', 'الجلد المشدود أو الضعيف.'],
    con: ['Pulled too tight, it can strangle the skin and leave a mark.', 'لو اتشدت زيادة، تخنق الجلد وتسيب أثر.'] },
  { id: 'vertical', en: 'Vertical mattress', ar: 'المرتبة الرأسية', code: 'AB210', repeat: ['CD430', 'EF650', 'GH870'],
    fits: ['rolled', 'gaping'],
    use: ['Places where the skin edges tend to roll inward.', 'الأماكن اللي حروف الجلد فيها بتتني لجوه.'],
    con: ['It can leave marks, so its use on the face is limited.', 'ممكن تسيب علامات، فاستخدامها في الوش محدود.'] },
  { id: 'cruciate', en: 'Cruciate (cross)', ar: 'المتقاطعة', code: '12340', repeat: ['56780'],
    fits: ['long', 'jagged'],
    use: ['Long or irregular wounds. One stitch covers the length of two.', 'الجروح الطويلة أو غير المنتظمة. غرزة واحدة تغطي مسافة غرزتين.'],
    con: ['More thread shows on the surface.', 'الخيط باين أكتر على السطح.'] },
];

// Wound shapes seen from above, except `rolled`, which is a cut through the skin. `fits` lists the ones each stitch is described for.
const WOUNDS = [
  { id: 'straight', en: 'Straight', ar: 'مستقيم', art: '<path class="cut" d="M32 19v26"/>' },
  { id: 'long', en: 'Long', ar: 'طويل', art: '<path class="cut" d="M32 6v52"/>' },
  { id: 'jagged', en: 'Irregular', ar: 'مش منتظم', art: '<path class="cut" d="M30 9l7 9-11 7 13 8-14 8 9 6-4 9"/>' },
  { id: 'gaping', en: 'Pulled apart', ar: 'مفتوح ومشدود', art: '<path class="gap" d="M32 9c13 13 13 33 0 46-13-13-13-33 0-46z"/><path class="pull" d="M17 32H7m4-4-4 4 4 4M47 32h10m-4-4 4 4-4 4"/>' },
  { id: 'rolled', en: 'Edges roll in', ar: 'حروفه بتتني لجوه', art: '<path class="flesh" d="M0 25h20c9 0 11 5 11 13 0 5-4 8-8 6v20H0zM64 25H44c-9 0-11 5-11 13 0 5 4 8 8 6v20h23z"/><path class="pull" d="M0 25h20c9 0 11 5 11 13 0 5-4 8-8 6M64 25H44c-9 0-11 5-11 13 0 5 4 8 8 6"/><path class="cut" d="M32 41v17"/>' },
  { id: 'damaged', en: 'Dirty or damaged', ar: 'ملوّث أو متهتّك', art: '<path class="gap" d="M20 16l9 4 8-7 5 9 10 3-5 9 5 9-11 2-4 9-8-6-11 3 1-11-8-7 9-6z"/><path class="dirt" d="M26 29h.1M37 27h.1M31 37h.1M42 35h.1M27 44h.1"/>' },
];
const woundRow = s => `<h2>${L('Wound shape', 'شكل الجرح')}</h2>
    <ul class="wounds">${WOUNDS.map(w => { const fit = s.fits.includes(w.id), no = w.id === 'damaged'; return `<li class="${fit ? 'fit' : no ? 'no' : ''}"><svg viewBox="0 0 64 64" aria-hidden="true">${w.art}</svg><span>${L(w.en, w.ar)}${fit ? `<i class="sr">${L(', suits this stitch', '، مناسب للغرزة دي')}</i>` : ''}</span></li>`; }).join('')}</ul>
    <p class="wound-note">${L('A dirty or badly damaged wound is often not closed straight away, whatever the stitch.', 'الجرح الملوّث أو المتهتّك غالبًا مابيتقفلش على طول، مهما كانت الغرزة.')}</p>
    ${s.id === 'ford' ? '' : `<p class="source">${L('Wound shapes from', 'أشكال الجروح من')} ${[['AAFP', 'https://www.aafp.org/pubs/afp/issues/2008/1015/p945.html'], ['RACGP', 'https://www1.racgp.org.au/ajgp/2019/september/surgical-management-of-acute-lacerations'], ['University of Minnesota', 'https://open.lib.umn.edu/largeanimalsurgery/chapter/suturing-skin/']].map(([name, url]) => `<a href="${url}"><bdi>${name}</bdi></a>`).join(L(', ', '، '))}.</p>`}`;

const woundPath = open => {
  const w = 15 * open + 1.5;
  return `M190 26C${190 + w} 120 ${190 + w} 320 190 414C${190 - w} 320 ${190 - w} 120 190 26Z`;
};
const line = (p, q, under) =>
  `<path class="thread ${under ? 'under' : 'draw'}" ${under ? '' : 'pathLength="1"'} d="M${p}L${q}"/>`;
const knotAt = ([x, y]) =>
  `<g class="thread"><path d="M${x - 2} ${y}l-13 -15M${x} ${y}l15 -14"/><circle cx="${x}" cy="${y}" r="5" fill="#101820"/></g>`;

// The dots in a code, without its knots (0) and locks (/).
const dotsIn = code => [...code].filter(k => k !== '0' && k !== '/');
// In a locking stitch the thread is left as a loose loop around the dot where the needle will come out.
const slackLoop = ([x, y], [a, b]) =>
  `<path class="thread draw slack" pathLength="1" d="M${x} ${y}C${y === b ? `60 ${y - 62} 60 ${y + 62}` : `70 ${y + 80} 90 ${b + 90}`} ${a} ${b}"/>`;

// Draws character n of a code. `from` is the dot the thread arrives from.
function strand(code, n, from) {
  const c = code[n], pts = dotsIn(code.slice(0, n));
  if (c === '0') {
    if (!n) { const [x, y] = DOTS[code[1]]; return knotAt([x, y - 6]); }
    const a = DOTS[pts.at(-1)], b = DOTS[pts[0]];
    return line(a, b) + knotAt([a[0] + (b[0] - a[0]) * .82, a[1] + (b[1] - a[1]) * .82]);
  }
  if (c === '/') {
    // Pulled tight, the loop runs along the wound, hooks the thread at the exit and crosses back to the entry.
    const back = pts.at(-3) || from, path = [back, pts.at(-1), pts.at(-2)].filter(Boolean).map(k => DOTS[k]);
    return `<path class="thread draw" pathLength="1" stroke-linejoin="round" d="M${path.join('L')}"/>`;
  }
  if (code.includes('/') && pts.length % 2 === 0) return slackLoop(DOTS[pts.at(-1) || from || c], DOTS[c]);
  if (pts.length) return line(DOTS[pts.at(-1)], DOTS[c], pts.length % 2 === 1);
  return from ? line(DOTS[from], DOTS[c]) : '';
}

// A small picture of a finished stitch, drawn from its code.
function stitchArt(s) {
  const last = s.joined && dotsIn(s.code).at(-1);
  // A finished stitch has no loose loops left.
  const tight = (...step) => { const svg = strand(...step); return svg.includes('slack') ? '' : svg; };
  const all = [...s.code].map((_, n) => tight(s.code, n)).join('')
    + s.repeat.map(code => [...code].map((_, n) => tight(code, n, last)).join('')).join('')
    + (s.joined ? knotAt(DOTS[8]) : '');
  return `<svg class="art" viewBox="40 22 300 396" aria-hidden="true"><path fill="#b3261e" d="${woundPath(0)}"/>
    ${Object.entries(DOTS).filter(([k]) => /\d/.test(k) || s.code.includes('A')).map(([, [x, y]]) => `<circle cx="${x}" cy="${y}" r="6"/>`).join('')}${all}</svg>`;
}

// Describes one step of a code: the needle goes in at one dot and out at the next.
function stepText(s, i) {
  const c = s.code[i], n = dotsIn(s.code.slice(0, i)).length;
  if (c === '0') return i ? L('Tie the knot', 'اعقد') : L('Tie the starting knot', 'اعقد عقدة البداية');
  if (c === '/') return L('Pass the needle through the loop, then pull tight', 'عدّي الإبرة من جوه اللوب وبعدين شد');
  const far = /[A-H]/.test(c);
  return n % 2
    ? L(`Out at the ${far ? 'far' : 'near'} dot`, `اطلع من النقطة ${far ? 'البعيدة' : 'القريبة'}`)
    : L(`In at the ${far ? 'far' : 'near'} dot`, `ادخل من النقطة ${far ? 'البعيدة' : 'القريبة'}`);
}

// The whole wound as single moves: every dot, knot and lock, in order.
function movesOf(s) {
  const units = [s.code, ...s.repeat], moves = [];
  units.forEach((code, u) => [...code].forEach((key, n) => {
    const from = s.joined && u ? dotsIn(units[u - 1]).at(-1) : null;
    moves.push({ code, n, key, unit: u, from, at: s.joined && u ? n + 1 : n, ends: n === code.length - 1 });
  }));
  if (s.joined) moves.push({ code: '0', n: 0, key: '0', unit: units.length - 1, at: 0, last: true, ends: true });
  return moves;
}
const knotSpot = m => {
  if (m.last) return DOTS[8];
  const pts = dotsIn(m.code.slice(0, m.n));
  if (!pts.length) return [DOTS[m.code[1]][0], DOTS[m.code[1]][1] - 6];
  const a = DOTS[pts.at(-1)], b = DOTS[pts[0]];
  return [a[0] + (b[0] - a[0]) * .82, a[1] + (b[1] - a[1]) * .82];
};
// The lock sits on the loose loop, just outside the dot the needle came out of.
const lockSpot = m => { const [x, y] = DOTS[dotsIn(m.code.slice(0, m.n)).at(-1)]; return [x - 38, y]; };
const spotOf = m => (m.key === '0' ? knotSpot(m) : m.key === '/' ? lockSpot(m) : DOTS[m.key]);

// A board you can stitch. As a game it has three rounds: watch the needle, stitch it, then stitch without the dots.
// With { game: false } it only plays. `next(stitch)` gives the button shown after the last round.
function makePad(box, { onStep, onDone, next, game = true } = {}) {
  let s, moves, i, round = 'watch', run = 0, slips = 0, last = null, tip = [250, 46];
  box.innerHTML = `${game ? `<div class="rounds" role="group" aria-label="${L('Rounds', 'الجولات')}">
      <button type="button" data-round="watch">${L('Watch', 'اتفرّج')}</button><button type="button" data-round="try">${L('Try', 'جرّب')}</button><button type="button" data-round="blank">${L('No dots', 'من غير نقط')}</button></div>` : ''}
    <div class="code" aria-hidden="true"></div>
    <p class="say" role="status"></p>
    <div class="board"><svg class="pad" viewBox="0 0 380 460" role="group" aria-label="${L('Training board', 'ماكت التدريب')}">
      <rect x="4" y="14" width="372" height="442" rx="26" fill="#c98f4a"/>
      <rect x="4" y="4" width="372" height="438" rx="26" fill="#fdd292"/>
      <path class="wound" fill="#b3261e" stroke="#7c1a14" stroke-width="1.5"/>
      <g class="dots">${Object.entries(DOTS).map(([k, [x, y]]) => {
        const near = /\d/.test(k), side = x > 190 ? 1 : -1;
        return `<g class="dot ${near ? 'near' : 'far'}" data-k="${k}" role="button" tabindex="0" aria-label="${L('Dot', 'النقطة')} ${k}">
          <circle class="ring" cx="${x}" cy="${y}" r="17"/><circle cx="${x}" cy="${y}" r="7" fill="#10203a"/>
          <text x="${near ? x + side * 20 : x + side * 28}" y="${near ? y + 28 : y + 7}">${k}</text></g>`;
      }).join('')}</g>
      <g class="threads"></g>
      <g class="tie" role="button" tabindex="0" aria-label="${L('Tie the knot', 'اعقد')}"><circle r="19"/><text y="8">0</text></g>
      <path class="thread tail"/>
      <g class="needle"><path d="M1 -1A31 31 0 0 0 50 -30" stroke="#3d4f58" stroke-width="6.5"/><path d="M1 -1A31 31 0 0 0 50 -30" stroke="#c9d6dc" stroke-width="2.6"/><path d="M0 0l10 -3.5 -1 6z" fill="#3d4f58" stroke="none"/></g>
    </svg><div class="over" hidden></div></div>`;
  const q = c => box.querySelector(c);
  const svg = q('.pad'), board = q('.board'), threads = q('.threads'), say = q('.say'), needle = q('.needle'), tail = q('.tail'), tie = q('.tie'), over = q('.over');
  const close = f => q('.wound').setAttribute('d', woundPath(1 - f));
  const now = () => moves[i];
  // Between an odd dot and the next one the needle is under the skin.
  const under = () => { const m = now(); return !!m && !!DOTS[m.key] && dotsIn(m.code.slice(0, m.n)).length % 2 === 1; };

  function moveNeedle(p) {
    tip = p;
    needle.setAttribute('transform', `translate(${p})`);
    needle.classList.toggle('deep', under());
    tail.classList.toggle('under', under());
    const end = [p[0] + 50, p[1] - 30];
    tail.setAttribute('d', last && now() ? `M${last}Q${(last[0] + end[0]) / 2} ${(last[1] + end[1]) / 2 + 26} ${end}` : '');
  }

  function paint() {
    const m = now(), shown = m || moves.at(-1), playing = round !== 'watch';
    const code = shown.last ? moves[moves.length - 2].code + '0' : shown.code, n = shown.last ? code.length - 1 : shown.n;
    q('.code').innerHTML = [...code].map((k, c) => `<span class="${!m || c < n ? 'past' : c === n ? 'now' : ''}">${k}</span>`).join('') + (s.sup && !shown.unit ? `<span class="sup">${s.sup}</span>` : '');
    box.querySelectorAll('.dot').forEach(d => { d.classList.remove('hint'); d.classList.toggle('next', !!m && d.dataset.k === m.key); });
    const button = !!m && !DOTS[m.key];
    tie.classList.toggle('on', button);
    if (button) {
      tie.setAttribute('transform', `translate(${spotOf(m)})`);
      tie.setAttribute('aria-label', m.key === '/' ? L('Lock the loop', 'اقفل اللوب') : L('Tie the knot', 'اعقد'));
      tie.querySelector('text').textContent = m.key;
    }
    if (m) {
      const step = m.last ? L('Tie the last knot', 'اعقد آخر عقدة') : stepText(m, m.n);
      say.textContent = !playing ? `${m.key}: ${step}`
        : round === 'blank' ? `${step}: ${m.key === '0' ? L('the yellow 0', 'الصفر الأصفر') : m.key === '/' ? L('the yellow /', 'علامة / الصفرا') : L(`where is ${m.key}?`, `فين ${m.key}؟`)}`
        : `${step}: ${L('take the needle to', 'ودّي الإبرة على')} ${m.key}`;
    }
    needle.style.display = m ? '' : 'none';
    board.classList.toggle('playing', playing && !!m);
    onStep?.(m ? m.at : -1);
  }

  // Makes the current move and gets ready for the next one.
  function stitch() {
    const m = now();
    if (m.key === '/') threads.querySelector('.slack')?.remove();
    threads.insertAdjacentHTML('beforeend', m.last ? knotAt(DOTS[8]) : strand(m.code, m.n, m.from));
    last = m.key === '/' ? DOTS[dotsIn(m.code.slice(0, m.n)).at(-1)] : spotOf(m);
    if (m.ends) close((m.unit + 1) / (s.repeat.length + 1));
    i++;
    paint(); moveNeedle(tip);
    if (!now() && round !== 'watch') finish();
  }

  function panel(title, buttons) {
    if (!game) return;
    over.innerHTML = `<p>${title}</p>` + buttons.map((b, n) => (b.href
      ? `<a class="btn" href="${b.href}">${b.label}</a>`
      : `<button type="button" class="btn ${n ? 'line' : ''}" data-n="${n}">${b.label}</button>`)).join('');
    over.querySelectorAll('button').forEach(b => { b.onclick = buttons[b.dataset.n].go; });
    over.hidden = false;
  }

  function finish() {
    onDone?.(s);
    const clean = slips === 0;
    const score = clean ? L('Closed without a slip!', 'الجرح اتقفل من غير ولا غلطة!')
      : L(`Closed, with ${slips} ${slips === 1 ? 'slip' : 'slips'}.`, `الجرح اتقفل. عدد الغلطات: ${slips}`);
    say.textContent = score;
    const again = { label: L('Again', 'تاني'), go: () => start(round) };
    if (round === 'try') panel(score, [{ label: L('Now without dots', 'دلوقتي من غير نقط'), go: () => start('blank') }, again]);
    else panel(clean ? L('You did it from memory!', 'عملتها من الذاكرة!') : score, [...(next ? [next(s)] : []), again]);
  }

  function reset() {
    run++; i = 0; slips = 0; last = null;
    moves = movesOf(s);
    threads.innerHTML = ''; over.hidden = true; close(0);
    box.querySelectorAll('.rounds button').forEach(b => b.setAttribute('aria-pressed', b.dataset.round === round));
    board.classList.toggle('blank', round === 'blank');
    paint(); moveNeedle([250, 46]);
  }

  // Glides the needle to a point. Gives false if another round has started meanwhile.
  function glide(to, ms) {
    const mine = run, from = tip, t0 = performance.now();
    return new Promise(done => {
      if (calm) { moveNeedle(to); done(true); return; }
      const frame = t => {
        if (mine !== run) return done(false);
        const k = Math.min(1, Math.max(0, (t - t0) / ms)), e = k * k * (3 - 2 * k);
        moveNeedle([from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e]);
        if (k < 1) requestAnimationFrame(frame); else done(true);
      };
      requestAnimationFrame(frame);
    });
  }

  // On a phone, brings the whole board above the bottom bar.
  function fit() {
    if (game && innerWidth <= 720 && board.getBoundingClientRect().bottom > innerHeight - 66) box.scrollIntoView({ block: 'start' });
  }

  async function watch() {
    round = 'watch'; reset(); fit();
    const mine = run;
    await wait(500);
    while (mine === run && now()) {
      const slow = !now().unit; // the first stitch is shown slowly, the rest of the wound faster
      if (!await glide(spotOf(now()), slow ? 1300 : 480)) return;
      stitch();
      await wait(slow ? 450 : 90);
    }
    if (mine !== run) return;
    say.textContent = L('That is the whole wound.', 'كده الجرح كله اتقفل.');
    panel(L('Your turn', 'دورك'), [{ label: L('Try', 'جرّب إنت'), go: () => start('try') }, { label: L('Watch again', 'اتفرّج تاني'), go: watch }]);
  }

  function start(r) {
    if (r === 'watch') return watch();
    round = r; reset(); fit();
  }

  /* The pointer is the needle: click or tap a dot, or hold and draw the needle through the dots. */
  const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const point = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [p.x, p.y]; };
  const live = () => round !== 'watch' && now();
  const buzz = ms => navigator.vibrate?.(ms);

  function wrong(key) {
    const m = now(), dot = box.querySelector(`.dot[data-k="${key}"]`), right = box.querySelector(`.dot[data-k="${m.key}"]`);
    slips++; buzz(40);
    dot.classList.remove('wrong'); void dot.getBoundingClientRect(); dot.classList.add('wrong');
    right?.classList.add('hint');
    say.textContent = m.key === '0' ? L('The needle is done here. Tap the yellow 0.', 'الإبرة خلصت هنا. دوس على الصفر الأصفر.')
      : m.key === '/' ? L('First lock it. Take the needle through the loop, to the yellow /.', 'اقفل اللوب الأول. عدّي الإبرة من جواه لحد علامة / الصفرا.')
      : L(`That is ${key}. The code asks for ${m.key}.`, `دي ${key}. الكود عايز ${m.key}.`);
  }
  function press(key) {
    if (!live()) return;
    if (key === now().key) { buzz(12); stitch(); } else if (DOTS[key]) wrong(key);
  }
  function drop(p) {
    if (!live()) return;
    if (far(p, spotOf(now())) < 34) return press(now().key);
    if (last && far(p, last) < 24) return;
    const hit = Object.keys(DOTS).map(k => [far(p, DOTS[k]), k]).sort((a, b) => a[0] - b[0])[0];
    if (hit[0] < 34) press(hit[1]);
  }

  let held = null;
  svg.addEventListener('pointerdown', e => {
    if (!live() || !e.isPrimary) return;
    svg.setPointerCapture(e.pointerId);
    held = { at: point(e), dragged: false };
    moveNeedle(held.at);
  });
  svg.addEventListener('pointermove', e => {
    if (!live() || !e.isPrimary) return;
    const p = point(e);
    if (held && far(p, held.at) > 9) held.dragged = true;
    // Under a finger the needle sits a little higher, so it stays in sight.
    if (held?.dragged && e.pointerType === 'touch') p[1] -= 46;
    moveNeedle(p);
    if (held?.dragged && far(p, spotOf(now())) < 15 && !(last && far(spotOf(now()), last) < 24)) press(now().key);
  });
  svg.addEventListener('pointerup', () => { if (held) { held = null; drop(tip); } });
  svg.addEventListener('pointercancel', () => { held = null; });
  // Keyboards and screen readers use the dots as buttons.
  svg.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault(); press(e.target.dataset.k || now()?.key);
  });
  svg.addEventListener('click', e => { const t = e.target.closest('.dot,.tie'); if (e.detail === 0 && t) press(t.dataset.k || now()?.key); });
  if (game) q('.rounds').onclick = e => { const b = e.target.closest('button'); if (b) start(b.dataset.round); };

  return {
    load(to) { s = to; round = 'watch'; reset(); },
    play: watch,
    stop: () => { run++; },
    // Shows a finished code at once, with nothing left to do.
    still(code) { reset(); [...code].forEach((_, n) => threads.insertAdjacentHTML('beforeend', strand(code, n))); i = moves.length; paint(); moveNeedle(tip); },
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
    ? L('You have done all six stitches.', 'خلّصت الست غرز كلهم.')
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
function renderPractice() {
  if (!$('lab-pad')) return;
  const s = current, at = STITCHES.indexOf(s), prev = STITCHES[at - 1], next = STITCHES[at + 1];
  document.title = `${L(s.en, s.ar)} | Suture Trainer`;
  $('tabs').innerHTML = STITCHES.map(t => `<a href="${stitchUrl(t)}" ${t === s ? 'aria-current="page"' : ''} class="${done.has(t.id) ? 'got' : ''}">${L(t.en, t.ar)}</a>`).join('');
  $('tabs').querySelector('[aria-current]').scrollIntoView({ block: 'nearest', inline: 'center' });
  $('info').innerHTML = `<h1>${L(s.en, s.ar)}</h1>${L('', `<p class="en"><bdi>${s.en}</bdi></p>`)}
    <ol>${[...s.code].map((c, i) => `<li><b>${c}</b>${stepText(s, i)}</li>`).join('')}${s.sup ? `<li><b>${s.sup}</b>${L('Repeat to the end without cutting the thread', 'كرر لآخر الجرح من غير ما تقطع الخيط')}</li>` : ''}</ol>
    <dl><dt>${L('Good for', 'بتنفع في')}</dt><dd>${L(...s.use)}</dd><dt>${L('Watch out', 'عيبها')}</dt><dd>${L(...s.con)}</dd></dl>
    ${woundRow(s)}`;
  $('pager').innerHTML = (prev ? `<a class="btn line" href="${stitchUrl(prev)}">${L('Previous', 'اللي قبلها')}: ${L(prev.en, prev.ar)}</a>` : `<a class="btn line" href="patterns.html">${L('All patterns', 'كل الغرز')}</a>`)
    + (next ? `<a class="btn" href="${stitchUrl(next)}">${L('Next', 'اللي بعدها')}: ${L(next.en, next.ar)}</a>` : `<a class="btn" href="order.html">${L('Practise on the real board', 'اتمرّن على الماكت الحقيقي')}</a>`);
  const lab = newPad($('lab-pad'), {
    next: () => (next ? { label: `${L('Next', 'اللي بعدها')}: ${L(next.en, next.ar)}`, href: stitchUrl(next) } : { label: L('Practise on the real board', 'اتمرّن على الماكت الحقيقي'), href: 'order.html' }),
    onStep: n => document.querySelectorAll('#info li').forEach((li, k) => li.classList.toggle('on', k === n)),
    onDone: () => {
      done.add(s.id); store.set('st-done', [...done].join(','));
      document.querySelector('#tabs [aria-current]').classList.add('got');
    },
  });
  lab.load(s);
  lab.play();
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
  keyPad = newPad($('key-pad'), { game: false });
  showSign(sign);
}
if ($('signs')) {
  $('signs').onclick = e => { const b = e.target.closest('button'); if (b) showSign(b.id); };
  addEventListener('hashchange', () => { const id = location.hash.slice(1); if ($('signs').querySelector(`button[id="${id}"]`)) showSign(id); });
}

/* ---------- Demo board and video library ---------- */
function playDemo(id) {
  demoId = id;
  document.querySelectorAll('#playlist button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id));
  demo.load(byId(id)); demo.play();
}
let demo, demoId = $('demo-pad')?.dataset.s, demoSeen = false;
function renderDemo() {
  if (!$('demo-pad')) return;
  demo = newPad($('demo-pad'), {
    next: s => ($('playlist')
      ? { label: L('Next stitch', 'الغرزة اللي بعدها'), go: () => playDemo(STITCHES[(STITCHES.indexOf(s) + 1) % STITCHES.length].id) }
      : { label: L('More stitches', 'غرز تانية'), href: 'patterns.html' }),
    onDone: s => { done.add(s.id); store.set('st-done', [...done].join(',')); },
  });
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
    playDemo(b.dataset.id);
    if (innerWidth <= 1180) $('demo-pad').scrollIntoView({ block: 'center' });
  };
}

const VIDEOS = window.ST_VIDEOS || {};
const LIBRARY = [
  { en: 'Suture techniques', ar: 'الغرز', items: STITCHES.map(s => ({ id: s.id, en: s.en, ar: s.ar, art: () => stitchArt(s), board: `${stitchUrl(s)}` })) },
  { en: 'The kit and the code', ar: 'العلبة والكود', items: [
    { id: 'coding', en: 'Understanding the coding system', ar: 'افهم نظام الأكواد', art: () => stitchArt(STITCHES[0]), board: 'how-to-use.html#path' },
    { id: 'fixing', en: 'Strapped to your thigh', ar: 'الماكت متثبت على الفخذ', img: 'fix-thigh-film.webp', film: 'assets/fix-thigh.mp4', read: 'how-to-use.html#fix' },
    { id: 'meet', en: 'Meet Suture Trainer', ar: 'اتعرّف على Suture Trainer', img: 'boxes.jpg', film: 'assets/meet-2.mp4', read: 'product.html' },
    { id: 'unboxing', en: 'Unboxing the kit', ar: 'فتح العلبة', img: 'standard-film.webp', film: 'assets/standard-open.mp4', read: 'product.html' } ] },
];
function renderLibrary() {
  if (!$('library')) return;
  $('library').innerHTML = LIBRARY.map(g => `<h2>${L(g.en, g.ar)}</h2><ul class="cards vids" style="--n:${g.items.length}">${g.items.map(v => {
    const film = VIDEOS[v.id] || v.film, plays = film || v.board;
    return `<li><a href="${film || v.board || v.read}"><span class="skin ${/fix|film|boxes/.test(v.img) ? 'photo' : ''}">${v.art ? v.art() : `<img src="assets/${v.img}" alt="" loading="lazy">`}${plays ? '<svg class="play" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.5v11l9-5.5z"/></svg>' : ''}</span>
      <span class="card-text"><b>${L(v.en, v.ar)}</b><span class="more">${film ? L('Watch the video', 'شوف الفيديو') : v.board ? L('Play on the board', 'شغّلها على الماكت') : L('Video not filmed yet. Read it for now', 'الفيديو لسه ماتصورش. اقراها دلوقتي')}</span></span></a></li>`;
  }).join('')}</ul>`).join('');
  // Our own films open over the page; YouTube links leave it.
  $('library').querySelectorAll('a[href$=".mp4"]').forEach(a => { a.onclick = e => { e.preventDefault(); openFilm(a.getAttribute('href'), a.querySelector('img').src); }; });
  if (!calmly) pageLoaded.then(() => LIBRARY.flatMap(g => g.items).filter(v => v.film).forEach(v => wholeFilm(v.film).catch(() => {})));
}
function openFilm(src, picture) {
  const box = document.createElement('dialog');
  box.className = 'film-box';
  box.innerHTML = `<button type="button" aria-label="${L('Close', 'اقفل')}">×</button><video poster="${picture}" loop muted playsinline></video>`;
  const film = box.querySelector('video');
  wholeFilm(src).then(url => { film.src = url; film.controls = true; return film.play(); }).catch(() => {});
  box.onclose = () => box.remove();
  box.onclick = e => { if (e.target === box || e.target.tagName === 'BUTTON') box.close(); };
  document.body.append(box);
  box.showModal();
}

/* ---------- 151 house officers: 80 felt under-prepared ---------- */
if ($('interns')) $('interns').innerHTML = Array.from({ length: 151 }, (_, n) => {
  const open = n < 80, tilt = open ? [-28, 19, -12, 34, -40][n % 5] : 0;
  return `<svg viewBox="0 0 24 24"><path d="M12 1v22" stroke="${open ? '#e7a39e' : '#a9c9d0'}" stroke-width="${open ? 5 : 1.5}"/><path d="M3 12h18" transform="rotate(${tilt} 12 12)" stroke="${open ? '#b3261e' : '#1c5fbf'}" stroke-width="3.4" stroke-linecap="round"/></svg>`;
}).join('');

/* ---------- The six stitch posters ----------
   A poster's QR link carries a secret code (?p=). The database checks it, adds that stitch to this visitor's
   collection and, after the sixth, gives a discount code. Opening a stitch from the menu adds nothing.
   Nothing shows until the offer is switched on in the poster_offer table. */
const cfg = window.ST_CONFIG;
let offer = null; // what the database last said: { active, amount, stitches, collection, voucher, used }
async function ask(name, body) {
  const res = await fetch(`${cfg.supabaseUrl}/rest/v1/rpc/${name}`, {
    method: 'POST', signal: AbortSignal.timeout(12000),
    headers: { apikey: cfg.supabaseKey, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(res.status);
  return res.json();
}
async function loadOffer() {
  const scanned = query.get('p'), kept = query.get('c'), list = k => (store.get(k) || '').split(',').filter(Boolean);
  // A saved link brings an earlier collection back, and posters scanned on this phone since then are added to it.
  const again = kept && kept !== store.get('st-posters') ? list('st-codes') : [];
  if (kept) store.set('st-posters', kept);
  if (scanned || kept) {
    // Out of the address bar, so a shared link does not hand on the poster's code.
    const url = new URL(location.href);
    url.searchParams.delete('p'); url.searchParams.delete('c');
    history.replaceState(null, '', url);
  }
  // A scan made without a connection waits here for the next visit.
  let waiting = [...new Set([...again, ...list('st-scans'), ...(scanned ? [scanned] : [])])];
  store.set('st-scans', waiting.join(','));
  const mine = store.get('st-posters');
  if (!waiting.length && !mine && !$('voucher')) return;
  for (const token of waiting.length ? waiting : [null]) {
    offer = await ask('poster_scan', { p_token: token, p_collection: store.get('st-posters') || null });
    if (offer.collection) store.set('st-posters', offer.collection);
    if (offer.stitch) store.set('st-codes', [...new Set([...list('st-codes'), token])].join(','));
    waiting = waiting.filter(t => t !== token);
    store.set('st-scans', waiting.join(','));
  }
  renderPosters(); renderVoucher();
  if (scanned && offer.stitch && $('posters') && !$('posters').hidden) $('posters').scrollIntoView({ block: 'center' });
}
function renderPosters() {
  const box = $('posters');
  if (!box) return;
  box.hidden = !(offer?.active && offer.collection);
  if (box.hidden) return;
  const n = offer.stitches.length, all = n === STITCHES.length;
  const keep = new URL('patterns.html?c=' + offer.collection, location.href).href;
  box.innerHTML = `<h2>${all ? L('You found all six posters', 'جمعت الست بوسترات') : L(`Stitch posters: ${n} of 6`, `بوسترات الغرز: ${n} من 6`)}</h2>
    <ol>${STITCHES.map((s, i) => { const got = offer.stitches.includes(s.id); return `<li class="${got ? 'got' : ''}"><b>${got ? '✓' : i + 1}</b><span>${L(s.en, s.ar)}</span><span class="sr">${got ? L('collected', 'اتجمعت') : L('not yet', 'لسه')}</span></li>`; }).join('')}</ol>
    ${offer.used ? `<p>${L('You have used your discount code.', 'استخدمت كود الخصم بتاعك.')}</p>`
      : all ? `<p>${L(`Your code takes EGP ${offer.amount} off one Standard or Premium order.`, `الكود ده بيخصم ${offer.amount} جنيه من طلب واحد Standard أو Premium.`)}</p>
        <div class="actions"><b class="voucher" dir="ltr">${offer.voucher}</b><a class="btn" href="order.html?v=${offer.voucher}">${L('Order with this code', 'اطلب بالكود ده')}</a></div>`
      : `<p>${L(`Scan the QR on all six and get EGP ${offer.amount} off Standard or Premium.`, `اعمل Scan للـ QR على الست بوسترات، وخد خصم ${offer.amount} جنيه على Standard أو Premium.`)}</p>
        <p class="keep">${L('Your phone can forget this after a week.', 'الموبايل ممكن ينسى اللي جمعته بعد أسبوع.')} <a href="https://wa.me/?text=${encodeURIComponent(L('My Suture Trainer posters: ', 'بوسترات Suture Trainer بتاعتي: ') + keep)}" target="_blank" rel="noopener">${L('Send yourself the link on WhatsApp', 'ابعت لنفسك اللينك على واتساب')}</a></p>`}`;
}
let voucherFilled = false, discount = 0;
function renderVoucher() {
  if (!$('voucher')) return;
  $('voucher-box').hidden = !offer?.active || !PRICES[picked()];
  if (!offer?.active || voucherFilled) return;
  voucherFilled = true;
  $('voucher').value = query.get('v') || (!offer.used && offer.voucher) || '';
}
const voucherCode = () => ($('voucher') && !$('voucher-box').hidden ? $('voucher').value.trim().toUpperCase() : '');
async function checkVoucher() {
  const code = voucherCode();
  discount = 0;
  if (!code) return true;
  let problem;
  try {
    discount = await ask('poster_voucher', { p_voucher: code }) || 0;
    if (!discount) problem = L('This code is not valid, or it was used before. Correct it or clear it.', 'الكود ده مش صح أو اتستخدم قبل كده. صلّحه أو امسحه.');
  } catch { problem = L('We could not check the code. Check your connection and try again.', 'ماقدرناش نراجع الكود. اتأكد من النت ودوس تاني.'); }
  $('voucher-e').textContent = problem || '';
  $('voucher').setAttribute('aria-invalid', !!problem);
  if (problem) $('voucher').focus();
  return !problem;
}

/* ---------- Order form and contact form ---------- */
const form = $('form'), asking = !!$('note');
const preview = !!window.ST_PREVIEW;
if (preview && form) { $('preview-note').hidden = false; $('send').disabled = true; }

const picked = () => form.elements.interest.value;
const delivers = () => ['starter', 'premium', 'refill'].includes(picked()); // the others need no address

const PRICES = { starter: 250, premium: 600 }; // EGP. Boards only has no price yet.

// The order form is three steps: package, details, review. The contact form has none.
const steps = form ? [...form.querySelectorAll('.step')] : [];
let step = 0, orderCode = '';
function showStep(n, focus = true) {
  step = n;
  steps.forEach((s, i) => { s.hidden = i !== n; });
  [...$('order-steps').children].forEach((li, i) => {
    li.className = i < n ? 'past' : '';
    if (i === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
  });
  $('back').hidden = !n;
  $('status').textContent = '';
  if (n === 2) renderReview();
  syncInterest();
  if (!focus) return;
  (n === 2 ? $('review-title') : n ? $('name') : form.elements.interest[0]).focus({ preventScroll: true });
  if (form.getBoundingClientRect().top < 0) form.scrollIntoView();
}
function readRow() {
  const interest = picked();
  return {
    full_name: $('name').value.trim(), phone: cleanPhone($('phone').value), field: $('field').value,
    organization: $('org').value.trim() || null, interest,
    note: asking ? $('note').value.trim() : null,
    quantity: asking || interest === 'course' ? 1 : Number(latin($('qty').value)), consent: $('consent').checked,
    ...(voucherCode() ? { voucher: voucherCode() } : {}),
    ...(!asking && delivers() ? { governorate: $('gov').value, address: $('address').value.trim() } : {}),
  };
}
function renderReview() {
  const row = readRow(), text = el => el.options[el.selectedIndex].textContent;
  const lines = [
    [L('Package', 'الباقة'), form.querySelector('[name=interest]:checked + span').textContent, 0],
    ...(row.interest === 'course' ? [] : [[L('Quantity', 'العدد'), row.quantity, 0]]),
    ...(delivers() ? [[L('Price', 'السعر'), !PRICES[row.interest]
      ? L('We tell you on the call', 'هنبلغك بيه في المكالمة')
      : L(`EGP ${(PRICES[row.interest] * row.quantity).toLocaleString('en')}, delivery not included`, `${(PRICES[row.interest] * row.quantity).toLocaleString('en')} جنيه، من غير التوصيل`), null]] : []),
    ...(row.voucher && discount ? [[L('Discount', 'الخصم'), L(`EGP ${discount} with ${row.voucher}`, `${discount} جنيه بالكود ${row.voucher}`), 0],
      [L('Total', 'الإجمالي'), L(`EGP ${(PRICES[row.interest] * row.quantity - discount).toLocaleString('en')}, delivery not included`, `${(PRICES[row.interest] * row.quantity - discount).toLocaleString('en')} جنيه، من غير التوصيل`), null]] : []),
    [L('Name', 'الاسم'), row.full_name, 1], [L('Mobile number', 'رقم الموبايل'), row.phone, 1],
    [L('Field', 'المجال'), text($('field')), 1],
    ...(row.organization ? [[L('University or workplace', 'الجامعة أو المكان'), row.organization, 1]] : []),
    ...(delivers() ? [[L('Deliver to', 'التوصيل لـ'), `${text($('gov'))}${L(', ', '، ')}${row.address}`, 1]] : []),
  ];
  $('review').replaceChildren(...lines.map(([name, value, back]) => {
    const div = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = name; dd.textContent = value; dd.dir = 'auto';
    div.append(dt, dd);
    if (back !== null) {
      const edit = document.createElement('button');
      edit.type = 'button'; edit.textContent = L('Change', 'غيّر');
      edit.setAttribute('aria-label', `${L('Change', 'غيّر')}: ${name}`);
      edit.onclick = () => showStep(back);
      div.append(edit);
    }
    return div;
  }));
}
// Letters and digits that are hard to confuse when read out on the phone.
const newCode = () => 'ST-' + Array.from(crypto.getRandomValues(new Uint8Array(6)), n => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n % 32]).join('');
function renderDone(row) {
  $('order-code').textContent = row.order_code;
  const when = delivers()
    ? [L(`We call you on ${row.phone} when your box is ready, with the delivery cost and the full total.`, `هنكلمك على ${row.phone} لما علبتك تبقى جاهزة، ونبلغك بتكلفة التوصيل والإجمالي.`),
      L('You confirm or cancel on the call. Nothing is paid before that.', 'تأكد أو تلغي في المكالمة. مفيش أي دفع قبلها.'),
      L('We agree the payment and the delivery date with you.', 'نتفق معاك على طريقة الدفع وميعاد التوصيل.')]
    : [L(`We call you on ${row.phone} with the details.`, `هنكلمك على ${row.phone} بالتفاصيل.`), L('You decide then. Nothing is paid now.', 'ساعتها تقرر. مفيش أي دفع دلوقتي.')];
  $('next-steps').replaceChildren(...when.map(t => { const li = document.createElement('li'); li.textContent = t; return li; }));
  const number = window.ST_CONTACT?.whatsapp;
  $('order-wa').hidden = !number;
  // The message carries only the order number, never personal details.
  $('order-wa').href = `https://wa.me/${number}?text=${encodeURIComponent(L(`Hello, I am asking about my order ${row.order_code}`, `أهلاً، بسأل عن طلبي رقم ${row.order_code}`))}`;
}
function syncInterest() {
  if (!form) return;
  if (!asking) {
    $('qty-box').hidden = picked() === 'course';
    $('delivery').hidden = !delivers();
    renderVoucher();
  }
  if ($('pick-note')) $('pick-note').textContent = document.querySelector(`[data-pick="${picked()}"] span`).textContent;
  if (step < 2 && !asking) { $('send').textContent = step ? L('Review the order', 'راجع الطلب') : L('Continue', 'كمّل'); return; }
  $('send').textContent = {
    starter: L('Confirm the order', 'أكّد الطلب'), premium: L('Confirm the order', 'أكّد الطلب'), refill: L('Confirm the order', 'أكّد الطلب'),
    question: L('Send my question', 'ابعت سؤالي'),
    course: L('Register my interest', 'سجّل اهتمامي'), institution: L('Request an offer', 'اطلب عرض'),
  }[picked()];
}
// order.html?for=refill&field=vet arrives with those answers chosen.
if (form && !asking) {
  const asked = query.get('for'), want = asked === 'pro' ? 'premium' : asked; // Pro is now Premium; old links still work
  if ([...form.elements.interest].some(r => r.value === want)) form.elements.interest.value = want;
  if ([...$('field').options].some(o => o.value === query.get('field'))) $('field').value = query.get('field');
  document.querySelectorAll('[data-pick]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    form.elements.interest.value = a.dataset.pick;
    showStep(0);
  }));
  $('back').onclick = () => showStep(step - 1);
  form.addEventListener('input', e => { // a corrected field should stop looking wrong
    const err = $(e.target.id + '-e');
    if (err) { err.textContent = ''; e.target.removeAttribute('aria-invalid'); }
  });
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
    ...('address' in row ? {
      gov: !row.governorate && L('Choose your governorate.', 'اختار محافظتك.'),
      address: row.address.length < 5 && L('Write the address we should deliver to.', 'اكتب العنوان اللي هنوصّل عليه.'),
    } : {}),
    consent: !row.consent && L('We need your permission to call you.', 'محتاجين موافقتك عشان نقدر نكلمك.'),
  };
  let first;
  for (const [id, msg] of Object.entries(errors)) {
    if (steps.length && !steps[step].contains($(id))) continue; // each step checks its own fields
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
  const row = readRow();
  $('status').textContent = '';
  if (!check(row)) return;
  if (!asking && step < 2) {
    if (!step) {
      $('send').disabled = true;
      const fine = await checkVoucher();
      $('send').disabled = false;
      if (!fine) return;
    }
    showStep(step + 1); return;
  }
  if ($('website').value) return; // filled only by bots
  if (!asking) row.order_code = orderCode ||= newCode(); // kept on a retry, so one order is never saved twice
  $('send').disabled = true; $('send').textContent = L('Saving…', 'بنسجّل…');
  try {
    const res = await fetch(`${cfg.supabaseUrl}/rest/v1/reservations`, {
      method: 'POST', signal: AbortSignal.timeout(15000),
      headers: { apikey: cfg.supabaseKey, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(row),
    });
    if (!res.ok && !(res.status === 409 && orderCode)) {
      const why = (await res.json().catch(() => ({}))).message;
      throw new Error(/^voucher_/.test(why) ? why : res.status);
    }
    if (row.voucher && offer) { offer.used ||= row.voucher === offer.voucher; $('voucher').value = ''; discount = 0; }
    $('done-text').textContent = L(asking ? `Thank you, ${row.full_name}. We will call you on ${row.phone}.` : `Thank you, ${row.full_name}. We have your order.`, asking ? `سؤالك وصل يا ${row.full_name}. هنكلمك على ${row.phone}.` : `شكراً يا ${row.full_name}. طلبك وصلنا.`);
    if (!asking) renderDone(row);
    orderCode = '';
    form.reset();
    if (asking) syncInterest(); else showStep(0, false);
    form.hidden = true; $('done').hidden = false; $('done').focus();
  } catch (err) {
    $('status').textContent = err.message === 'voucher_phone' ? L('This mobile number already has an order with a discount code. Go back and clear the code to order without it.', 'الرقم ده عليه طلب بكود خصم قبل كده. ارجع امسح الكود واطلب من غيره.')
      : err.message === 'voucher_invalid' ? L('The discount code was used before. Go back and clear it to order without it.', 'كود الخصم اتستخدم قبل كده. ارجع امسحه واطلب من غيره.')
      : L(asking ? 'Your question was not sent. Check your connection and try again. It is still here.' : 'Your order was not saved. Check your connection and try again. Your details are still here.', asking ? 'السؤال ماتبعتش. اتأكد من النت ودوس تاني، كلامك لسه مكتوب.' : 'الطلب ماتسجلش. اتأكد من النت ودوس تاني، بياناتك لسه مكتوبة.');
    syncInterest();
  }
  $('send').disabled = false;
});
if (form) $('again').onclick = () => { $('done').hidden = true; form.hidden = false; if (asking) $('name').focus(); else showStep(0); };

/* ---------- Films ----------
   Each film is fetched whole in the background and starts only when all of it is here.
   Until then its picture shows, so nobody sees a spinner or a film that stops halfway. */
const calmly = matchMedia('(prefers-reduced-motion: reduce)').matches || !!navigator.connection?.saveData;
const pageLoaded = new Promise(go => { if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true }); });
const fetched = {};
function wholeFilm(src) {
  return fetched[src] ||= fetch(src)
    .then(res => { if (!res.ok) throw new Error(res.status); return res.blob(); })
    .then(blob => URL.createObjectURL(blob))
    .catch(err => { delete fetched[src]; throw err; });
}
document.querySelectorAll('video[data-src]').forEach(film => {
  const src = (innerWidth <= 720 && film.dataset.small) || film.dataset.src, btn = film.parentElement.querySelector('.film-btn');
  let wanted = !calmly, onScreen = false;
  const icon = () => {
    btn.innerHTML = `<svg class="ico solid" viewBox="0 0 24 24" aria-hidden="true"><path d="${wanted ? 'M7 5h4v14H7zM13 5h4v14h-4z' : 'M8 5v14l11-7z'}"/></svg>`;
    btn.ariaLabel = wanted ? L('Pause the video', 'وقّف الفيديو') : L('Play the video', 'شغّل الفيديو');
  };
  const stop = () => { wanted = false; icon(); };
  const update = async () => {
    if (!wanted || !onScreen) { film.pause(); return; }
    try {
      if (!film.src) { const url = await wholeFilm(src); film.src ||= url; }
      if (wanted && onScreen) await film.play();
    } catch (err) { if (err.name !== 'AbortError') stop(); } // offline, or the phone blocks autoplay: the picture and the play button stay
  };
  btn.onclick = () => { wanted = !wanted; icon(); update(); };
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; pageLoaded.then(update); }, { threshold: .3 }).observe(film);
  if (!calmly) pageLoaded.then(() => wholeFilm(src)).catch(() => {});
  icon(); addEventListener('st-lang', icon);
});

/* ---------- The printed boxes: press one to see its back ---------- */
document.querySelectorAll('.turn').forEach(btn => {
  const img = btn.querySelector('img'), label = btn.querySelector('.turn-label');
  const photo = img.dataset.frontSrc; // a photo of the box with its contents, where we have one
  let back = false;
  const say = () => {
    label.textContent = back ? (photo ? L('Show the contents', 'وريني المحتويات') : L('Show the front', 'وريني الوش')) : L('Show the back', 'وريني الضهر');
    const navy = btn.dataset.box === 'navy';
    img.alt = (navy ? L('The Premium box', 'علبة Premium') : L('The Standard box', 'علبة Standard')) + (back ? L(', back', '، من الضهر') : photo ? L(' with everything in it: guided board, blank board, fixing belt, a suture with needle', ' بمحتوياتها: ماكت بالنقط، وماكت سادة، وحزام، وخيط بإبرته')
      + (navy ? L(', needle holder, scissors, tissue forceps and a scalpel with blade', '، وماسك إبرة، ومقص، وملقاط بسنون، ومشرط بسلاحه') : '') : L(', front', '، من قدام'));
  };
  btn.onclick = async () => {
    back = !back; say();
    const next = new Image(); next.src = !back && photo || `assets/box-${btn.dataset.box}-${back ? 'back' : 'front'}.webp`;
    btn.classList.add('flip-out');
    await Promise.all([next.decode().catch(() => {}), new Promise(r => setTimeout(r, 250))]);
    img.classList.toggle('photo', !back && !!photo);
    img.src = next.src; img.height = img.dataset[back ? 'back' : 'front'];
    btn.classList.remove('flip-out');
  };
  say(); addEventListener('st-lang', say);
});

/* ---------- Installable app: install.html ---------- */
const ua = navigator.userAgent;
const device = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'iphone'
  : /Android/.test(ua) ? 'android' : 'computer';
let installPrompt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; });
addEventListener('appinstalled', () => { document.querySelector('.get-app .x')?.click(); store.set('st-app', 'installed'); });
// Browsers inside other apps cannot install anything.
const inApp = /FBAN|FBAV|Instagram|Line\/|Snapchat|TikTok|musical_ly|; wv\)/.test(ua);
async function copyLink(button) {
  try { await navigator.clipboard.writeText(location.href); button.textContent = L('Copied', 'اتنسخ'); } catch { button.textContent = location.href; }
}

/* The message a phone visitor gets: one button on Android, the Share steps on iPhone. */
function offerApp() {
  const step = ([text, pic]) => `<li><span>${text}</span><mark aria-hidden="true">${pic}</mark></li>`;
  const share = '<svg class="ico" viewBox="0 0 24 24"><path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/></svg>';
  const steps = device === 'iphone' ? [
    [L('Tap Share in Safari. If you do not see it, tap ••• first', 'دوس على زرار المشاركة في Safari. لو مش ظاهر، دوس ••• الأول'), share],
    [L('Choose “Add to Home Screen”', 'اختار «إضافة إلى الشاشة الرئيسية»'), '+'],
    [L('Tap “Add”', 'دوس «إضافة»'), L('Add', 'إضافة')],
  ] : [
    [L('Open the browser menu', 'افتح قايمة المتصفح'), '⋮'],
    [L('Choose “Add to Home screen” or “Install app”', 'اختار «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق»'), '+'],
    [L('Confirm', 'وافق'), '✓'],
  ];
  const list = `<ol>${steps.map(step).join('')}</ol>`;
  const box = document.createElement('aside');
  box.className = 'get-app';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-labelledby', 'get-app-title');
  box.innerHTML = `<header><img src="assets/app-192.png" width="192" height="192" alt=""><div>
      <h2 id="get-app-title">${L('Download the app', 'نزّل الأبلكيشن')}</h2>
      <p>${L('Free, and it works offline.', 'مجاني، وبيشتغل من غير نت.')}</p></div></header>
    <button type="button" class="x" aria-label="${L('Close', 'اقفل')}">×</button>
    <div class="how">${inApp ? `<p class="lead">${L('You are inside another app. Copy the link and open it in Chrome or Safari to install.', 'إنت فاتح من جوه أبلكيشن تاني. انسخ اللينك وافتحه في Chrome أو Safari عشان تسطّب.')}</p><button type="button" class="btn go">${L('Copy link', 'انسخ اللينك')}</button>`
    : device === 'iphone' ? list : `<button type="button" class="btn go">${L('Install the app', 'سطّب الأبلكيشن')}</button>`}</div>
    <button type="button" class="later">${L('Not now', 'مش دلوقتي')}</button>`;
  const outside = e => { if (!box.contains(e.target)) { e.preventDefault(); e.stopPropagation(); close(); } };
  const close = () => {
    box.remove();
    document.removeEventListener('click', outside, true);
    store.set('st-app', String(Date.now()));
  };
  document.addEventListener('click', outside, true);
  box.querySelector('.x').onclick = box.querySelector('.later').onclick = close;
  box.onkeydown = e => { if (e.key === 'Escape') close(); };
  const go = box.querySelector('.go');
  if (go) go.onclick = async () => {
    if (inApp) { copyLink(go); return; }
    if (!installPrompt) { box.querySelector('.how').innerHTML = list; return; }
    const p = installPrompt;
    installPrompt = null;
    await p.prompt();
    close();
  };
  box.tabIndex = -1;
  document.body.append(box);
  box.focus({ preventScroll: true });
}
{
  const seen = store.get('st-app');
  const quiet = seen === 'installed' || Date.now() - Number(seen || 0) < 7 * 864e5; // asks again after a week
  const busy = $('devices') || form || $('lab-pad'); // the install page, the forms and the game
  if (device !== 'computer' && !document.documentElement.classList.contains('app') && !quiet && !busy && !preview) setTimeout(offerApp, 1800);
}
if ($('devices')) {
  const mine = document.querySelector(`[data-device=${device}]`);
  mine.open = true; mine.classList.add('mine');
  $('devices').prepend(mine);
  $('in-app').hidden = !inApp;
  $('copy').onclick = () => copyLink($('copy'));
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

/* ---------- Long pages become tabs on a phone ---------- */
const parts = [...document.querySelectorAll('[data-tab]')];
let partBar;
function showPart(name) {
  parts.forEach(p => p.classList.toggle('off', p.dataset.tab !== name));
  partBar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.name === name));
}
function openHash() {
  const target = location.hash && $(location.hash.slice(1));
  if (!target) return;
  const part = target.closest('[data-tab]');
  if (part) showPart(part.dataset.tab);
  target.scrollIntoView({ block: 'center', inline: 'center' });
}
if (parts.length) {
  const names = new Map(parts.map(p => [p.dataset.tab, p.dataset.tabAr]));
  partBar = document.createElement('div');
  partBar.className = 'parts';
  partBar.setAttribute('role', 'group');
  partBar.innerHTML = [...names].map(([en, ar]) => `<button type="button" data-name="${en}" data-ar="${ar}">${en}</button>`).join('');
  parts[0].before(partBar);
  partBar.onclick = e => { const b = e.target.closest('button'); if (b) showPart(b.dataset.name); };
  showPart(parts[0].dataset.tab);
}
addEventListener('hashchange', openHash);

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
  // On a phone the menu slides sideways: keep the open page's button in view.
  const nav = document.querySelector('.top nav'), here = nav.querySelector('[aria-current]');
  if (here) nav.scrollLeft += here.getBoundingClientRect().left + here.offsetWidth / 2 - innerWidth / 2;
  document.querySelectorAll('.err').forEach(p => { p.textContent = ''; });
  pads.splice(0).forEach(p => p.stop());
  renderStitchLinks(); renderPractice(); renderSigns(); renderDemo(); renderLibrary(); showProgress(); renderPosters(); syncInterest();
  if (steps.length && step === 2) renderReview();
  dispatchEvent(new Event('st-lang'));
}
$('lang').onclick = () => {
  setLang(L('ar', 'en'));
  store.set('st-lang', lang);
};
setLang(document.documentElement.lang); // layout.js has already read the saved choice
document.documentElement.classList.add('ready');
// The stitch pictures are drawn after loading, so go to the linked part once they are in place.
openHash();
loadOffer().catch(() => {}); // offline: the scan is kept for the next visit
}

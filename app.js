{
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
        return `<g class="dot" data-k="${k}" role="button" tabindex="0" aria-label="${L('Dot', 'النقطة')} ${k}">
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

  // Draws character n of a code. `from` is the dot the thread arrives from.
  function draw(code, n, from) {
    const c = code[n], pts = [...code.slice(0, n)].filter(k => k !== '0');
    if (c === '0') {
      if (!n) { const [x, y] = DOTS[code[1]]; return add(knotAt([x, y - 6])); }
      const a = DOTS[pts.at(-1)], b = DOTS[pts[0]];
      return add(line(a, b) + knotAt([a[0] + (b[0] - a[0]) * .82, a[1] + (b[1] - a[1]) * .82]));
    }
    if (pts.length) add(line(DOTS[pts.at(-1)], DOTS[c], pts.length % 2 === 1));
    else if (from) add(line(DOTS[from], DOTS[c]));
  }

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
  q('.show').onclick = async () => {
    const mine = run;
    while (mine === run && i < s.code.length) { advance(); await wait(650); }
  };
  return { load, stop: () => { run++; } };
}

// Which stitches this visitor has finished, remembered on this device only.
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage blocked: nothing is remembered */ } },
};
const done = new Set((store.get('st-done') || '').split(',').filter(id => STITCHES.some(s => s.id === id)));
function showProgress() {
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('got', done.has(b.dataset.id)));
  $('progress').textContent = done.size === STITCHES.length
    ? L('You have done all five stitches.', 'خلّصت الخمس غرز كلهم.')
    : L(`${done.size} of ${STITCHES.length} stitches done`, `خلّصت ${done.size} من ${STITCHES.length} غرز`);
}

let current = STITCHES[0], lab;
function choose(s) {
  current = s;
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === s.id));
  $('info').innerHTML = `<h3>${L(s.en, s.ar)}</h3>${L('', `<p class="en"><bdi>${s.en}</bdi></p>`)}
    <ol>${[...s.code].map((c, i) => `<li><b>${c}</b>${stepText(s, i)}</li>`).join('')}${s.sup ? `<li><b>${s.sup}</b>${L('Repeat to the end without cutting the thread', 'كرر لآخر الجرح من غير ما تقطع الخيط')}</li>` : ''}</ol>
    <dl><dt>${L('Good for', 'بتنفع في')}</dt><dd>${L(...s.use)}</dd><dt>${L('Watch out', 'عيبها')}</dt><dd>${L(...s.con)}</dd></dl>`;
  lab.load(s);
}
function renderPractice() {
  lab?.stop();
  $('tabs').innerHTML = STITCHES.map(s => `<button type="button" data-id="${s.id}">${L(s.en, s.ar)}</button>`).join('');
  lab = makePad($('lab-pad'), {
    onStep: n => document.querySelectorAll('#info li').forEach((li, k) => li.classList.toggle('on', k === n)),
    onDone: s => { done.add(s.id); store.set('st-done', [...done].join(',')); showProgress(); },
  });
  choose(current); showProgress();
}
$('tabs').onclick = e => { const b = e.target.closest('button'); if (b) choose(STITCHES.find(s => s.id === b.dataset.id)); };

/* ---------- 151 house officers: 80 felt under-prepared ---------- */
$('interns').innerHTML = Array.from({ length: 151 }, (_, n) => {
  const open = n < 80, tilt = open ? [-28, 19, -12, 34, -40][n % 5] : 0;
  return `<svg viewBox="0 0 24 24"><path d="M12 1v22" stroke="${open ? '#e7a39e' : '#a9c9d0'}" stroke-width="${open ? 5 : 1.5}"/><path d="M3 12h18" transform="rotate(${tilt} 12 12)" stroke="${open ? '#b3261e' : '#1f7386'}" stroke-width="3.4" stroke-linecap="round"/></svg>`;
}).join('');

/* ---------- Reservation form ---------- */
const form = $('form'), cfg = window.ST_CONFIG;
const preview = !!window.ST_PREVIEW;
if (preview) { $('preview-note').hidden = false; $('send').disabled = true; }

const picked = () => form.elements.interest.value;
function syncInterest() {
  $('qty-box').hidden = picked() === 'course';
  $('send').textContent = {
    starter: L('Order the pack', 'اطلب الشنطة'), refill: L('Order boards', 'اطلب ماكتات'),
    course: L('Register my interest', 'سجّل اهتمامي'), institution: L('Request an offer', 'اطلب عرض'),
  }[picked()];
}
form.addEventListener('change', e => { if (e.target.name === 'interest') syncInterest(); });
document.querySelectorAll('[data-pick]').forEach(a => a.addEventListener('click', () => {
  form.elements.interest.value = a.dataset.pick; syncInterest();
}));

const latin = v => v.replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 1776);
const cleanPhone = v => latin(v).replace(/\D/g, '').replace(/^(00)?20(?=1)/, '0');

function check(row) {
  const errors = {
    name: row.full_name.length < 2 && L('Enter your name.', 'اكتب اسمك.'),
    phone: !/^01[0125]\d{8}$/.test(row.phone) && L('Enter an 11-digit Egyptian mobile number starting with 010, 011, 012 or 015.', 'اكتب رقم موبايل مصري من 11 رقم، يبدأ بـ 010 أو 011 أو 012 أو 015.'),
    field: !row.field && L('Choose your field.', 'اختار مجالك.'),
    qty: !(Number.isInteger(row.quantity) && row.quantity >= 1 && row.quantity <= 5000) && L('Enter a number from 1 to 5000.', 'اكتب عدد من 1 لـ 5000.'),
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

form.addEventListener('submit', async e => {
  e.preventDefault();
  if (preview || $('send').disabled) return;
  const interest = picked();
  const row = {
    full_name: $('name').value.trim(), phone: cleanPhone($('phone').value), field: $('field').value,
    organization: $('org').value.trim() || null, interest,
    quantity: interest === 'course' ? 1 : Number(latin($('qty').value)), consent: $('consent').checked,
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
    $('done-text').textContent = L(`Thank you, ${row.full_name}. We will call you on ${row.phone}.`, `سجّلنا طلبك يا ${row.full_name}. هنكلمك على ${row.phone}.`);
    form.reset(); syncInterest();
    form.hidden = true; $('done').hidden = false; $('done').focus();
  } catch {
    $('status').textContent = L('Your order was not saved. Check your connection and try again. Your details are still here.', 'الطلب ماتسجلش. اتأكد من النت ودوس تاني، بياناتك لسه مكتوبة.');
    syncInterest();
  }
  $('send').disabled = false;
});
$('again').onclick = () => { $('done').hidden = true; form.hidden = false; $('name').focus(); };

/* ---------- Installable app ---------- */
const isApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
document.documentElement.classList.toggle('app', isApp);
let installPrompt = null;
function showInstall() {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  $('install-btn').hidden = !installPrompt;
  $('install-text').textContent = preview
    ? L('On the live site you can install this as an app that works offline.', 'على اللينك الرسمي هتقدر تسطّبها كأبلكيشن يشتغل من غير نت.')
    : installPrompt ? L('Practise the five stitches any time, even offline.', 'اتمرّن على الخمس غرز في أي وقت، حتى من غير نت.')
    : ios ? L('In Safari, tap Share, then “Add to Home Screen”. It works offline too.', 'من Safari دوس Share، وبعدين Add to Home Screen. وبيشتغل من غير نت كمان.')
    : L('Open your browser menu and choose “Install app” or “Add to Home screen”. It works offline too.', 'افتح قايمة المتصفح واختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية». وبيشتغل من غير نت كمان.');
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; showInstall(); });
addEventListener('appinstalled', () => { $('install').hidden = true; });
$('install-btn').onclick = async () => {
  const p = installPrompt;
  installPrompt = null;
  await p.prompt();
  showInstall();
};
if ('serviceWorker' in navigator && !preview) {
  navigator.serviceWorker.register('sw.js').catch(() => { /* the site still works, just not offline */ });
}
if (isApp) {
  const links = [...document.querySelectorAll('.tabbar a')];
  const seen = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) links.forEach(a => a.toggleAttribute('aria-current', a.hash === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50%' });
  links.forEach(a => seen.observe(document.querySelector(a.hash)));
}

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
  renderPractice(); syncInterest(); showInstall();
}
$('lang').onclick = () => {
  setLang(L('ar', 'en'));
  store.set('st-lang', lang);
};
setLang(store.get('st-lang') === 'ar' ? 'ar' : 'en');
if (isApp && location.hash) $(location.hash.slice(1))?.scrollIntoView();
}

// The header, footer and app bar shared by every page. Runs right after the empty <header>,
// so the page never shows without its menu.
{
  const html = document.documentElement;
  let saved;
  try { saved = localStorage.getItem('st-lang'); } catch { /* storage blocked: start in English */ }
  if ((saved || navigator.language.slice(0, 2)) === 'ar') { html.lang = 'ar'; html.dir = 'rtl'; }
  html.classList.toggle('app', matchMedia('(display-mode: standalone)').matches || navigator.standalone === true);

  const PAGES = [
    ['./', 'Home', 'الرئيسية', 'M4 11l8-7 8 7v9h-5v-6H9v6H4z'],
    ['product.html', 'Our product', 'الشنطة', 'M4 8h16v12H4zM8 8V4h8v4'],
    ['how-to-use.html', 'How to use', 'طريقة الاستخدام'],
    ['videos.html', 'Videos', 'الفيديوهات'],
    ['patterns.html', 'Suture patterns', 'الغرز', 'M12 3v18M5 8h14M5 16h14'],
    ['universities.html', 'For universities', 'للجامعات'],
    ['faq.html', 'FAQ', 'أسئلة', 'M8.5 9a3.5 3.5 0 1 1 5 3.2c-1 .5-1.5 1.2-1.5 2.3M12 18.5v.5'],
    ['contact.html', 'Contact us', 'تواصل معانا'],
  ];
  const ORDER = ['order.html', 'Order', 'اطلب', 'M3 4h3l2.5 11h9L20 7H7M10 19v1M16.5 19v1'];
  const file = location.pathname.split('/').pop().replace(/\.html$/, '');
  const here = { '': './', index: './', stitch: 'patterns.html' }[file] || `${file}.html`;
  const link = ([href, en, ar]) => `<a href="${href}" ${href === here ? 'aria-current="page"' : ''} data-ar="${ar}">${en}</a>`;
  const icon = d => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

  document.querySelector('header.top').innerHTML = `
    <a class="logo" href="./" dir="ltr">Suture <b>Trainer</b></a>
    <nav id="menu" aria-label="Main">${PAGES.map(link).join('')}</nav>
    <button type="button" class="lang" id="lang" lang="ar">عربي</button>
    <a class="btn small" href="order.html">${icon(ORDER[3])}<span data-ar="اطلب دلوقتي">Order now</span></a>
    <button type="button" class="menu-btn" id="menu-btn" aria-expanded="false" aria-controls="menu">${icon('M4 7h16M4 12h16M4 17h16')}<span class="hide" data-ar="القايمة">Menu</span></button>`;

  // app.js puts these in place once the rest of the page exists.
  window.ST_LAYOUT = {
    footer: `<div class="wrap">
      <a href="./"><img src="assets/wordmark-white.png" width="748" height="296" alt="Suture Trainer"></a>
      <nav aria-label="Footer">${[...PAGES, ORDER].map(link).join('')}<a href="install.html" data-ar="سطّب الأبلكيشن">Install the app</a></nav>
      <ul class="reach"></ul>
      <p class="legal" data-ar="للتعليم والتدريب فقط، مش للاستخدام على مرضى.<br>مشروع تخرج MBA في ESLSCA.">For education and training only. Not for use on patients.<br>An MBA graduation project at ESLSCA.</p>
    </div>`,
    tabbar: [PAGES[0], ['patterns.html', 'Practice', 'اتمرّن', PAGES[4][3]], ['product.html', 'Pack', 'الشنطة', PAGES[1][3]], ORDER, PAGES[6]]
      .map(([href, en, ar, d]) => `<a href="${href}" ${href === here ? 'aria-current="page"' : ''}>${icon(d)}<span data-ar="${ar}">${en}</span></a>`).join(''),
  };
}

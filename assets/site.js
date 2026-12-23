{
  const root = document.documentElement;
  const $ = (id) => document.getElementById(id);
  const $$ = (sel, from = document) => [...from.querySelectorAll(sel)];
  const clamp = (n) => Math.min(1, Math.max(0, n));
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  // Sections rise into place once, the first time they are seen.
  const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    seen.unobserve(e.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach((el) => seen.observe(el));

  // App recordings. They play only on screen, and the visitor's own Pause always wins.
  // The first waits until the page has settled, so it never slows the page down.
  const settled = new Promise((done) => {
    const after = () => setTimeout(done, 1500);
    if (document.readyState === 'complete') after();
    else addEventListener('load', after, { once: true });
  });
  $$('.clip').forEach((phone) => {
    const video = phone.querySelector('video');
    const button = phone.closest('figure, article').querySelector('.clip-btn');
    const once = 'once' in phone.dataset;
    let wanted = !calm.matches && !navigator.connection?.saveData;
    let visible = false;
    const label = () => {
      button.textContent = !video.paused ? 'Pause' : video.ended ? 'Play again' : 'Play';
      button.setAttribute('aria-label', `${button.textContent} the app recording`);
    };
    const sync = () => {
      if (wanted && visible) video.play().catch(() => {});
      else video.pause();
    };
    video.addEventListener('playing', () => phone.classList.add('playing'));
    ['play', 'pause', 'ended'].forEach((type) => video.addEventListener(type, label));
    if (once) video.addEventListener('ended', () => { wanted = false; });
    button.addEventListener('click', () => { 
      wanted = video.paused;
      visible = true;
      sync();
      // The button can sit above a recording that is still below the fold: bring it into view.
      const box = (phone.closest('.crop') || phone).getBoundingClientRect();
      if (wanted && (box.top > innerHeight * 0.6 || box.bottom < innerHeight * 0.4)) scrollBy({ top: box.top + box.height / 2 - innerHeight / 2 });
    });
    calm.addEventListener('change', () => { wanted = !calm.matches; sync(); });
    settled.then(() => new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }, { threshold: 0.35 }).observe(phone));
    button.hidden = false;
    label();
  });

  // The story: one phone stays put for a screen and a half while its screen changes.
  const story = $('story');
  const track = $('track');
  const beats = $$('li', track);
  const nav = $('nav');
  const trio = $('trio');
  // Decided once per width: a phone's address bar changes the height mid-scroll, and that must not move the page.
  let width = 0;
  const pin = () => {
    width = innerWidth;
    // Shorter windows than these can't show a whole step, so they get the three phones instead.
    const room = innerWidth > 940 ? 580 : innerWidth > 600 ? 760 : 600;
    story.classList.toggle('pinned', !calm.matches && innerHeight >= room);
    draw();
  };
  const draw = () => {
    nav.classList.toggle('scrolled', scrollY > 12);
    if (calm.matches) return;
    if (scrollY < innerHeight) trio.style.setProperty('--y', (scrollY / innerHeight).toFixed(3));
    if (!story.classList.contains('pinned')) return;
    const box = track.getBoundingClientRect();
    const p = clamp(-box.top / (box.height - innerHeight));
    const now = Math.min(2, Math.floor(p * 3));
    track.style.setProperty('--p', p.toFixed(3));
    beats.forEach((li, i) => {
      li.classList.toggle('on', i === now);
      li.classList.toggle('done', i < now);
    });
  };
  let queued = false;
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; draw(); });
  };
  addEventListener('scroll', queue, { passive: true });
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');
  addEventListener('resize', () => (innerWidth === width && !mouse.matches ? queue() : pin()));
  addEventListener('beforeprint', () => story.classList.remove('pinned'));
  addEventListener('afterprint', pin);
  calm.addEventListener('change', pin);
  pin();

  // The booking form writes an email for the visitor to send themselves.
  const form = $('book');
  const note = $('book-note');
  const copy = $('copy');
  const message = () => {
    const { name, email, help } = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
    return `Hi Venkata,\n\nI'd like to ask about a coaching session.\n\nWhat I'd like to work on:\n${help}\n\nThanks,\n${name}\n${email}`;
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    location.href = `mailto:venkatareddy.mukku@gmail.com?subject=${encodeURIComponent('Coaching session')}&body=${encodeURIComponent(message().replace(/\r?\n/g, '\r\n'))}`;
    note.textContent = 'Your email app should open with the message ready to send. If it doesn’t, copy the message and email it to the address below.';
    copy.hidden = false;
  });
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(message());
      note.textContent = 'Copied. Paste it into an email to venkatareddy.mukku@gmail.com.';
    } catch {
      note.textContent = 'Your browser didn’t allow copying. Please write to the address below.';
    }
  });
}

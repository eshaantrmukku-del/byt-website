{
  const root = document.documentElement;
  const $ = (id) => document.getElementById(id);
  const $$ = (sel, from = document) => [...from.querySelectorAll(sel)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const KEY = 'byt-words';

  clearTimeout(window.plain);
  root.classList.add('js');

  // Small element maker. Text only ever goes in as text, never as HTML.
  const el = (tag, props = {}, ...kids) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...kids);
    return node;
  };

  // Words carried to Venkat's page live in this tab only, and only if the visitor asks for it.
  const store = {
    put(words) { try { sessionStorage.setItem(KEY, JSON.stringify(words)); } catch { /* storage is off: the note starts empty */ } },
    take() {
      try {
        const words = JSON.parse(sessionStorage.getItem(KEY));
        sessionStorage.removeItem(KEY);
        return Array.isArray(words) ? words.filter((w) => typeof w?.label === 'string' && typeof w?.text === 'string') : [];
      } catch { return []; }
    },
  };

  // Header: marigold over the hero, paper once the hero has gone.
  const header = $('header');
  const hero = document.querySelector('.hero');
  if (hero) new IntersectionObserver(([e]) => header.classList.toggle('on-gold', e.isIntersecting), { rootMargin: '-60px 0px 0px' }).observe(hero);
  const menu = document.querySelector('.menu');
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.open = false; });
  document.addEventListener('click', (e) => { if (!menu.contains(e.target)) menu.open = false; });
  menu.addEventListener('focusout', (e) => { if (e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false; });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !menu.open) return;
    menu.open = false;
    menu.querySelector('summary').focus();
  });

  /* The question box. Two questions, written in advance. */
  const ask = $('ask');
  if (ask) {
    const live = ask.querySelector('.live');
    const [said, question, answer, leadIn, chips] = ['said', 'ask-q', 'answer', 'lead-in', 'chips'].map($);
    const steps = [
      { label: 'I keep putting off', said: 'I keep putting off ', leadIn: 'I keep putting off…', examples: $$('button', chips).map((b) => b.textContent) },
      { label: 'It’s important to me because', said: 'Because ', question: 'What’s important to you about that?', leadIn: 'Because…', examples: ['I’d be proud of it', 'it would open doors', 'someone’s counting on me', 'I’d stop thinking about it'] },
      { label: 'What’s in the way:', said: 'Honestly, ', question: 'What’s really in the way?', leadIn: 'Honestly…', examples: ['I’m scared they’ll say no', 'I don’t know where to start', 'I’m waiting for the right time', 'I don’t want to let anyone down'] },
    ];
    // Typing stays off until the app's own risk word check is on the page (assets/risk-words.js, see README).
    const atRisk = window.mentionsCrisis;
    const typing = typeof atRisk === 'function';
    let step = 0;
    let words = [];
    store.take();

    // The buttons change under the visitor's finger, so a quick second tap must not press the new one.
    let ready = 0;
    const settle = () => { ready = performance.now() + 450; };
    ask.addEventListener('click', (e) => {
      if (e.detail === 0 || performance.now() >= ready) return;
      e.preventDefault();
      e.stopPropagation();
    }, true);

    const appear = (...nodes) => nodes.forEach((n) => {
      n.classList.remove('new');
      void n.offsetWidth;
      n.classList.add('new');
    });

    const showHelp = () => {
      settle();
      words = [];
      store.take();
      root.classList.add('helping');
      const heading = el('h2', { textContent: 'Please talk to someone now.', tabIndex: -1 });
      live.hidden = true;
      ask.append(el('div', { className: 'help' },
        heading,
        el('p', { textContent: 'It sounds as if you may be going through something serious. If you’re in danger, or you might hurt yourself, call 999.' }),
        el('div', { className: 'numbers' },
          el('a', { href: 'tel:999', textContent: 'Emergency: 999' }),
          el('a', { href: 'tel:116123', textContent: 'Samaritans: 116\u00a0123' })),
        el('p', { textContent: 'Samaritans is free to call from any phone in the UK, day or night. Outside the UK, call your local emergency number.' }),
        el('p', { textContent: 'Nothing you typed has been sent or kept.' }),
        el('button', { type: 'button', className: 'again', textContent: 'Go back to the page', onclick: restart })));
      heading.focus({ preventScroll: true });
      ask.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    };

    const finish = () => {
      question.hidden = answer.hidden = true;
      const stays = el('p', { className: 'stays', textContent: 'BYT coaches by asking, and the answer stays yours.', tabIndex: -1 });
      const join = el('a', { className: 'btn', href: '#access', textContent: 'Join the Android beta' });
      join.dataset.join = '';
      const venkat = el('button', { type: 'button', className: 'btn', textContent: 'Take this to Venkat', onclick: () => { store.put(words); location.assign('venkata/#book'); } });
      $('go').hidden = true;
      chips.className = 'ends-wrap';
      chips.removeAttribute('role');
      chips.removeAttribute('aria-label');
      chips.replaceChildren(stays, el('div', { className: 'ends' }, join, venkat, el('button', { type: 'button', className: 'again', textContent: 'Start again', onclick: restart })));
      stays.focus({ preventScroll: true });
      ask.scrollIntoView({ block: 'nearest' });
    };

    const show = () => {
      const { question: q, leadIn: start, examples } = steps[step];
      question.hidden = !q;
      question.textContent = q || '';
      leadIn.textContent = start;
      chips.replaceChildren(...examples.map((textContent) => el('button', { type: 'button', textContent })));
      if (q) chips.append(el('button', { type: 'button', className: 'quiet', textContent: 'Skip' }));
      if (typing) $('line').setAttribute('aria-label', q || 'I keep putting off');
    };

    // Every answer passes through here, and the check comes before anything else happens.
    const submit = (raw) => {
      settle();
      const text = raw.trim().replace(/\s+/g, ' ').slice(0, 160);
      if (typing && text && atRisk(text, `${steps[step].label} ${text}`, words.map((w) => w.text).concat(text).join(' '))) { showHelp(); return; }
      if (!text && step === 0) return;
      if (text) {
        words.push({ label: steps[step].label, text });
        $$('.new', said).forEach((n) => n.classList.remove('new'));
        said.append(el('p', { className: 'said-line new' }, steps[step].said, el('mark', { textContent: text })));
      }
      step += 1;
      if (step === steps.length) { finish(); appear(chips); return; }
      show();
      appear(question, answer, chips);
      question.focus({ preventScroll: true });
      ask.scrollIntoView({ block: 'nearest' });
    };

    const restart = () => {
      settle();
      store.take();
      ask.querySelector('.help')?.remove();
      live.hidden = false;
      root.classList.remove('helping');
      words = [];
      step = 0;
      said.replaceChildren();
      answer.hidden = false;
      $('go').hidden = false;
      chips.className = 'chips';
      chips.setAttribute('role', 'group');
      chips.setAttribute('aria-label', 'Tap an example');
      if (typing) $('line').value = '';
      show();
      chips.querySelector('button').focus({ preventScroll: true });
      ask.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    };

    chips.addEventListener('click', (e) => {
      const chip = e.target.closest('.chips button');
      if (chip) submit(chip.className === 'quiet' ? '' : chip.textContent);
    });

    if (typing) {
      ask.classList.add('with-typing');
      const input = el('input', { id: 'line', className: 'line-input', type: 'text', maxLength: 160, autocomplete: 'off', enterKeyHint: 'next' });
      const form = el('form', { className: 'line-form' }, input, el('button', { type: 'submit', className: 'btn small', textContent: 'Next' }));
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const { value } = input;
        if (!value.trim()) { input.focus(); return; }
        input.value = '';
        submit(value);
      });
      answer.append(form);
      // With the phone keyboard open, keep the question and the line in view.
      const keep = () => {
        if (document.activeElement !== input || !window.visualViewport) return;
        const view = window.visualViewport;
        const from = (question.hidden ? answer : question).getBoundingClientRect().top;
        const to = form.getBoundingClientRect().bottom;
        if (to > view.offsetTop + view.height - 12 || from < view.offsetTop + 64) scrollBy({ top: from - view.offsetTop - 72, behavior: 'instant' });
      };
      window.visualViewport?.addEventListener('resize', keep);
      input.addEventListener('focus', () => setTimeout(keep, 350));
      show();
    }
  }

  /* Join: the same panel as the bottom of the page, brought to where the visitor is. */
  const sheet = $('sheet');
  const joinIn = document.querySelector('#access .join-in');
  if (sheet?.showModal && joinIn) {
    let opened = 0;
    sheet.append(joinIn.cloneNode(true));
    document.addEventListener('click', (e) => {
      const button = e.target.closest('[data-join]');
      if (!button || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      menu.open = false;
      opened = performance.now();
      sheet.showModal();
      sheet.scrollTop = 0;
    });
    sheet.querySelector('.close').addEventListener('click', () => sheet.close());
    sheet.addEventListener('click', (e) => {
      const { top, left, right } = sheet.getBoundingClientRect();
      if (e.target === sheet && performance.now() - opened > 400 && (e.clientY < top || e.clientX < left || e.clientX > right)) sheet.close();
    });
  }

  const copy = async (text, note, done) => {
    try {
      await navigator.clipboard.writeText(text);
      note.textContent = done;
    } catch {
      note.textContent = 'Your browser didn’t allow copying. You can select the text and copy it yourself.';
    }
  };
  $$('.mail').forEach((panel) => {
    const note = panel.querySelector('.note');
    const { to } = panel.dataset;
    panel.addEventListener('click', (e) => {
      const what = e.target.closest('[data-copy]')?.dataset.copy;
      if (what === 'message') copy(panel.querySelector('.msg').textContent.trim(), note, `Message copied. Paste it into an email to ${to}. Nothing is sent until you press send.`);
      if (what === 'address') copy(to, note, `Address copied: ${to}`);
    });
  });

  /* Venkat's page: the visitor writes a note, and sends it themselves. */
  const form = $('note-form');
  if (form) {
    const to = 'venkatareddy.mukku@gmail.com';
    const { who, help } = form.elements;
    const note = $('form-note');
    let picked = '';
    const words = store.take();
    if (words.length) {
      help.value = words.map((w) => `${w.label} ${w.text}`).join('\n');
      $('from-home').hidden = false;
    }
    document.addEventListener('click', (e) => {
      const pick = e.target.closest('[data-pick]');
      if (!pick) return;
      const line = `I’d like to work on ${pick.dataset.pick}.`;
      // Never overwrite what the visitor wrote: a choice replaces an earlier choice, or goes underneath.
      const own = (picked && help.value.trimEnd().endsWith(picked) ? help.value.trimEnd().slice(0, -picked.length) : help.value).trimEnd();
      help.value = own ? `${own}\n${line}` : line;
      picked = line;
      setTimeout(() => {
        help.focus({ preventScroll: true });
        const { top, bottom } = help.getBoundingClientRect();
        if (top < 0 || bottom > innerHeight) help.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      }, calm.matches ? 0 : 600);
    });
    const message = () => `Hi Venkat,\n\nI’d like to ask about coaching with you.\n\n${help.value.trim()}\n\nThanks,\n${who.value.trim()}`;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      location.href = `mailto:${to}?subject=${encodeURIComponent('Coaching')}&body=${encodeURIComponent(message().replace(/\r?\n/g, '\r\n'))}`;
      note.textContent = `Your email app should open with your note in it. Nothing is sent until you press send. If nothing opens, copy your note and email it to ${to}.`;
    });
    form.addEventListener('click', (e) => {
      const what = e.target.closest('[data-copy]')?.dataset.copy;
      if (what === 'message' && form.reportValidity()) copy(message(), note, `Note copied. Paste it into an email to ${to}. Nothing is sent until you press send.`);
      if (what === 'address') copy(to, note, `Address copied: ${to}`);
    });
    // The bar waits until the three choices have gone, and steps aside for the form.
    const seen = new Set();
    const watch = new IntersectionObserver((entries) => {
      entries.forEach((e) => seen[e.isIntersecting ? 'add' : 'delete'](e.target));
      $('bar').classList.toggle('away', seen.size > 0);
    });
    [document.querySelector('.picks'), $('book')].forEach((part) => watch.observe(part));
  }

  /* The app recording plays only on screen, muted, and the visitor's Pause always wins. */
  $$('.clip').forEach((box) => {
    const video = box.querySelector('video');
    const button = box.querySelector('.clip-btn');
    let wanted = !calm.matches && !navigator.connection?.saveData;
    let visible = false;
    const label = () => {
      button.classList.toggle('play', video.paused);
      button.setAttribute('aria-label', `${video.paused ? 'Play' : 'Pause'} the ${button.dataset.of}`);
      button.title = video.paused ? 'Play' : 'Pause';
    };
    const sync = () => (wanted && visible ? video.play().catch(() => {}) : video.pause());
    video.addEventListener('playing', () => box.classList.add('playing'));
    ['play', 'pause'].forEach((type) => video.addEventListener(type, label));
    video.addEventListener('error', () => { button.hidden = true; });
    button.addEventListener('click', () => { wanted = video.paused; visible = true; sync(); });
    calm.addEventListener('change', () => { wanted = !calm.matches; sync(); });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }, { threshold: 0.35 }).observe(box);
    button.hidden = false;
    label();
  });
}

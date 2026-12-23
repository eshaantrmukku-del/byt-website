{
  // Steps in the hero: the ones already built, then the ones still to come.
  const NS = 'http://www.w3.org/2000/svg';
  const steps = document.getElementById('steps');
  const add = (attrs) => {
    const r = document.createElementNS(NS, 'rect');
    for (const k in attrs) r.setAttribute(k, attrs[k]);
    steps.append(r);
  };
  const W = 56;
  for (let i = 0; i < 9; i++) {
    const x = 712 + i * W, y = 862 - i * 32;
    add({ x, y, width: W + 1, height: 900 - y, fill: 'url(#stair)' });
    add({ x, y, width: W + 1, height: 6, fill: '#ffd9a3' });
  }
  for (let i = 9; i < 13; i++) {
    add({ x: 712 + i * W + 5, y: 862 - i * 32, width: W - 9, height: 26, rx: 3, fill: 'none', stroke: '#1c50d8', 'stroke-width': 3, 'stroke-dasharray': '7 7', opacity: 1 - (i - 9) * 0.2 });
  }

  // Three questions that become a booking message. Nothing leaves the page until it's sent.
  const EMAIL = 'venkatareddy.mukku@gmail.com';
  const FIRST = {
    Business: 'What would you love your business to look like a year from now?',
    Career: 'What would your work look like if it really fitted you?',
    Leadership: 'What do you want people to say about being led by you?',
    'Something else': 'What do you keep coming back to?',
  };
  const panel = document.getElementById('panel');
  const state = { step: 0, topic: '', answers: ['', '', ''], name: '', times: '' };
  const questions = () => [FIRST[state.topic], 'What’s important to you about that?', 'What’s in the way right now?'];

  const el = (tag, props = {}, ...kids) => {
    const n = Object.assign(document.createElement(tag), props);
    n.append(...kids);
    return n;
  };
  const button = (text, className, onclick) => el('button', { type: 'button', className, onclick }, text);

  const letter = () => {
    const lines = ['Hi Venkata,', '', `I'd like to book a coaching session. Topic: ${state.topic.toLowerCase()}.`, ''];
    questions().forEach((q, i) => {
      const a = state.answers[i].trim();
      if (a) lines.push(q, a, '');
    });
    if (state.times.trim()) lines.push(`Days and times that suit me: ${state.times.trim()}`, '');
    lines.push('Thanks,', state.name.trim());
    return lines.join('\n').trim();
  };

  const go = (step) => {
    state.step = step;
    render(true);
  };

  const render = (moved) => {
    const heading = el('h3', { tabIndex: -1 });
    const bar = el('div', { className: 'progress' });
    bar.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 5; i++) bar.append(el('i', { className: i <= state.step ? 'on' : '' }));
    const out = [bar, heading];

    if (state.step === 0) {
      heading.textContent = 'What would you like to work on?';
      const choices = el('div', { className: 'choices' });
      for (const topic in FIRST) {
        const b = button(topic, '', () => { state.topic = topic; go(1); });
        b.setAttribute('aria-pressed', state.topic === topic);
        choices.append(b);
      }
      out.push(choices);
    } else if (state.step < 4) {
      const i = state.step - 1;
      heading.textContent = questions()[i];
      heading.id = 'question';
      const box = el('textarea', { id: 'answer', maxLength: 500, value: state.answers[i], placeholder: 'Take your time. A few words is fine.', oninput: () => { state.answers[i] = box.value; } });
      box.setAttribute('aria-labelledby', 'question');
      box.style.marginTop = '24px';
      out.push(box, el('div', { className: 'row' }, button('Continue', 'btn', () => go(state.step + 1)), button('Back', 'plain', () => go(state.step - 1))));
    } else {
      heading.textContent = 'Here’s your message.';
      const text = el('textarea', { id: 'letter', className: 'letter' });
      let edited = false;
      text.oninput = () => { edited = true; };
      const refresh = () => { if (!edited) text.value = letter(); };
      const name = el('input', { id: 'name', autocomplete: 'given-name', maxLength: 80, value: state.name, oninput: () => { state.name = name.value; refresh(); } });
      const times = el('input', { id: 'times', maxLength: 160, value: state.times, placeholder: 'Weekday evenings', oninput: () => { state.times = times.value; refresh(); } });
      refresh();
      const status = el('p', { className: 'status' });
      status.setAttribute('role', 'status');
      const send = el('a', { className: 'btn', href: `mailto:${EMAIL}` }, 'Open in my email');
      send.onclick = () => {
        send.href = `mailto:${EMAIL}?subject=${encodeURIComponent('Booking a coaching session')}&body=${encodeURIComponent(text.value.replace(/\n/g, '\r\n'))}`;
        status.textContent = `Press send in your email app. If nothing opened, copy the message and send it to ${EMAIL}.`;
      };
      const copy = button('Copy message', 'plain', async () => {
        try {
          await navigator.clipboard.writeText(text.value);
          status.textContent = `Copied. Paste it into an email to ${EMAIL}.`;
        } catch {
          text.select();
          status.textContent = `Your browser blocked copying. The message is selected, so you can copy it and send it to ${EMAIL}.`;
        }
      });
      out.push(
        el('p', {}, 'Change anything you like, then send it from your own email.'),
        el('div', { className: 'pair' }, el('label', {}, 'Your name', name), el('label', {}, 'When suits you?', times)),
        el('label', {}, 'Message', text),
        el('div', { className: 'row' }, send, copy, button('Back', 'plain', () => go(3))),
        status
      );
    }
    panel.replaceChildren(...out);
    if (moved) heading.focus({ preventScroll: true });
    if (moved && panel.getBoundingClientRect().top < 0) panel.scrollIntoView({ block: 'start' });
  };
  render(false);

  // "Work on your career" and friends skip straight to that topic's first question.
  document.querySelectorAll('[data-topic]').forEach((a) => {
    a.addEventListener('click', () => {
      state.topic = a.dataset.topic;
      state.step = 1;
      render(false);
    });
  });
}

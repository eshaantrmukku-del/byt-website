{
  const root = document.documentElement;
  const $ = (id) => document.getElementById(id);
  const $$ = (sel, from = document) => [...from.querySelectorAll(sel)];
  const clamp = (n) => Math.min(1, Math.max(0, n));
  const ease = (n) => { n = clamp(n); return n * n * (3 - 2 * n); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const tall = matchMedia('(min-height: 600px)');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');
  const moving = () => root.classList.contains('move');

  clearTimeout(window.plain);
  // Arrived late: the page is already showing, so keep it still and bring the form back.
  const late = !root.classList.contains('js');
  root.classList.add('js');
  // Someone who began on the still page keeps it, since its headings were never cut up to move.
  const began = moving();

  // Cut headings into letters or words, so each can arrive on its own.
  const cut = (el, letters) => {
    if (letters) el.setAttribute('aria-label', el.textContent);
    const texts = [];
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) texts.push(walk.currentNode);
    let i = 0;
    texts.forEach((text) => {
      const glow = text.parentElement.closest('.glow');
      const out = document.createDocumentFragment();
      text.data.split(/(\s+)/).forEach((word) => {
        if (!word.trim()) { out.append(word); return; }
        const box = document.createElement('span');
        if (!letters) { box.className = 'wd'; box.style.setProperty('--i', i++); box.textContent = word; out.append(box); return; }
        box.style.cssText = 'display:inline-block;white-space:nowrap';
        box.setAttribute('aria-hidden', 'true');
        [...word].forEach((c, n) => {
          const ch = document.createElement('span');
          ch.className = 'ch';
          ch.style.setProperty('--i', i++);
          // A gradient can't be clipped to moving letters, so each letter takes its own shade of it.
          if (glow) ch.style.color = `color-mix(in srgb, var(--g2) ${Math.round((n / (word.length - 1)) * 100)}%, var(--g1))`;
          ch.textContent = c;
          box.append(ch);
        });
        out.append(box);
      });
      if (glow) glow.classList.remove('glow');
      text.replaceWith(out);
    });
    return i;
  };
  // Letters set one by one lose their kerning (the 'To' in 'Tomorrow' drifts apart), so put it back.
  const kern = () => {
    const pen = document.createElement('canvas').getContext('2d');
    $$('[data-letters] .ch + .ch').forEach((ch) => {
      const a = ch.previousSibling.textContent;
      const b = ch.textContent;
      const { fontWeight, fontFamily } = getComputedStyle(ch);
      pen.font = `${fontWeight} 100px ${fontFamily}`;
      const wide = (t) => pen.measureText(t).width;
      ch.style.marginLeft = `${((wide(a + b) - wide(a) - wide(b)) / 100).toFixed(4)}em`;
    });
  };
  const lead = document.querySelector('.advice [data-words]');
  const asked = $$('.feature [data-words]');
  let words = 0;
  if (moving()) {
    $$('[data-letters]').forEach((el) => { cut(el, true); el.classList.add('cut'); });
    $$('main h2:not([data-letters])').filter((el) => !el.closest('form')).forEach((el) => { cut(el); el.classList.add('cut'); });
    if (lead) words = cut(lead);
    asked.forEach((el) => { cut(el); el.classList.add('cut'); });
    $$('.bring li, .proof dl > div').forEach((el) => { el.classList.add('reveal'); el.style.setProperty('--i', [...el.parentElement.children].indexOf(el)); });
    $$('.card').forEach((card) => $$('.me, .them', card).forEach((el, i) => el.style.setProperty('--at', i + 1)));
  }

  // Everything that waits to be seen gets one entrance.
  const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    seen.unobserve(e.target);
  }), { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
  $$('.reveal, .cut, .notes').forEach((el) => { if (!asked.includes(el)) seen.observe(el); });
  // The privacy promises light up as each one reaches the middle of the window, and stay lit.
  const lit = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('lit');
    lit.unobserve(e.target);
  }), { rootMargin: '0px 0px -30% 0px' });
  $$('.private li').forEach((li) => lit.observe(li));

  // App recordings. They play only on screen, and the visitor's own Pause always wins.
  // The first waits until the page has settled, so it never slows the page down.
  const settled = new Promise((done) => {
    const after = () => setTimeout(done, 1500);
    if (document.readyState === 'complete') after();
    else addEventListener('load', after, { once: true });
  });
  let ready = false;
  settled.then(() => { ready = true; last = {}; wake(); });
  let stand = () => {};
  let speak = () => {};
  const heroHeld = () => moving() && tall.matches;
  $$('.clip').forEach((phone) => {
    const video = phone.querySelector('video');
    const button = phone.closest('figure, article').querySelector('.clip-btn');
    const once = 'once' in phone.dataset;
    let wanted = !calm.matches && !navigator.connection?.saveData;
    let visible = false;
    const label = () => {
      button.textContent = !video.paused ? 'Pause' : video.ended ? 'Play again' : 'Play';
      button.setAttribute('aria-label', `${button.textContent}: ${button.dataset.of}`);
    };
    const sync = () => {
      if (wanted && visible) video.play().catch(() => {});
      else video.pause();
    };
    video.addEventListener('playing', () => phone.classList.add('playing'));
    ['play', 'pause', 'ended'].forEach((type) => video.addEventListener(type, label));
    // If the recording can't load, the still picture stays and the button goes.
    video.addEventListener('error', () => { button.hidden = true; });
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
    settled.then(() => new IntersectionObserver(([e]) => { if (once && heroHeld()) return; visible = e.isIntersecting; sync(); }, { threshold: 0.35 }).observe(phone));
    // In the opening scene the chat waits until the phone is standing up.
    if (once) video.addEventListener('timeupdate', () => speak());
    if (once) stand = (up) => { if (heroHeld()) { visible = up && ready; sync(); } };
    button.hidden = false;
    label();
  });

  // Where the app has a title bar, lay a second copy of it over the scrolling screen.
  if (moving()) ['chat', 'checkin-note', 'checkin'].forEach((name) => {
    const img = document.querySelector(`.roll img[src$="/${name}.webp"]`);
    if (!img) return;
    const top = document.createElement('div');
    top.className = 'top';
    const copy = img.cloneNode();
    copy.alt = '';
    top.append(copy);
    img.closest('.screen').append(top);
  });

  /* The scenes. Scroll sets where each one should be, and one loop glides them there. */
  const nav = $('nav');
  const hero = $('top');
  const trio = $('trio');
  const advice = $('difference');
  const story = $('story');
  const track = $('track');
  const beats = track ? $$('li', track) : [];
  const asks = document.querySelector('.asks');
  const questions = asks ? $$('p', asks) : [];
  const shots = beats.map((li) => li.querySelector('.phone'));
  const deck = $('deck');
  const cards = deck ? $$('.feature', deck) : [];
  const rolls = cards.map((c) => c.querySelector('.roll'));
  const violet = document.querySelector('.venkata');
  const footer = document.querySelector('footer');
  const end = $('access');
  const copyBox = document.querySelector('.hero-copy');
  const solo = document.body.classList.contains('solo');

  const tips = $$('.tips li');
  const spots = [[17, 22], [80, 17], [22, 78], [90, 67], [50, 13], [10, 50], [91, 42], [73, 86], [48, 89], [30, 33], [71, 31], [14, 93]];
  const small = [[27, 17], [70, 24], [42, 33], [76, 76], [24, 25.5], [30, 69], [78, 16.5], [63, 84.5], [28, 90], [40, 77], [74, 67.5], [70, 92]];

  let box = {};
  let width = 0;
  const y = (el) => el.getBoundingClientRect().top + scrollY;
  const measure = () => {
    const vh = innerHeight;
    const was = scrollY;
    // Very large text can outgrow the scenes that hold still. Then the whole page is shown plainly instead.
    if (hero && moving() && tall.matches && [copyBox, lead, ...(story.classList.contains('pinned') ? $$('.say', track) : [])].some((el) => el.offsetTop + el.offsetHeight > vh)) {
      root.classList.remove('move');
      story.classList.remove('pinned');
    }
    box = { vh, max: Math.max(1, root.scrollHeight - vh) };
    if (hero) {
      const stage = hero.firstElementChild.offsetHeight;
      box.hero = [y(hero), hero.offsetHeight - stage];
      const rig = trio.querySelector('.front').offsetHeight;
      const bottom = copyBox.offsetTop + copyBox.offsetHeight;
      // The horizon stays below the opening words, so they're never read across its bright edge.
      box.dawn = Math.max(-0.06, Math.min(0.17, 1 - (bottom + 60) / vh));
      trio.style.setProperty('--drop', `${Math.max(0, bottom + 44 - (stage - rig) / 2)}px`);
    }
    if (advice) {
      box.advice = [y(advice), advice.offsetHeight - advice.firstElementChild.offsetHeight];
      const at = innerWidth < 760 ? small : spots;
      tips.forEach((li, i) => li.style.cssText = `--x:${at[i][0]}%;--y:${at[i][1]}%;--o:${((i * 5) % 12) / 12};--r:${((i * 37) % 13) - 6}deg`);
    }
    if (track) {
      box.track = [y(track), track.offsetHeight - track.firstElementChild.offsetHeight];
      // On a phone the screen runs off below, so it scrolls up to keep each step's own line in view.
      const ends = [0.86, 0.45, 0.57];
      box.up = shots.map((phone, i) => {
        const roll = phone.querySelector('.roll');
        return Math.max(0, roll.offsetHeight * ends[i] - (phone.offsetHeight - 46) * 0.87);
      });
    }
    if (asks) box.asks = [y(asks), asks.offsetHeight, questions.map((q) => q.offsetTop + q.offsetHeight / 2)];
    if (deck) {
      const fits = moving() && !late && tall.matches;
      deck.classList.remove('stack', 'loose');
      cards.forEach((c) => c.style.removeProperty('--tall'));
      // Very large text can need more room than the card has. Then the cards keep their natural height, unstacked.
      // The same goes for windows too short to show a card with its heading clear of the bar.
      const loose = fits && cards.some((c) => { if (vh - c.offsetHeight < 44) return true; const crop = c.querySelector('.crop'); return crop.offsetTop + crop.offsetHeight > c.clientHeight + 2; });
      deck.classList.toggle('loose', loose);
      const on = fits && !loose;
      const high = Math.max(...cards.map((c) => c.offsetHeight));
      const from = y(deck);
      const lap = innerWidth > 760 ? 20 : 12;
      box.cards = cards.map((c, i) => {
        // A card taller than the window holds still once its last line is in view.
        const top = Math.min(84 + i * lap, vh - high - 14);
        c.style.setProperty('--top', `${top}px`);
        c.style.setProperty('--tall', `${high}px`);
        const start = from + i * (high + (on ? vh * 0.45 : 24));
        // How much of the app's screen is hidden below the card's edge.
        const roll = rolls[i];
        const crop = c.querySelector('.crop');
        const room = roll ? high - crop.offsetTop - crop.querySelector('.phone').offsetTop - 37 : 0;
        return { top, start, more: roll && on ? Math.max(0, roll.offsetHeight - room) : 0, hold: vh * (i === 2 ? 0.33 : 0.42) };
      });
      box.high = high;
      deck.classList.toggle('stack', on);
    }
    if (violet) box.violet = [y(violet.parentElement), violet.offsetHeight];
    if (end) box.end = [y(end), end.offsetHeight];
    // The last sunrise stands just clear of the footer. This follows the curve the sky is drawn with.
    const wide = 1.5 + 1.6 * Math.min(1, innerWidth / vh);
    const half = Math.min(590, innerWidth / 2 - 20) / vh;
    box.dusk = (footer.offsetHeight + 28) / vh + wide - Math.sqrt(wide * wide - half * half) + 0.02;
    if (end) end.style.setProperty('--clear', `${Math.round(box.dusk * vh - footer.offsetHeight + 130)}px`);
    if (solo) {
      const words = document.querySelector('.meet .actions');
      box.dawn = Math.max(-0.06, Math.min(0.17, 1 - (y(words) + words.offsetHeight + 50) / vh));
    }
    // Unstacking the cards to measure them shortens the page for a moment, which can move the visitor.
    if (scrollY !== was) scrollTo({ top: was, behavior: 'instant' });
  };

  // Where the horizon sits, how bright the light is and how violet, at points down the page.
  let sky = [];
  const plot = () => {
    const { vh } = box;
    const at = (list) => { sky = list.filter((k) => Number.isFinite(k[0])).sort((a, b) => a[0] - b[0]); };
    if (solo) { at([[0, box.dawn, 0.95, 1], [vh * 0.2, -0.28, 0.4, 1], [vh, -0.28, 0.3, 1], [box.max - vh * 1.4, -0.28, 0.25, 1], [box.max + 1, box.dusk, 1.1, 1]]); return; }
    const flat = !moving() || !tall.matches;
    const pinned = story.classList.contains('pinned');
    at([
      [0, flat ? -0.05 : box.dawn, 0.8, 0], [box.hero[0] + (flat ? vh : box.hero[1] * 0.55), flat ? -0.08 : 0.3, flat ? 0.6 : 1.15, 0], [box.hero[0] + box.hero[1], flat ? -0.1 : 0.2, flat ? 0.5 : 1, 0],
      [box.advice[0], -0.3, 0.22, 0.2], [box.advice[0] + box.advice[1] * 0.45, -0.3, 0.16, 0.2], [box.advice[0] + box.advice[1], 0.03, 0.75, 0],
      [box.track[0] - vh * 0.5, -0.24, 0.3, 0], [box.track[0], -0.12, 0.45, 0], [box.track[0] + (pinned ? box.track[1] : box.track[1] * 0.4), innerWidth > 940 ? 0.045 : -0.05, innerWidth > 940 ? 1 : 0.5, 0], [box.asks[0] - vh * 0.5, 0.02, 0.8, 0],
      [box.asks[0] - vh * 0.2, 0.02, 0.75, 0], [box.asks[0] + box.asks[1] - vh * 0.6, 0.04, 0.9, 0], [box.cards[0].start - vh * 0.2, -0.3, 0.2, 0.2], [box.cards[2].start + box.high, -0.3, 0.2, 0.3],
      [box.violet[0] - vh * 0.3, -0.12, 0.8, 1], [box.violet[0] + box.violet[1] * 0.5, -0.16, 0.7, 1], [box.violet[0] + box.violet[1] + vh * 0.2, -0.34, 0.2, 0.5],
      [box.end[0] - vh * 0.8, -0.3, 0.2, 0], [Math.min(box.max, box.end[0]), -0.02, 0.95, 0], [box.max + 1, box.dusk, 1.25, 0],
    ]);
  };
  const skyAt = (pos) => {
    let i = sky.findIndex((k) => k[0] > pos);
    if (i < 0) i = sky.length - 1;
    const b = sky[i];
    const a = sky[Math.max(0, i - 1)];
    const f = b === a ? 0 : ease((pos - a[0]) / (b[0] - a[0]));
    return [1, 2, 3].map((n) => a[n] + (b[n] - a[n]) * f);
  };

  // Where everything should be, for a scroll position.
  const aim = (top) => {
    const t = {};
    const { vh } = box;
    t.read = clamp(top / box.max);
    if (hero && tall.matches) t.hero = clamp((top - box.hero[0]) / Math.max(1, box.hero[1]));
    if (advice && tall.matches) t.advice = clamp((top - box.advice[0] + vh * 0.35) / (box.advice[1] + vh * 0.35));
    if (track && story.classList.contains('pinned')) t.story = clamp((top - box.track[0]) / box.track[1]);
    questions.forEach((q, i) => {
      const middle = box.asks[0] + box.asks[2][i] - top - vh * 0.5;
      // The last question stays lit, so the scene ends on it.
      t[`q${i}`] = i === 2 && middle < 0 ? 1 : 1 - clamp((Math.abs(middle) - vh * 0.06) / (vh * 0.4));
    });
    if (end) t.glow = clamp((top + vh * 0.8 - box.end[0]) / (vh * 0.8));
    if (deck) cards.forEach((c, i) => {
      const next = box.cards[i + 1];
      t[`back${i}`] = next && deck.classList.contains('stack') ? clamp((top + vh * 0.9 - next.start) / (vh * 0.9 - next.top)) : 0;
      t[`e${i}`] = clamp((top + vh * 0.95 - box.cards[i].start - box.high * 0.05) / (vh * 0.6));
      t[`pan${i}`] = box.cards[i].more ? clamp((top - (box.cards[i].start - box.cards[i].top)) / box.cards[i].hold) : 0;
    });
    if (violet) t.violet = solo ? 1 : clamp((top + vh - box.violet[0] - 100) / (vh * 0.7));
    [t.horizon, t.sun, t.tint] = skyAt(top);
    return t;
  };

  // What each story screen does while its step fills: the chat arrives, the bar moves, the line is written.
  const replies = [17.4, 30, 39.8, 55, 62.2, 74.9, 90];
  const play = [
    (li, f) => {
      const n = [0.08, 0.16, 0.25, 0.34, 0.43, 0.54].filter((at) => f >= at).length;
      li.style.setProperty('--c', `${replies[n]}%`);
    },
    (li, f) => {
      const k = ease((f - 0.25) / 0.35);
      put(li, '--done', 40 + 30 * k);
      put(li, '--lift', Math.sin(k * Math.PI));
      const count = li.querySelector('.count');
      const text = `${Math.round(40 + 30 * k)}%`;
      if (count.textContent !== text) count.textContent = text;
    },
    (li, f) => {
      const w = [clamp((f - 0.22) / 0.22), clamp((f - 0.44) / 0.14)];
      put(li, '--w1', w[0]);
      put(li, '--w2', w[1]);
      $$('.line', li).forEach((el, i) => el.classList.toggle('off', w[i] === 0 || w[i] === 1));
    },
  ];
  // Two lines leave the hero's phone as the recording reaches them.
  if (trio) {
    const video = trio.querySelector('video');
    speak = () => {
      const h = now?.hero ?? 0;
      const rest = h > 0.85 && video.paused && (video.ended || !video.currentTime);
      trio.classList.toggle('said1', h > 0.6 && (rest || video.currentTime > 3.6));
      trio.classList.toggle('said2', h > 0.6 && (rest || video.currentTime > 5.5));
    };
  }

  let step = -1;
  let last = {};
  const put = (el, name, value) => {
    const key = `${name}${el.id || el.dataset.key || (el.dataset.key = Math.random())}`;
    const v = value.toFixed(4);
    if (last[key] !== v) { last[key] = v; el.style.setProperty(name, v); }
  };
  const paint = (now) => {
    put(nav, '--read', now.read);
    if ('hero' in now) {
      const h = now.hero;
      put(copyBox, '--h', h);
      copyBox.classList.toggle('gone', h > 0.4);
      put(trio, '--s1', ease(h / 0.55));
      put(trio, '--s2', ease((h - 0.32) / 0.42));
      put(trio, '--s3', ease((h - 0.55) / 0.3));
      trio.classList.toggle('open', h > 0.66);
      stand(h > 0.36 && scrollY < box.hero[0] + box.hero[1] + box.vh);
      speak();
    }
    if ('advice' in now) {
      const n = now.advice;
      put(advice, '--n', n);
      put(advice, '--fall', ease((n - 0.4) / 0.24));
      put(advice, '--say', ease((n - 0.56) / 0.08));
      put(advice, '--lit', clamp((n - 0.58) / 0.32) * (words + 1));
    }
    if ('story' in now) {
      const p = now.story * 3;
      const on = Math.min(2, Math.floor(p));
      beats.forEach((li, i) => {
        const u = p - i - 0.5;
        const turn = Math.sign(u) * ease((Math.abs(u) - 0.26) / 0.48);
        put(li, '--t', (i === 0 && u < 0) || (i === 2 && u > 0) ? 0 : turn);
        const f = clamp(p - i);
        put(li, '--f', f);
        play[i](li, f);
        put(li, '--up', box.up[i] * (i === 0 ? ease((f - 0.28) / 0.3) : 1));
        li.classList.toggle('on', i === on);
      });
    }
    questions.forEach((q, i) => put(q, '--near', ease(now[`q${i}`])));
    cards.forEach((c, i) => {
      put(c, '--back', now[`back${i}`]);
      put(c, '--e', ease(now[`e${i}`]));
      put(c, '--pan', ease(now[`pan${i}`]) * box.cards[i].more);
      if (now[`e${i}`] > 0.85) c.querySelector('.ask')?.classList.add('in');
    });
    if (end) put(end, '--glow', now.glow);
    if (violet) put(violet, '--v', ease(now.violet));
    if (trio) { put(trio, '--px', now.px); put(trio, '--py', now.py); }
  };

  /* The horizon: a curved edge of light, a few stars above it, and slow air moving through the glow. */
  const canvas = $('sky');
  let gl = null;
  let uni = {};
  let scale = 1;
  let still = false;
  // The first time the sky lights, the sun comes up.
  let rise = 1;
  const start = () => {
    gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl) return;
    const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `precision highp float;
uniform vec2 r,m;uniform float t,h,s,v,q;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 p=(gl_FragCoord.xy-vec2(.5*r.x,0.))/r.y;
  float wide=min(1.,r.x/r.y),R=mix(1.5,3.1,wide);
  float d=length(p-vec2(0.,h-R))-R,x=(p.x-m.x*.05)/mix(.62,1.15,wide);
  float spread=exp(-x*x*1.3),core=exp(-x*x*8.),a=max(d,0.),b=max(-d,0.);
  float air=noise(vec2(p.x*2.2+t*.05,a*3.-t*.03))*.6+noise(vec2(p.x*5.-t*.04,a*7.+t*.05))*.4;
  vec3 blue=mix(vec3(.11,.31,.95),vec3(.36,.2,.92),v),pale=mix(vec3(.13,.8,.96),vec3(.66,.5,1.),v),base=vec3(.043,.067,.125);
  vec3 up=blue*(exp(-a*1.9)*.34+exp(-a*5.5)*.62)*spread*(.62+.76*air)+pale*exp(-a*15.)*(.22*spread+.6*core)*(.8+.4*air)+vec3(.86,.96,1.)*exp(-a*52.)*core*.85;
  vec3 down=(blue*.55+pale*.3)*exp(-b*20.)*spread*.75+blue*exp(-b*3.2)*spread*.1;
  float over=smoothstep(-.0016,.0016,d);
  vec3 c=mix(base*.72+down*s,base+up*s,over)+mix(pale,vec3(1.),core*.7)*exp(-abs(d)*300.)*spread*min(1.,s)*.95;
  vec2 g=gl_FragCoord.xy/q/3.,cell=floor(g/14.);float n=hash(cell);
  if(n>.9){vec2 o=(vec2(hash(cell+3.),hash(cell+9.))*.7+.15)*14.;float tw=.55+.45*sin(t*(.6+n)+n*90.);c+=vec3(.72,.84,1.)*smoothstep(.62,0.,length(g-cell*14.-o))*tw*(n-.86)*4.2*over*exp(-dot(up,vec3(1.))*s*2.2);}
  c+=(hash(gl_FragCoord.xy+t)-.5)/170.;
  gl_FragColor=vec4(c,1.);
}`));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { gl = null; return; }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(program, 0, 'a');
    gl.vertexAttribPointer(gl.getAttribLocation(program, 'a'), 2, gl.FLOAT, false, 0, 0);
    uni = Object.fromEntries(['r', 'm', 't', 'h', 's', 'v', 'q'].map((n) => [n, gl.getUniformLocation(program, n)]));
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); gl = null; canvas.classList.remove('lit'); });
    fit();
    if (scrollY < 40) rise = 0;
    canvas.classList.add('lit');
  };
  const fit = () => {
    if (!gl) return;
    // At most about 1.1 million points of light: plenty for a glow, and easy on a phone.
    const density = Math.min(devicePixelRatio, Math.sqrt(1.1e6 / (canvas.clientWidth * canvas.clientHeight))) * scale;
    canvas.width = Math.round(canvas.clientWidth * density);
    canvas.height = Math.round(canvas.clientHeight * density);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uni.r, canvas.width, canvas.height);
    gl.uniform1f(uni.q, density);
  };

  let goal = {};
  let now = null;
  const pointer = [0, 0];
  let frame = 0;
  let before = 0;
  let clock = 0;
  let slow = 0;
  let usual = 17;
  const pace = [];
  let drawn = 0;
  const tick = (ms) => {
    frame = 0;
    if (!now) { before = 0; return; }
    const gapMs = before ? Math.min(100, ms - before) : 16;
    before = ms;
    const k = 1 - Math.exp(-gapMs / 95);
    let busy = false;
    Object.keys(goal).forEach((n) => {
      const gapLeft = goal[n] - (now[n] ?? goal[n]);
      if (Math.abs(gapLeft) > 0.0004) { now[n] = (now[n] ?? goal[n]) + gapLeft * k; busy = true; } else now[n] = goal[n];
    });
    paint(now);
    if (gl) {
      if (!still) clock += gapMs / 1000;
      if (rise < 1) { rise = Math.min(1, rise + gapMs / (scrollY > 40 ? 300 : 2600)); busy = true; }
      // The air alone moves slowly, so half the frames are enough when nobody is scrolling.
      if (busy || ms - drawn > 32) {
        drawn = ms;
        gl.uniform2f(uni.m, now.px, now.py);
        gl.uniform1f(uni.t, clock);
        const up = 1 - (1 - rise) ** 3;
        gl.uniform1f(uni.h, -0.3 + (now.horizon + 0.3) * up);
        gl.uniform1f(uni.s, now.sun * (0.35 + 0.65 * up));
        gl.uniform1f(uni.v, now.tint);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      // A device that can't keep up gets a softer sky, then a still one.
      // Some phones draw 30 frames a second by choice, so each device is measured against its own usual pace.
      if (pace.length < 40) { pace.push(gapMs); if (pace.length === 40) usual = Math.min(34, pace.slice().sort((a, b) => a - b)[20]); }
      else slow = gapMs > Math.max(26, usual * 1.6) ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 24) { slow = 0; if (scale > 0.4) { scale *= 0.7; fit(); } else still = true; }
      if (!still) busy = true;
    }
    if (busy && !document.hidden) frame = requestAnimationFrame(tick);
    else before = 0;
  };
  const wake = () => { if (!frame && now && moving() && !document.hidden) frame = requestAnimationFrame(tick); };
  const update = () => {
    nav.classList.toggle('scrolled', scrollY > 12);
    if (!moving()) return;
    goal = { ...aim(scrollY), px: pointer[0], py: pointer[1] };
    if (track) {
      const r = track.getBoundingClientRect();
      const reading = r.top < innerHeight / 2 && r.bottom > innerHeight / 2;
      // Side by side, the steps all start level, so keep the one already being read.
      if (!reading) step = -1;
      else if (story.classList.contains('pinned')) step = Math.min(2, Math.floor(goal.story * 3));
      else if (innerWidth > 940) step = Math.max(0, step);
      else step = Math.max(0, beats.filter((li) => li.getBoundingClientRect().top < innerHeight / 2).length - 1);
    }
    now ??= { ...goal };
    wake();
  };

  // Turning a phone changes the whole layout. This finds the place the visitor was reading and goes back to it.
  let place = null;
  const parts = $$('main > *');
  const mark = () => {
    const el = parts.find((s) => { const r = s.getBoundingClientRect(); return r.top <= innerHeight / 2 && r.bottom > innerHeight / 2; });
    if (el) { const r = el.getBoundingClientRect(); place = scrollY > 40 && [el, (innerHeight / 2 - r.top) / r.height]; }
  };
  const layout = () => {
    const turned = width && innerWidth !== width;
    width = innerWidth;
    const was = story?.classList.contains('pinned');
    const keep = step;
    if (story) {
      // Shorter windows than these can't show a whole step, so they get the three phones instead.
      const room = innerWidth > 940 ? 580 : innerWidth > 600 ? 760 : 600;
      story.classList.toggle('pinned', moving() && !late && innerHeight >= room);
    }
    measure();
    if (!solo) {
      const pinned = story.classList.contains('pinned');
      if (keep >= 0 && (turned || pinned !== was)) {
        const r = (pinned ? track : beats[keep]).getBoundingClientRect();
        scrollTo({ top: scrollY + r.top + (pinned ? ((keep + 0.5) / 3) * (r.height - innerHeight) : -96), behavior: 'instant' });
      } else if (turned && place) {
        const r = place[0].getBoundingClientRect();
        scrollTo({ top: scrollY + r.top + r.height * place[1] - innerHeight / 2, behavior: 'instant' });
      }
    }
    plot();
    if (now) now = null;
    fit();
    update();
  };
  addEventListener('scroll', () => { mark(); update(); }, { passive: true });
  // A phone's address bar changes the height mid-scroll, and that must not move the page.
  addEventListener('resize', () => { if (innerWidth !== width || mouse.matches) layout(); });
  new ResizeObserver(() => { if (innerWidth === width) { measure(); plot(); update(); } }).observe($('main'));
  document.addEventListener('visibilitychange', wake);
  let printed = 0;
  addEventListener('beforeprint', () => { printed = scrollY; deck?.classList.remove('stack'); story?.classList.remove('pinned'); root.classList.remove('move'); });
  addEventListener('afterprint', () => { if (began && !calm.matches && !late) root.classList.add('move'); layout(); scrollTo({ top: printed, behavior: 'instant' }); });
  calm.addEventListener('change', () => { root.classList.toggle('move', began && !calm.matches && !late); layout(); });
  layout();
  // Tabbing back to a control on a covered card brings that card out again.
  deck?.addEventListener('focusin', (e) => {
    const i = cards.indexOf(e.target.closest('.feature'));
    if (deck.classList.contains('stack') && e.target.matches(':focus-visible') && goal[`back${i}`] > 0) scrollTo({ top: box.cards[i].start - box.cards[i].top });
  });
  document.fonts?.ready.then(() => { if (moving()) kern(); if (innerWidth === width) { measure(); plot(); update(); } });

  if (moving()) {
    // The sky waits for the words, so it never holds the page up.
    const later = window.requestIdleCallback || ((f) => setTimeout(f, 200));
    canvas.addEventListener('webglcontextrestored', () => { start(); wake(); });
    const light = () => later(() => { start(); wake(); });
    if (document.readyState === 'complete') light(); else addEventListener('load', light, { once: true });

    if (mouse.matches) {
      addEventListener('pointermove', (e) => {
        pointer[0] = (e.clientX / innerWidth) * 2 - 1;
        pointer[1] = (e.clientY / innerHeight) * 2 - 1;
        goal.px = pointer[0]; goal.py = pointer[1];
        wake();
        const card = e.target.closest?.('.card, .feature, .book');
        if (card) {
          const r = card.getBoundingClientRect();
          card.style.setProperty('--mx', `${e.clientX - r.left}px`);
          card.style.setProperty('--my', `${e.clientY - r.top}px`);
        }
      }, { passive: true });
      $$('.btn').forEach((btn) => {
        btn.addEventListener('pointermove', (e) => {
          const r = btn.getBoundingClientRect();
          btn.style.setProperty('--bx', `${(e.clientX - r.left - r.width / 2) * 0.16}px`);
          btn.style.setProperty('--by', `${(e.clientY - r.top - r.height / 2) * 0.28}px`);
        });
        btn.addEventListener('pointerleave', () => { btn.style.removeProperty('--bx'); btn.style.removeProperty('--by'); });
      });
    }
    // Anyone who finds the moving light tiring can stop it.
    const stop = $('still');
    if (stop) {
      stop.hidden = false;
      stop.addEventListener('click', () => {
        still = root.classList.toggle('stop');
        stop.textContent = still ? 'Play motion' : 'Pause motion';
        wake();
      });
    }
  }

  // The phone menu closes on a choice, a tap outside, Escape, or once the page moves on.
  const menu = $('menu');
  if (menu) {
    let from = 0;
    const shut = () => { menu.open = false; };
    menu.addEventListener('toggle', () => { from = scrollY; });
    menu.querySelector('nav').addEventListener('click', shut);
    document.addEventListener('click', (e) => { if (!menu.contains(e.target)) shut(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { shut(); menu.querySelector('summary').focus(); } });
    addEventListener('scroll', () => { if (menu.open && getComputedStyle(menu.closest('.nav')).position === 'fixed' && Math.abs(scrollY - from) > 40) shut(); }, { passive: true });
    menu.addEventListener('focusout', (e) => { if (e.relatedTarget && !menu.contains(e.relatedTarget)) shut(); });
  }

  // Not everyone's browser has an email app behind it, so offer the address if nothing seems to happen.
  const join = $('join');
  const reach = $('reach');
  if (join && reach) {
    const button = reach.querySelector('button');
    join.addEventListener('click', () => setTimeout(() => {
      reach.querySelector('span').textContent = 'Nothing opened? Write to';
      button.hidden = false;
    }, 1200));
    button.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText('eshaantr.mukku@gmail.com'); button.textContent = 'Copied'; } catch { button.hidden = true; }
    });
  }

  // Voices: choose one and the phone shows that voice's own screen from the app.
  const list = $('voices');
  if (list) {
    const card = list.closest('.feature');
    const phone = $('voice');
    const video = phone.querySelector('video');
    const first = phone.querySelector('img');
    new IntersectionObserver(([e]) => card.classList.toggle('live', e.isIntersecting)).observe(phone);
    const choose = (li) => {
      $$('button', list).forEach((b) => b.setAttribute('aria-pressed', b.parentElement === li));
      card.style.setProperty('--a', li.style.getPropertyValue('--a'));
      card.style.setProperty('--b', li.style.getPropertyValue('--b'));
      $$('.next', phone).slice(0, -1).forEach((el) => el.remove());
      const leo = li.dataset.voice === 'leo';
      // Only Leo has a recording. The others are still pictures, so the video steps aside.
      video.style.visibility = leo ? '' : 'hidden';
      card.querySelector('.clip-btn').style.visibility = leo ? '' : 'hidden';
      const name = li.querySelector('b').textContent;
      $('tone').textContent = li.querySelector('span').textContent;
      const img = new Image(640, 1385);
      img.className = 'next';
      img.alt = '';
      img.src = `assets/app/voice-${li.dataset.voice}.webp`;
      first.alt = `A voice session with ${name}. A glowing sphere sits above the words: I’m listening. Go ahead, whenever you’re ready.`;
      img.decode().catch(() => {}).then(() => {
        if (list.querySelector('[aria-pressed=true]').parentElement !== li) return;
        if (leo) { $$('.next', phone).forEach((el) => el.remove()); return; }
        phone.append(img);
      });
    };
    $$('li', list).forEach((li, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.append(...li.childNodes);
      b.setAttribute('aria-pressed', i === 0);
      b.addEventListener('click', () => choose(li));
      li.append(b);
    });
  }

  // The booking form writes an email for the visitor to send themselves.
  const form = $('book');
  if (form) {
    const note = $('book-note');
    const copy = $('copy');
    const message = () => {
      const { name, help } = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
      return `Hi Venkat,\n\nI'd like to ask about a coaching session.\n\nWhat I'd like to work on:\n${help}\n\nThanks,\n${name}`;
    };
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      location.href = `mailto:venkatareddy.mukku@gmail.com?subject=${encodeURIComponent('Coaching session')}&body=${encodeURIComponent(message().replace(/\r?\n/g, '\r\n'))}`;
      note.textContent = 'Press send in your email app and it’s on its way to Venkat. Nothing opened? Copy the message and email it to the address below.';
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
    // Choosing a subject starts the message, and never touches words already typed.
    $$('[data-start]').forEach((a) => a.addEventListener('click', () => {
      const box = form.elements.help;
      if (!box.value.trim() || $$('[data-start]').some((b) => b.dataset.start.trim() === box.value.trim())) box.value = a.dataset.start;
    }));
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const tg = window.Telegram?.WebApp;
  const name = tg?.initDataUnsafe?.user?.first_name || 'Хуторянин';
  if (tg) { tg.expand(); tg.ready(); }
  document.getElementById('uname').innerText = name;

  const actx = new (window.AudioContext || window.webkitAudioContext)();
  const beep = (f, t = 'sine', d = 0.1) => {
    if (!s.snd) return;
    if (actx.state === 'suspended') actx.resume();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = t; o.frequency.value = f;
    g.gain.setValueAtTime(0.08, actx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + d);
    o.connect(g); g.connect(actx.destination);
    o.start(); o.stop(actx.currentTime + d);
  };

  let s = JSON.parse(localStorage.getItem('ch_pro_v2')) || {
    c: 100, tot: 100, orders: 0, b: 0, lastSeen: Date.now(),
    snd: true, time: 0, qDone: {},
    l: { mangal: 1, house: 1, banya: 0, tractor: 0, pool: 0, bees: 0, greenhouse: 0, cows: 0 }
  };

  let hype = 0, x2 = false, tab = 'active', slots = [null, null];
  const times = ['day', 'sunset', 'night'], icons = ['☀️', '🌅', '🌙'];

  const gNorm = [
    { n: 'Петрович', a: '👨‍🌾', o: '🍺 Квас' },
    { n: 'Алина ТТ', a: '🤳', o: '🍖 Шашлык' },
    { n: 'Председатель', a: '🧔', o: '🫖 Самовар' },
    { n: 'Скуф', a: '🧢', o: '🥟 Драники' }
  ];
  const gVip = [
    { n: '⭐ Инфоцыган', a: '🕶️', o: '🥂 Воздух' },
    { n: '⭐ Бабушка', a: '👵', o: '🥧 Пирожки' },
    { n: '⭐ Медведь', a: '🐻', o: '🍯 Мед' }
  ];

  const shop = {
    active: [
      { id: 'mangal', n: '🔥 Мангал', d: '+15 💰/заказ', b: 60 },
      { id: 'house', n: '🏡 Изба', d: '+35 💰/заказ', b: 180 },
      { id: 'banya', n: '🧖‍♂️ Банька', d: '+75 💰/заказ', b: 450 },
      { id: 'tractor', n: '🚜 Трактор', d: '+160 💰/заказ', b: 1100 },
      { id: 'pool', n: '🏊‍♂️ Бассейн', d: '+350 💰/заказ', b: 2800 }
    ],
    passive: [
      { id: 'bees', n: '🐝 Пасека', d: '+5 💰/сек', b: 150 },
      { id: 'greenhouse', n: '🍅 Теплица', d: '+15 💰/сек', b: 500 },
      { id: 'cows', n: '🐄 Коровник', d: '+45 💰/сек', b: 1600 }
    ]
  };

  const quests = [
    { id: 'q1', n: '10 заказов', req: () => s.orders >= 10, r: 200 },
    { id: 'q2', n: '50 заказов', req: () => s.orders >= 50, r: 1000 },
    { id: 'q3', n: 'Банька Ур.1', req: () => s.l.banya >= 1, r: 800 },
    { id: 'q4', n: 'Трактор Ур.1', req: () => s.l.tractor >= 1, r: 2500 }
  ];

  const rew = () => 20 + (s.l.mangal - 1) * 15 + (s.l.house - 1) * 35 +
    s.l.banya * 75 + s.l.tractor * 160 + s.l.pool * 350;
  const pas = () => s.l.bees * 5 + s.l.greenhouse * 15 + s.l.cows * 45;
  const cookMs = () => Math.max(500, 1600 - (s.l.mangal - 1) * 140);
  const rank = t => t >= 30000 ? '👑 Босс КФХ' : t >= 6000 ? '🔥 Авторитет' :
    t >= 1200 ? '🌾 Дачник' : '🏙️ Зумер';

  const offSec = Math.min(7200, Math.floor((Date.now() - s.lastSeen) / 1000));
  if (offSec > 15 && pas() > 0) {
    const e = offSec * pas();
    s.c += e; s.tot += e;
    document.getElementById('offline-amount').innerText = `+${e} 💰`;
    document.getElementById('modal-offline').classList.add('open');
  }

  const spawn = i => {
    const vip = Math.random() < 0.25, pool = vip ? gVip : gNorm;
    slots[i] = { ...pool[Math.floor(Math.random() * pool.length)], vip, st: 'wait', p: 0 };
    drawGuests();
  };

  const drawGuests = () => {
    const box = document.getElementById('guests-container');
    box.innerHTML = '';
    slots.forEach((g, i) => {
      const card = document.createElement('div');
      card.className = 'guest-card' + (g?.vip ? ' vip' : '');
      if (!g) {
        card.innerHTML = '<div style="padding:60px 0;opacity:.6">Ждем...</div>';
      } else {
        const val = rew() * (g.vip ? 3 : 1) * (x2 ? 2 : 1);
        const btn = g.st === 'wait' ? '<div class="g-btn">🔥 Готовить</div>' :
          g.st === 'cook' ? `<div class="cook-bar"><div class="cook-fill" style="width:${g.p}%"></div><div class="cook-text">⚡ Тапай!</div></div>` :
          `<div class="g-btn ready">✅ +${val} 💰</div>`;
        card.innerHTML = `<div class="bubble">${g.o}</div><div class="g-ava">${g.a}</div><div class="g-name">${g.n}</div>${btn}`;
        card.onclick = e => clickSlot(i, val, e);
      }
      box.appendChild(card);
    });
  };

  const fly = (x, y, txt) => {
    const el = document.createElement('div');
    el.className = 'fly-coin'; el.innerText = txt;
    el.style.left = (x - 20) + 'px'; el.style.top = (y - 20) + 'px';
    document.body.appendChild(el); setTimeout(() => el.remove(), 700);
  };

  const clickSlot = (i, val, e) => {
    const g = slots[i];
    if (!g) return;
    if (g.st === 'wait') {
      g.st = 'cook'; beep(300, 'triangle', 0.08); drawGuests();
      const ms = cookMs();
      const t = setInterval(() => {
        if (!slots[i] || slots[i].st !== 'cook') return clearInterval(t);
        g.p += 10000 / ms;
        if (g.p >= 100) { g.p = 100; g.st = 'ready'; clearInterval(t); beep(600); }
        drawGuests();
      }, 100);
    } else if (g.st === 'cook') {
      g.p = Math.min(100, g.p + 25); beep(420, 'triangle', 0.05);
      fly(e.clientX, e.clientY, '🔥');
      if (g.p >= 100) { g.st = 'ready'; beep(600); }
      drawGuests();
    } else if (g.st === 'ready') {
      s.c += val; s.tot += val; s.orders++; slots[i] = null; beep(880, 'sine', 0.15);
      if (!x2 && ++hype >= 5) {
        x2 = true; beep(1050, 'square', 0.2);
        setTimeout(() => { x2 = false; hype = 0; ui(); drawGuests(); }, 10000);
      }
      fly(e.clientX, e.clientY, `+${val} 💰`);
      ui(); drawGuests(); setTimeout(() => spawn(i), 350);
    }
  };

  const ui = () => {
    document.getElementById('coins').innerText = Math.floor(s.c);
    document.getElementById('passive-rate').innerText = pas();
    document.getElementById('rank-title').innerText = rank(s.tot);
    document.getElementById('hype-label').innerText = x2 ? '⚡ ДВИЖ x2!' : '🔥 Движ (5 = x2)';
    document.getElementById('hype-count').innerText = x2 ? 'x2' : `${hype}/5`;
    document.getElementById('hype-fill').style.width = (x2 ? 100 : hype * 20) + '%';
    document.getElementById('btn-sound').innerText = s.snd ? '🔊' : '🔇';
    document.getElementById('btn-time').innerText = icons[s.time];
    document.getElementById('scene').className = 'scene ' + times[s.time] + (x2 ? ' x2-glow' : '');
    ['banya', 'tractor', 'pool'].forEach(k => {
      if (s.l[k]) document.getElementById('b-' + k).classList.remove('locked');
    });
    s.lastSeen = Date.now();
    localStorage.setItem('ch_pro_v2', JSON.stringify(s));
  };

  const drawShop = () => {
    const list = document.getElementById('shop-list');
    list.innerHTML = '';
    shop[tab].forEach(it => {
      const cost = Math.floor(it.b * Math.pow(1.55, s.l[it.id]));
      const row = document.createElement('div');
      row.className = 'shop-row';
      row.innerHTML = `<div><b>${it.n} (Ур.${s.l[it.id]})</b><br><small style="color:#a8e063">${it.d}</small></div>
        <button class="buy-btn" ${s.c < cost ? 'disabled' : ''}>${cost} 💰</button>`;
      row.querySelector('button').onclick = () => {
        if (s.c >= cost) { s.c -= cost; s.l[it.id]++; beep(700); ui(); drawShop(); drawGuests(); }
      };
      list.appendChild(row);
    });
  };

  const drawQuests = () => {
    const left = 7200000 - (Date.now() - s.b);
    const btn = document.getElementById('claim-bonus-btn');
    btn.disabled = left > 0;
    btn.innerText = left > 0 ? `${Math.ceil(left / 60000)} м` : 'Забрать';
    document.getElementById('quests-list').innerHTML = quests.map(q => {
      const done = s.qDone[q.id], ok = q.req();
      return `<div class="shop-row"><div><b>${q.n}</b><br><small style="color:#ffd54f">+${q.r} 💰</small></div>
        <button class="buy-btn" ${done || !ok ? 'disabled' : ''} onclick="claimQ('${q.id}')">
        ${done ? '✅' : ok ? 'Забрать' : 'Ждем'}</button></div>`;
    }).join('');
  };

  window.claimQ = id => {
    const q = quests.find(x => x.id === id);
    if (q && !s.qDone[id] && q.req()) { s.qDone[id] = 1; s.c += q.r; s.tot += q.r; beep(900); ui(); drawQuests(); }
  };

  document.getElementById('claim-bonus-btn').onclick = () => { s.c += 300; s.tot += 300; s.b = Date.now(); beep(900); ui(); drawQuests(); };
  document.getElementById('btn-sound').onclick = () => { s.snd = !s.snd; ui(); };
  document.getElementById('btn-time').onclick = () => { s.time = (s.time + 1) % 3; ui(); };
  document.querySelectorAll('.tab').forEach(b => b.onclick = () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    b.classList.add('active'); tab = b.dataset.tab; drawShop();
  });

  document.getElementById('btn-shop').onclick = () => { drawShop(); document.getElementById('modal-shop').classList.add('open'); };
  document.getElementById('btn-quests').onclick = () => { drawQuests(); document.getElementById('modal-quests').classList.add('open'); };
  document.getElementById('btn-top').onclick = () => {
    const top = [
      { n: '👑 Батя', v: 65000 }, { n: '🚜 Серёга', v: 24000 },
      { n: '🤳 Алина ТТ', v: 9500 }, { n: `🐷 ${name}`, v: Math.floor(s.tot), me: 1 }
    ].sort((a, b) => b.v - a.v);
    document.getElementById('top-list').innerHTML = top.map((p, i) =>
      `<div class="top-row ${p.me ? 'me' : ''}"><div><b>#${i + 1}</b> ${p.n}</div><b>${p.v} 💰</b></div>`).join('');
    document.getElementById('modal-top').classList.add('open');
  };
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => document.getElementById(b.dataset.close).classList.remove('open'));
  document.getElementById('btn-share').onclick = () => {
    const u = `https://t.me{encodeURIComponent('https://t.me')}&text=${encodeURIComponent('Залетай на хутор! 🏡🍖')}`;
    tg ? tg.openTelegramLink(u) : window.open(u);
  };

  setInterval(() => { if (pas() > 0) { s.c += pas(); s.tot += pas(); ui(); } }, 1000);
  ui(); spawn(0); setTimeout(() => spawn(1), 350);
 });
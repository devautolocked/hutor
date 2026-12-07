document.addEventListener('DOMContentLoaded', () => {
  const tg = window.Telegram?.WebApp;
  let name = 'Хуторянин';
  if (tg) {
    tg.expand(); tg.ready();
    if (tg.initDataUnsafe?.user) name = tg.initDataUnsafe.user.first_name;
  }
  document.getElementById('uname').innerText = name;

  // Синтезатор звуков без внешних файлов
  const actx = new (window.AudioContext || window.webkitAudioContext)();
  function beep(freq, type = 'sine', dur = 0.1) {
    if (!s.snd) return;
    if (actx.state === 'suspended') actx.resume();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.08, actx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + dur);
    o.connect(g); g.connect(actx.destination);
    o.start(); o.stop(actx.currentTime + dur);
  }

  let s = JSON.parse(localStorage.getItem('ch_pro_v2')) || {
    c: 100, tot: 100, orders: 0, b: 0, lastSeen: Date.now(),
    snd: true, time: 0, qDone: {},
    l: { mangal: 1, house: 1, banya: 0, tractor: 0, pool: 0, bees: 0, greenhouse: 0, cows: 0 }
  };

  let hype = 0, x2 = false, tab = 'active', slots = [null, null];
  const times = ['day', 'sunset', 'night'], timeIcons = ['☀️', '🌅', '🌙'];

  const gNorm = [
    { n: 'Сосед Петрович', a: '👨‍🌾', o: '🍺 Холодный квас' },
    { n: 'Блогерша Алина', a: '🤳', o: '🍖 Эстетик шашлык' },
    { n: 'Председатель', a: '🧔', o: '🫖 Чай с самовара' },
    { n: 'Скуф на Ниве', a: '🧢', o: '🥟 Горячие драники' }
  ];
  const gVip = [
    { n: '⭐ Инфоцыган', a: '🕶️', o: '🥂 Воздух в банке' },
    { n: '⭐ Бабушка Люба', a: '👵', o: '🥧 Пирожки с вишней' },
    { n: '⭐ Медведь Миша', a: '🐻', o: '🍯 Бочонок меда' }
  ];

  const shop = {
    active: [
      { id: 'mangal', n: '🔥 Мангал', d: '+15 💰 и быстрее жарка', b: 60 },
      { id: 'house', n: '🏡 Ремонт избы', d: '+35 💰 за заказ', b: 180 },
      { id: 'banya', n: '🧖‍♂️ Банька', d: '+75 💰 за заказ', b: 450 },
      { id: 'tractor', n: '🚜 Трактор', d: '+160 💰 за заказ', b: 1100 },
      { id: 'pool', n: '🏊‍♂️ Бассейн', d: '+350 💰 за заказ', b: 2800 }
    ],
    passive: [
      { id: 'bees', n: '🐝 Пасека', d: '+5 💰/сек', b: 150 },
      { id: 'greenhouse', n: '🍅 Теплица', d: '+15 💰/сек', b: 500 },
      { id: 'cows', n: '🐄 Коровник', d: '+45 💰/сек', b: 1600 }
    ]
  };

  const quests = [
    { id: 'q1', n: 'Первые шаги: 10 заказов', req: () => s.orders >= 10, r: 200 },
    { id: 'q2', n: 'Шеф-повар: 50 заказов', req: () => s.orders >= 50, r: 1000 },
    { id: 'q3', n: 'Построить Баньку', req: () => s.l.banya >= 1, r: 800 },
    { id: 'q4', n: 'Купить Синий Трактор', req: () => s.l.tractor >= 1, r: 2500 }
  ];

  const rew = () => 20 + (s.l.mangal - 1) * 15 + (s.l.house - 1) * 35 + s.l.banya * 75 + s.l.tractor * 160 + s.l.pool * 350;
  const pas = () => s.l.bees * 5 + s.l.greenhouse * 15 + s.l.cows * 45;
  const cookMs = () => Math.max(500, 1600 - (s.l.mangal - 1) * 140);
  const rank = t => t >= 30000 ? '👑 Босс КФХ' : t >= 6000 ? '🔥 Авторитет' : t >= 1200 ? '🌾 Дачник' : '🏙️ Зумер';

  // Проверка офлайн-дохода
  const offSec = Math.min(7200, Math.floor((Date.now() - (s.lastSeen || Date.now())) / 1000));
  if (offSec > 15 && pas() > 0) {
    const earned = offSec * pas();
    s.c += earned; s.tot += earned;
    document.getElementById('offline-amount').innerText = `+${earned.toLocaleString('ru-RU')} 💰`;
    document.getElementById('modal-offline').classList.add('open');
  }

  function spawn(i) {
    const vip = Math.random() < 0.25;
    const pool = vip ? gVip : gNorm;
    slots[i] = { ...pool[Math.floor(Math.random() * pool.length)], vip, st: 'wait', p: 0 };
    drawGuests();
  }

  function drawGuests() {
    const box = document.getElementById('guests-container');
    box.innerHTML = '';
    slots.forEach((g, i) => {
      const card = document.createElement('div');
      card.className = 'guest-card' + (g?.vip ? ' vip' : '');
      if (!g) {
        card.innerHTML = '<div style="padding:60px 0;opacity:.6;font-size:12px">В пути...</div>';
      } else {
        const val = rew() * (g.vip ? 3 : 1) * (x2 ? 2 : 1);
        const btn = g.st === 'wait' ? '<div class="g-btn">🔥 Готовить</div>' :
          g.st === 'cook' ? `<div class="cook-bar"><div class="cook-fill" style="width:${g.p}%"></div><div class="cook-text">⚡ Тапай быстрее!</div></div>` :
          `<div class="g-btn ready">✅ Подать (+${val} 💰)</div>`;
        card.innerHTML = `<div class="bubble">${g.o}</div><div class="g-ava">${g.a}</div><div class="g-name">${g.n}</div>${btn}`;
        card.onclick = e => clickSlot(i, val, e);
      }
      box.appendChild(card);
    });
  }

  function flyText(x, y, txt) {
    const fly = document.createElement('div');
    fly.className = 'fly-coin'; fly.innerText = txt;
    fly.style.left = (x - 20) + 'px'; fly.style.top = (y - 20) + 'px';
    document.body.appendChild(fly); setTimeout(() => fly.remove(), 700);
  }

  function clickSlot(i, val, e) {
    const g = slots[i];
    if (!g) return;
    if (g.st === 'wait') {
      g.st = 'cook'; beep(300, 'triangle', 0.08);
      tg?.HapticFeedback?.impactOccurred('light');
      drawGuests();
      const ms = cookMs();
      const t = setInterval(() => {
        if (!slots[i] || slots[i].st !== 'cook') return clearInterval(t);
        g.p += (100 / ms) * 100;
        if (g.p >= 100) { g.p = 100; g.st = 'ready'; clearInterval(t); beep(600, 'sine', 0.12); tg?.HapticFeedback?.impactOccurred('medium'); }
        drawGuests();
      }, 100);
    } else if (g.st === 'cook') {
      // Ускорение готовки тапами!
      g.p = Math.min(100, g.p + 25);
      beep(420, 'triangle', 0.05);
      flyText(e.clientX, e.clientY, '🔥');
      if (g.p >= 100) { g.st = 'ready'; beep(600, 'sine', 0.12); }
      drawGuests();
    } else if (g.st === 'ready') {
      s.c += val; s.tot += val; s.orders++; slots[i] = null;
      beep(880, 'sine', 0.15);
      tg?.HapticFeedback?.notificationOccurred('success');
      if (!x2 && ++hype >= 5) {
        x2 = true; beep(1050, 'square', 0.25);
        document.getElementById('scene').classList.add('x2-glow');
        setTimeout(() => { x2 = false; hype = 0; document.getElementById('scene').classList.remove('x2-glow'); ui(); drawGuests(); }, 10000);
      }
      flyText(e.clientX, e.clientY, `+${val} 💰`);
      ui(); drawGuests(); setTimeout(() => spawn(i), 350);
    }
  }

  function ui() {
    document.getElementById('coins').innerText = Math.floor(s.c).toLocaleString('ru-RU');
    document.getElementById('passive-rate').innerText = pas();
    document.getElementById('rank-title').innerText = rank(s.tot);
    document.getElementById('hype-label').innerText = x2 ? '⚡ ДВИЖ x2 АКТИВЕН!' : '🔥 Сельский Движ (5 заказов = x2)';
    document.getElementById('hype-count').innerText = x2 ? 'x2' : `${hype}/5`;
    document.getElementById('hype-fill').style.width = (x2 ? 100 : hype * 20) + '%';
    document.getElementById('btn-sound').innerText = s.snd ? '🔊' : '🔇';
    document.getElementById('btn-time').innerText = timeIcons[s.time];
    document.getElementById('scene').className = 'scene ' + times[s.time] + (x2 ? ' x2-glow' : '');
    if (s.l.banya) document.getElementById('b-banya').classList.remove('locked');
    if (s.l.tractor) document.getElementById('b-tractor').classList.remove('locked');
    if (s.l.pool) document.getElementById('b-pool').classList.remove('locked');
    s.lastSeen = Date.now();
    localStorage.setItem('ch_pro_v2', JSON.stringify(s));
  }

  function drawShop() {
    const list = document.getElementById('shop-list');
    list.innerHTML = '';
    shop[tab].forEach(it => {
      const cost = Math.floor(it.b * Math.pow(1.55, s.l[it.id]));
      const row = document.createElement('div');
      row.className = 'shop-row';
      row.innerHTML = `<div><b>${it.n} (Ур.${s.l[it.id]})</b><br><small style="color:#a8e063">${it.d}</small></div><button class="buy-btn" ${s.c < cost ? 'disabled' : ''}>${cost} 💰</button>`;
      row.querySelector('button').onclick = () => {
        if (s.c >= cost) { s.c -= cost; s.l[it.id]++; beep(700, 'triangle', 0.15); ui(); drawShop(); drawGuests(); }
      };
      list.appendChild(row);
    });
  }

  function drawQuests() {
    const left = 7200000 - (Date.now() - s.b);
    const bBtn = document.getElementById('claim-bonus-btn');
    bBtn.disabled = left > 0;
    bBtn.innerText = left > 0 ? `Через ${Math.ceil(left / 60000)} м` : 'Забрать';

    document.getElementById('quests-list').innerHTML = quests.map(q => {
      const done = s.qDone[q.id], ok = q.req();
      return `<div class="shop-row"><div><b>${q.n}</b><br><small style="color:#ffd54f">Награда: +${q.r} 💰</small></div>
      <button class="buy-btn" ${done || !ok ? 'disabled' : ''} onclick="window.claimQ('${q.id}')">${done ? '✅ Готово' : ok ? 'Забрать' : 'В процессе'}</button></div>`;
    }).join('');
  }

  window.claimQ = id => {
    const q = quests.find(x => x.id === id);
    if (q && !s.qDone[id] && q.req()) { s.qDone[id] = 1; s.c += q.r; s.tot += q.r; beep(900, 'sine', 0.2); ui(); drawQuests(); }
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
  { n: '👑 Батя Всея Руси', v: 65000 }, { n: '🚜 Серёга', v: 24000 },
  { n: '🤳 Алина ТикТок', v: 9500 }, { n: 🐷 ${name} (Ты), v: Math.floor(s.tot), me: 1 }
  ].sort((a, b) => b.v - a.v);
  document.getElementById('top-list').innerHTML = top.map((p, i) => <div class="top-row ${p.me ? 'me' : ''}"><div><b>#${i + 1}</b> ${p.n}</div><b style="color:#ffd54f">${p.v.toLocaleString('ru-RU')} 💰</b></div>).join('');
  document.getElementById('modal-top').classList.add('open');
  };
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => document.getElementById(b.dataset.close).classList.remove('open'));
  document.getElementById('btn-share').onclick = () => {
  const u = https://t.me{encodeURIComponent('https://t.me')}&text=${encodeURIComponent('Залетай на хутор жарить шашлык и ловить чиназес! 🏡🍖')};
  tg ? tg.openTelegramLink(u) : window.open(u);
  };
  setInterval(() => { if (pas() > 0) { s.c += pas(); s.tot += pas(); ui(); } }, 1000);
  ui(); spawn(0); setTimeout(() => spawn(1), 350);
  });
document.addEventListener('DOMContentLoaded', () => {
  const tg = window.Telegram?.WebApp;
  let name = 'Хуторянин';
  if (tg) {
    tg.expand(); tg.ready();
    if (tg.initDataUnsafe?.user) name = tg.initDataUnsafe.user.first_name;
  }
  document.getElementById('uname').innerText = name;

  let s = JSON.parse(localStorage.getItem('ch_final')) || {
    c: 100, tot: 100, b: 0,
    l: { mangal: 1, house: 1, banya: 0, tractor: 0, bees: 0, greenhouse: 0, cows: 0 }
  };

  let hype = 0, x2 = false, tab = 'active', slots = [null, null];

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
      { id: 'tractor', n: '🚜 Трактор', d: '+160 💰 за заказ', b: 1100 }
    ],
    passive: [
      { id: 'bees', n: '🐝 Пасека', d: '+4 💰/сек', b: 150 },
      { id: 'greenhouse', n: '🍅 Теплица', d: '+12 💰/сек', b: 500 },
      { id: 'cows', n: '🐄 Коровник', d: '+40 💰/сек', b: 1600 }
    ]
  };

  const rew = () => 20 + (s.l.mangal - 1) * 15 + (s.l.house - 1) * 35 + s.l.banya * 75 + s.l.tractor * 160;
  const pas = () => s.l.bees * 4 + s.l.greenhouse * 12 + s.l.cows * 40;
  const cookMs = () => Math.max(400, 1500 - (s.l.mangal - 1) * 150);
  const rank = t => t >= 25000 ? '👑 Босс КФХ' : t >= 5000 ? '🔥 Авторитет' : t >= 1000 ? '🌾 Дачник' : '🏙️ Зумер';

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
          g.st === 'cook' ? `<div class="cook-bar"><div class="cook-fill" style="width:${g.p}%"></div><div class="cook-text">Жарим...</div></div>` :
          `<div class="g-btn ready">✅ Подать (+${val} 💰)</div>`;
        card.innerHTML = `<div class="bubble">${g.o}</div><div class="g-ava">${g.a}</div><div class="g-name">${g.n}</div>${btn}`;
        card.onclick = e => clickSlot(i, val, e);
      }
      box.appendChild(card);
    });
  }

  function clickSlot(i, val, e) {
    const g = slots[i];
    if (!g) return;
    if (g.st === 'wait') {
      g.st = 'cook';
      tg?.HapticFeedback?.impactOccurred('light');
      drawGuests();
      const ms = cookMs();
      const t = setInterval(() => {
        if (!slots[i] || slots[i].st !== 'cook') return clearInterval(t);
        g.p += (100 / ms) * 100;
        if (g.p >= 100) { g.p = 100; g.st = 'ready'; clearInterval(t); tg?.HapticFeedback?.impactOccurred('medium'); }
        drawGuests();
      }, 100);
    } else if (g.st === 'ready') {
      s.c += val; s.tot += val; slots[i] = null;
      tg?.HapticFeedback?.notificationOccurred('success');
      if (!x2 && ++hype >= 5) {
        x2 = true; document.getElementById('scene').classList.add('x2-glow');
        setTimeout(() => { x2 = false; hype = 0; document.getElementById('scene').classList.remove('x2-glow'); ui(); drawGuests(); }, 10000);
      }
      const fly = document.createElement('div');
      fly.className = 'fly-coin'; fly.innerText = `+${val} 💰`;
      fly.style.left = (e.clientX - 25) + 'px'; fly.style.top = (e.clientY - 25) + 'px';
      document.body.appendChild(fly); setTimeout(() => fly.remove(), 750);
      ui(); drawGuests(); setTimeout(() => spawn(i), 400);
    }
  }

  function ui() {
    document.getElementById('coins').innerText = Math.floor(s.c).toLocaleString('ru-RU');
    document.getElementById('passive-rate').innerText = pas();
    document.getElementById('rank-title').innerText = rank(s.tot);
    document.getElementById('hype-label').innerText = x2 ? '⚡ ДВИЖ x2 АКТИВЕН!' : '🔥 Сельский Движ (5 заказов = x2)';
    document.getElementById('hype-count').innerText = x2 ? 'x2' : `${hype}/5`;
    document.getElementById('hype-fill').style.width = (x2 ? 100 : hype * 20) + '%';
    if (s.l.banya) document.getElementById('b-banya').classList.remove('locked');
    if (s.l.tractor) document.getElementById('b-tractor').classList.remove('locked');
    localStorage.setItem('ch_final', JSON.stringify(s));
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
        if (s.c >= cost) { s.c -= cost; s.l[it.id]++; tg?.HapticFeedback?.notificationOccurred('success'); ui(); drawShop(); drawGuests(); }
      };
      list.appendChild(row);
    });
  }

  document.querySelectorAll('.tab').forEach(b => b.onclick = () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    b.classList.add('active'); tab = b.dataset.tab; drawShop();
  });

  function checkBonus() {
    const left = 7200000 - (Date.now() - s.b);
    const btn = document.getElementById('claim-bonus-btn');
    btn.disabled = left > 0;
    btn.innerText = left > 0 ? `Через ${Math.ceil(left / 60000)} мин` : 'Забрать гостинцы (+250 💰)';
  }
  document.getElementById('claim-bonus-btn').onclick = () => { s.c += 250; s.tot += 250; s.b = Date.now(); ui(); checkBonus(); };

  document.getElementById('btn-shop').onclick = () => { drawShop(); document.getElementById('modal-shop').classList.add('open'); };
  document.getElementById('btn-bonus').onclick = () => { checkBonus(); document.getElementById('modal-bonus').classList.add('open'); };
  document.getElementById('btn-top').onclick = () => {
    const top = [
      { n: '👑 Батя Всея Руси', v: 45200 }, { n: '🚜 Серёга', v: 18400 },
      { n: '🤳 Алина ТикТок', v: 7900 }, { n: `🐷 ${name} (Ты)`, v: Math.floor(s.tot), me: 1 }
    ].sort((a, b) => b.v - a.v);
    document.getElementById('top-list').innerHTML = top.map((p, i) => `<div class="top-row ${p.me ? 'me' : ''}"><div><b>#${i + 1}</b> ${p.n}</div><b style="color:#ffd54f">${p.v} 💰</b></div>`).join('');
    document.getElementById('modal-top').classList.add('open');
  };
  document.querySelectorAll('.close-x').forEach(b => b.onclick = () => document.getElementById(b.dataset.close).classList.remove('open'));
  document.getElementById('btn-share').onclick = () => {
    const u = `https://t.me{encodeURIComponent('https://t.me')}&text=${encodeURIComponent('Залетай на хутор жарить шашлык! 🏡🍖')}`;
    tg ? tg.openTelegramLink(u) : window.open(u);
  };

  setInterval(() => { if (pas() > 0) { s.c += pas(); s.tot += pas(); ui(); } }, 1000);
  ui(); spawn(0); setTimeout(() => spawn(1), 350);
});

document.addEventListener('DOMContentLoaded', () => {
  const tg = window.Telegram?.WebApp, $ = id => document.getElementById(id);
  const name = tg?.initDataUnsafe?.user?.first_name || 'Хуторянин';
  if (tg) { tg.expand(); tg.ready(); }
  $('uname').innerText = name;

  const actx = new (window.AudioContext || window.webkitAudioContext)();
  const beep = (f, t = 'sine', d = 0.1) => {
    if (!s.snd) return;
    if (actx.state === 'suspended') actx.resume();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = t; o.frequency.value = f; g.gain.setValueAtTime(0.08, actx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + d);
    o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + d);
  };

  let s = JSON.parse(localStorage.getItem('ch_v3')) || {
    c: 100, tot: 100, ord: 0, b: 0, last: Date.now(), snd: 1, tm: 0, q: {},
    l: { mangal: 1, house: 1, banya: 0, tractor: 0, pool: 0, bees: 0, green: 0, cows: 0 }
  };

  let hype = 0, x2 = false, tab = 'active', slots = [null, null];
  const gNorm = [['Петрович','👨‍🌾','🍺 Квас'],['Алина ТТ','🤳','🍖 Шашлык'],['Председатель','🧔','🫖 Самовар'],['Скуф','🧢','🥟 Драники']];
  const gVip = [['⭐ Инфоцыган','🕶️','🥂 Воздух'],['⭐ Бабушка','👵','🥧 Пирожки'],['⭐ Медведь','🐻','🍯 Мед']];
  const shop = {
    active: [['mangal','🔥 Мангал','+15💰/заказ',60],['house','🏡 Изба','+35💰/заказ',180],['banya','🧖‍♂️ Банька','+75💰/заказ',450],['tractor','🚜 Трактор','+160💰/заказ',1100],['pool','🏊‍♂️ Бассейн','+350💰/заказ',2800]],
    passive: [['bees','🐝 Пасека','+5💰/с',150],['green','🍅 Теплица','+15💰/с',500],['cows','🐄 Коровник','+45💰/с',1600]]
  };
  const quests = [['q1','10 заказов',()=>s.ord>=10,200],['q2','50 заказов',()=>s.ord>=50,1000],['q3','Банька Ур.1',()=>s.l.banya>=1,800],['q4','Трактор Ур.1',()=>s.l.tractor>=1,2500]];

  const rew = () => 20 + (s.l.mangal-1)*15 + (s.l.house-1)*35 + s.l.banya*75 + s.l.tractor*160 + s.l.pool*350;
  const pas = () => s.l.bees*5 + s.l.green*15 + s.l.cows*45;
  const fly = (x, y, txt) => {
    const el = document.createElement('div'); el.className = 'fly-coin'; el.innerText = txt;
    el.style.left = (x-20)+'px'; el.style.top = (y-20)+'px'; document.body.appendChild(el); setTimeout(()=>el.remove(), 700);
  };

  const off = Math.min(7200, Math.floor((Date.now() - s.last) / 1000));
  if (off > 15 && pas() > 0) { s.c += off*pas(); s.tot += off*pas(); $('offline-amount').innerText = `+${off*pas()} 💰`; $('modal-offline').classList.add('open'); }

  const spawn = i => {
    const vip = Math.random() < 0.25, p = (vip ? gVip : gNorm)[Math.floor(Math.random() * (vip ? 3 : 4))];
    slots[i] = { n: p[0], a: p[1], o: p[2], vip, st: 'wait', p: 0, crit: 1 }; drawGuests();
  };

  const drawGuests = () => {
    $('guests-container').innerHTML = '';
    slots.forEach((g, i) => {
      const c = document.createElement('div'); c.className = 'guest-card' + (g?.vip ? ' vip' : '');
      if (!g) c.innerHTML = '<div style="padding:60px 0;opacity:.6">Ждем...</div>';
      else {
        const val = rew() * (g.vip ? 3 : 1) * (x2 ? 2 : 1) * g.crit;
        const b = g.st === 'wait' ? '<div class="g-btn">🔥 Готовить</div>' : g.st === 'cook' ?
          `<div class="cook-bar"><div class="cook-fill" style="width:${g.p}%"></div><div class="cook-text">⚡ Жми на зелёном!</div></div>` :
          `<div class="g-btn ready">✅ +${val} 💰</div>`;
        c.innerHTML = `<div class="bubble">${g.o}</div><div class="g-ava">${g.a}</div><div class="g-name">${g.n}</div>${b}`;
        c.onclick = e => {
          if (g.st === 'wait') {
            g.st = 'cook'; beep(300, 'triangle', 0.08); drawGuests();
            const t = setInterval(() => {
              if (!slots[i] || slots[i].st !== 'cook') return clearInterval(t);
              g.p += 7; if (g.p >= 100) { g.p = 100; g.st = 'ready'; clearInterval(t); beep(600); } drawGuests();
            }, 100);
          } else if (g.st === 'cook') {
            if (g.p >= 65 && g.p <= 95) { g.crit = 3; g.p = 100; g.st = 'ready'; beep(950, 'square', 0.15); fly(e.clientX, e.clientY, '💥 КРИТ x3!'); }
            else { g.p = Math.min(100, g.p + 20); beep(420, 'triangle', 0.05); fly(e.clientX, e.clientY, '🔥'); if (g.p >= 100) g.st = 'ready'; }
            drawGuests();
          } else if (g.st === 'ready') {
            s.c += val; s.tot += val; s.ord++; slots[i] = null; beep(880, 'sine', 0.15);
            if (!x2 && ++hype >= 5) { x2 = true; beep(1050, 'square', 0.2); setTimeout(() => { x2 = false; hype = 0; ui(); drawGuests(); }, 10000); }
            fly(e.clientX, e.clientY, `+${val} 💰`); ui(); drawGuests(); setTimeout(() => spawn(i), 350);
          }
        };
      }
      $('guests-container').appendChild(c);
    });
  };

  const ui = () => {
    $('coins').innerText = Math.floor(s.c); $('passive-rate').innerText = pas();
    $('rank-title').innerText = s.tot >= 30000 ? '👑 Босс КФХ' : s.tot >= 6000 ? '🔥 Авторитет' : s.tot >= 1200 ? '🌾 Дачник' : '🏙️ Зумер';
    $('hype-label').innerText = x2 ? '⚡ ДВИЖ x2!' : '🔥 Движ (5 = x2)'; $('hype-count').innerText = x2 ? 'x2' : `${hype}/5`;
    $('hype-fill').style.width = (x2 ? 100 : hype * 20) + '%';
    $('btn-sound').innerText = s.snd ? '🔊' : '🔇'; $('btn-time').innerText = ['☀️','🌅','🌙'][s.tm];
    $('scene').className = 'scene ' + ['day','sunset','night'][s.tm] + (x2 ? ' x2-glow' : '');
    ['banya','tractor','pool'].forEach(k => { if (s.l[k]) $('b-'+k).classList.remove('locked'); });
    s.last = Date.now(); localStorage.setItem('ch_v3', JSON.stringify(s));
  };

  const drawShop = () => {
    $('shop-list').innerHTML = '';
    shop[tab].forEach(([id, n, d, b]) => {
      const cost = Math.floor(b * Math.pow(1.55, s.l[id])), r = document.createElement('div'); r.className = 'shop-row';
      r.innerHTML = `<div><b>${n} (Ур.${s.l[id]})</b><br><small style="color:#a8e063">${d}</small></div><button class="buy-btn" ${s.c<cost?'disabled':''}>${cost} 💰</button>`;
      r.querySelector('button').onclick = () => { if (s.c >= cost) { s.c -= cost; s.l[id]++; beep(700); ui(); drawShop(); drawGuests(); } };
      $('shop-list').appendChild(r);
    });
  };

  const drawQuests = () => {
    const left = 7200000 - (Date.now() - s.b);
    $('claim-bonus-btn').disabled = left > 0; $('claim-bonus-btn').innerText = left > 0 ? `${Math.ceil(left/60000)} м` : 'Забрать';
    $('quests-list').innerHTML = quests.map(([id, n, req, r]) => `<div class="shop-row"><div><b>${n}</b><br><small style="color:#ffd54f">+${r} 💰</small></div>
      <button class="buy-btn" ${s.q[id]||!req()?'disabled':''} onclick="clQ('${id}',${r})">${s.q[id]?'✅':req()?'Забрать':'Ждем'}</button></div>`).join('');
  };
  window.clQ = (id, r) => { if (!s.q[id]) { s.q[id] = 1; s.c += r; s.tot += r; beep(900); ui(); drawQuests(); } };

  $('claim-bonus-btn').onclick = () => { s.c += 300; s.tot += 300; s.b = Date.now(); beep(900); ui(); drawQuests(); };
  $('btn-sound').onclick = () => { s.snd = !s.snd; ui(); }; $('btn-time').onclick = () => { s.tm = (s.tm + 1) % 3; ui(); };
  document.querySelectorAll('.tab').forEach(b => b.onclick = () => { document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active')); b.classList.add('active'); tab = b.dataset.tab; drawShop(); });
  $('btn-shop').onclick = () => { drawShop(); $('modal-shop').classList.add('open'); };
  $('btn-quests').onclick = () => { drawQuests(); $('modal-quests').classList.add('open'); };
  $('btn-top').onclick = () => {
    const top = [{n:'👑 Батя',v:65000},{n:'🚜 Серёга',v:24000},{n:'🤳 Алина ТТ',v:9500},{n:`🐷 ${name}`,v:Math.floor(s.tot),me:1}].sort((a,b)=>b.v-a.v);
    $('top-list').innerHTML = top.map((p,i)=>`<div class="top-row ${p.me?'me':''}"><div><b>#${i+1}</b> ${p.n}</div><b>${p.v} 💰</b></div>`).join('');
    $('modal-top').classList.add('open');
  };
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => $(b.dataset.close).classList.remove('open'));
  $('btn-share').onclick = () => { const u = `https://t.me{encodeURIComponent('https://t.me')}&text=${encodeURIComponent('Залетай на хутор! 🏡🍖')}`; tg ? tg.openTelegramLink(u) : window.open(u); };

  // Случайный летающий бонус каждые 18 секунд
  setInterval(() => {
    const ev = $('event-target'); ev.innerText = ['🛸','🐔','🐗'][Math.floor(Math.random()*3)];
    ev.style.display = 'block'; setTimeout(() => ev.style.display = 'none', 5800);
    ev.onclick = e => { const b = rew() * 5; s.c += b; s.tot += b; ev.style.display = 'none'; beep(1100, 'square', 0.2); fly(e.clientX, e.clientY, `🎁 +${b} 💰`); ui(); };
  }, 18000);

  setInterval(() => { if (pas() > 0) { s.c += pas(); s.tot += pas(); ui(); } }, 1000);
  ui(); spawn(0); setTimeout(() => spawn(1), 350);
});

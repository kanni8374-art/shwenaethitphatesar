(function () {
  const cfg = window.INV_CONFIG || {};
  const myanmarDigits = ['၀','၁','၂','၃','၄','၅','၆','၇','၈','၉'];
  const toMM = (n) => String(n).replace(/\d/g, d => myanmarDigits[Number(d)]);

  let audioCtx = null, musicTimer = null, musicOn = false;
  let autoScrollOn = false, autoScrollRaf = null, lastTs = 0;

  const THEME_PARTICLES = {
    royal: {
      sealStops: ['#FFF4CC', '#E2BF72', '#B2842C'],
      items: [{ type: 'dust', color: '#E8C56E', dir: 'fall', count: 10 }, { type: 'heart', color: '#E2B665', dir: 'rise', count: 5 }]
    },
    emerald: {
      sealStops: ['#F8F2D6', '#D9BA6F', '#8E7434'],
      items: [{ type: 'butterfly', color: '#E6C87E', dir: 'rise', count: 5 }, { type: 'dust', color: '#DCE9D5', dir: 'fall', count: 9 }]
    },
    midnight: {
      sealStops: ['#FFFFFF', '#D2DEF0', '#8EA4C8'],
      items: [{ type: 'dust', color: '#DCE7F7', dir: 'fall', count: 12 }, { type: 'heart', color: '#B9CCE8', dir: 'rise', count: 4 }]
    },
    ivory: {
      sealStops: ['#FFF8EA', '#DFC08E', '#A88249'],
      items: [{ type: 'butterfly', color: '#C69D59', dir: 'rise', count: 5 }, { type: 'heart', color: '#D6A87C', dir: 'rise', count: 4 }, { type: 'dust', color: '#CFA968', dir: 'fall', count: 6 }]
    }
  };

  function showToast(msg) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(t._tid);
    t._tid = setTimeout(() => t.classList.add('hidden'), 2600);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast('✓ Copy ကူးပြီးပါပြီ')).catch(() => fallbackCopy(text));
    } else fallbackCopy(text);
  }
  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); showToast('✓ Copy ကူးပြီးပါပြီ'); } catch (e) {}
    document.body.removeChild(ta);
  }

  // Personalize guest name from ?to= URL parameter
  function applyGuestFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const raw = (params.get('to') || params.get('guest') || '').trim();
    const guest = raw || 'ဧည့်သည်တော် နှင့် မိသားစု';
    const withSuffix = guest.endsWith('ထံသို့') ? guest : guest + 'ထံသို့';
    const envEl = document.getElementById('invEnvelopeGuest');
    if (envEl) envEl.textContent = withSuffix;
    document.querySelectorAll('.guest-inline').forEach(el => { el.textContent = guest; });
  }

  function particleSvg(type, color, size) {
    if (type === 'heart') return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}" opacity="0.82"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`;
    if (type === 'butterfly') return `<svg class="inv-butterfly" width="${size + 4}" height="${size + 4}" viewBox="0 0 32 32" fill="${color}" opacity="0.82"><path d="M16 15C13 9 5 6 4 12c-.7 4.2 3.2 7.5 7 7.5-2.8 1.5-4.5 4.8-2.5 7.2 2.2 2.5 6.2.3 7.5-4.2 1.3 4.5 5.3 6.7 7.5 4.2 2-2.4.3-5.7-2.5-7.2 3.8 0 7.7-3.3 7-7.5-1-6-9-3-12 3z"/></svg>`;
    return `<svg width="${size}" height="${size}" viewBox="0 0 20 20" fill="${color}" opacity="0.85"><path d="M10 0L12.2 7.8L20 10L12.2 12.2L10 20L7.8 12.2L0 10L7.8 7.8Z"/></svg>`;
  }

  function initParticles() {
    const layer = document.getElementById('invParticleLayer');
    const pCfg = THEME_PARTICLES[cfg.particles] || THEME_PARTICLES.royal;
    const stops = document.querySelectorAll('#sealHeartGrad stop');
    if (stops.length === 3) {
      stops[0].setAttribute('stop-color', pCfg.sealStops[0]);
      stops[1].setAttribute('stop-color', pCfg.sealStops[1]);
      stops[2].setAttribute('stop-color', pCfg.sealStops[2]);
    }
    let html = '', seed = 7;
    pCfg.items.forEach(group => {
      for (let i = 0; i < group.count; i++) {
        seed = (seed * 9301 + 49297) % 233280; const r1 = seed / 233280;
        seed = (seed * 9301 + 49297) % 233280; const r2 = seed / 233280;
        seed = (seed * 9301 + 49297) % 233280; const r3 = seed / 233280;
        const leftPct = Math.round(4 + r1 * 92);
        const dur = (9 + r2 * 7).toFixed(1);
        const delay = (-r3 * 12).toFixed(1);
        const size = group.type === 'dust' ? Math.round(7 + r2 * 6) : Math.round(13 + r2 * 6);
        const sway = Math.round((r1 - 0.5) * 40) + 'px';
        const anim = group.dir === 'rise' ? 'particleRise' : 'particleFall';
        html += `<div class="inv-particle" style="left:${leftPct}%; --sway:${sway}; --p-op:${group.type === 'dust' ? 0.72 : 0.82}; animation:${anim} ${dur}s linear ${delay}s infinite;">${particleSvg(group.type, group.color, size)}</div>`;
      }
    });
    layer.innerHTML = html;
  }

  function spawnSealHeartBurst() {
    const stage = document.getElementById('sealStage');
    const pCfg = THEME_PARTICLES[cfg.particles] || THEME_PARTICLES.royal;
    [-52, -26, 0, 26, 52].forEach((dx, idx) => {
      const el = document.createElement('span');
      el.className = 'mini-heart-burst';
      el.style.setProperty('--dx', dx + 'px');
      el.style.animationDelay = (idx * 0.06) + 's';
      el.innerHTML = particleSvg('heart', pCfg.sealStops[1], 14 + (idx % 2) * 4);
      stage.appendChild(el);
      setTimeout(() => el.remove(), 1100);
    });
  }

  function startMusic() {
    const lbl = document.getElementById('musicLabel');
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      musicOn = true;
      if (lbl) lbl.textContent = 'တေးဂီတ ပိတ်';
      const notes = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 392.00, 329.63];
      let step = 0;
      const play = () => {
        if (!musicOn) return;
        const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
        osc.type = 'sine'; osc.frequency.value = notes[step++ % notes.length];
        gain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.04, audioCtx.currentTime + 0.12);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 1.6);
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.start(); osc.stop(audioCtx.currentTime + 1.65);
      };
      play();
      clearInterval(musicTimer);
      musicTimer = setInterval(play, 1150);
    } catch (e) {}
  }
  function stopMusic() {
    musicOn = false; clearInterval(musicTimer); musicTimer = null;
    const lbl = document.getElementById('musicLabel');
    if (lbl) lbl.textContent = 'တေးဂီတ ဖွင့်';
  }

  function updateAutoScrollBtn() {
    const lbl = document.getElementById('autoScrollLabel');
    if (lbl) lbl.textContent = autoScrollOn ? 'Auto-Scroll: ဖွင့်' : 'Auto-Scroll: ပိတ်';
  }
  function startAutoScroll() {
    stopAutoScroll();
    autoScrollOn = true; updateAutoScrollBtn();
    lastTs = performance.now();
    const tick = (now) => {
      if (!autoScrollOn) return;
      const dt = Math.min(50, now - lastTs); lastTs = now;
      window.scrollBy(0, (28 * dt) / 1000);
      if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) { stopAutoScroll(); return; }
      autoScrollRaf = requestAnimationFrame(tick);
    };
    autoScrollRaf = requestAnimationFrame(tick);
  }
  function stopAutoScroll() {
    autoScrollOn = false;
    if (autoScrollRaf) { cancelAnimationFrame(autoScrollRaf); autoScrollRaf = null; }
    updateAutoScrollBtn();
  }

  // Graceful hero video loader: plays MP4 if present in assets/videos/, falls back to Ken Burns portrait silently
  function initHeroVideo() {
    const vid = document.getElementById('heroVideo');
    const fallbackImg = document.getElementById('heroFallbackImg');
    if (!vid || !fallbackImg) return;
    vid.addEventListener('canplay', () => {
      vid.classList.remove('hidden');
      fallbackImg.classList.add('hidden');
      vid.play().catch(() => {});
    });
    vid.addEventListener('error', () => {
      vid.classList.add('hidden');
      fallbackImg.classList.remove('hidden');
    });
  }

  function openEnvelope() {
    const overlay = document.getElementById('invEnvelopeOverlay');
    const content = document.getElementById('invContent');
    const sealBtn = document.getElementById('openSealBtn');
    const layer = document.getElementById('invParticleLayer');
    const bar = document.getElementById('floatingControls');

    if (!musicOn) startMusic();
    sealBtn.classList.add('heart-flying');
    spawnSealHeartBurst();

    setTimeout(() => overlay.classList.add('opened'), 380);
    setTimeout(() => {
      overlay.classList.add('hidden');
      sealBtn.classList.remove('heart-flying');
      content.classList.remove('hidden');
      layer.classList.remove('hidden');
      bar.classList.remove('hidden');
      const vid = document.getElementById('heroVideo');
      if (vid && !vid.classList.contains('hidden')) vid.play().catch(() => {});
      window.scrollTo({ top: 0 });
      setTimeout(() => startAutoScroll(), 600);
    }, 820);
  }

  function updateCountdown() {
    const target = new Date(cfg.dateIso || '2027-02-22T09:00:00+06:30').getTime();
    const diff = Math.max(0, target - Date.now());
    document.getElementById('cdDays').textContent = toMM(Math.floor(diff / 86400000));
    document.getElementById('cdHours').textContent = toMM(Math.floor((diff % 86400000) / 3600000));
    document.getElementById('cdMins').textContent = toMM(Math.floor((diff % 3600000) / 60000));
    document.getElementById('cdSecs').textContent = toMM(Math.floor((diff % 60000) / 1000));
  }

  // Wishes
  const wishes = [
    { name: 'ကိုသန့်ဇင် နှင့် မမြတ်သူ', status: 'တက်ရောက်မည်', count: '၂ ဦး', wish: 'မင်္ဂလာအပေါင်းနဲ့ ပြည့်စုံပြီး ထာဝရ ပျော်ရွှင်ချမ်းမြေ့ကြပါစေ။' },
    { name: 'ဒေါ်ခင်စန္ဒာ', status: 'ဆုတောင်းပို့မည်', count: '၁ ဦး', wish: 'အရာရာ အဆင်ပြေချောမွေ့ပြီး ကျက်သရေမင်္ဂလာ ပြည့်စုံပါစေ။' }
  ];
  function renderWishes() {
    const list = document.getElementById('wishesList');
    if (!list) return;
    list.innerHTML = wishes.map(w => `
      <div class="p-3 rounded-xl text-xs space-y-1" style="background-color: var(--inv-bg);">
        <div class="flex items-center justify-between gap-2">
          <strong style="color: var(--inv-primary);">${w.name}</strong>
          <span class="px-2 py-0.5 rounded-full text-[10px] font-bold" style="background-color: var(--hairline); color: var(--inv-primary);">${w.status} · ${w.count}</span>
        </div>
        <p style="color: var(--inv-muted);">${w.wish}</p>
      </div>
    `).join('');
  }

  // Wire listeners
  document.getElementById('openSealBtn').addEventListener('click', openEnvelope);
  document.getElementById('openEnvelopeTextBtn').addEventListener('click', openEnvelope);
  document.getElementById('musicToggleBtn').addEventListener('click', () => musicOn ? stopMusic() : startMusic());
  document.getElementById('autoScrollToggleBtn').addEventListener('click', () => autoScrollOn ? stopAutoScroll() : startAutoScroll());
  ['wheel', 'touchstart', 'pointerdown'].forEach(ev => window.addEventListener(ev, () => { if (autoScrollOn) stopAutoScroll(); }, { passive: true }));

  document.getElementById('toggleGiftBtn').addEventListener('click', () => document.getElementById('giftPanel').classList.toggle('hidden'));
  document.querySelectorAll('[data-copy-text]').forEach(b => b.addEventListener('click', () => copyText(b.dataset.copyText)));
  document.getElementById('saveCalendarBtn').addEventListener('click', () => showToast('✓ ပွဲရက်ကို ပြက္ခဒိန်မှတ်သားပြီးပါပြီ'));

  document.querySelectorAll('.gallery-thumb').forEach(btn => {
    btn.addEventListener('click', () => {
      document.getElementById('lightboxImg').src = btn.dataset.src;
      const lb = document.getElementById('lightboxModal');
      lb.classList.remove('hidden'); lb.classList.add('flex');
    });
  });
  document.getElementById('closeLightboxBtn').addEventListener('click', () => {
    const lb = document.getElementById('lightboxModal');
    lb.classList.add('hidden'); lb.classList.remove('flex');
  });

  document.getElementById('rsvpForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('rsvpName').value.trim();
    const status = document.getElementById('rsvpStatus').value;
    const count = document.getElementById('rsvpCount').value;
    const wish = document.getElementById('rsvpWish').value.trim();
    if (!name || !wish) return;
    wishes.unshift({ name, status, count, wish });
    renderWishes();
    e.target.reset();
    showToast('✦ ဆုမွန်ကောင်းစာ ပေးပို့ပြီးပါပြီ');
  });

  applyGuestFromUrl();
  initParticles();
  initHeroVideo();
  renderWishes();
  updateCountdown();
  setInterval(updateCountdown, 1000);
  if (window.lucide) window.lucide.createIcons();
})();

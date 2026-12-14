(function () {
  const cfg = window.INV_CONFIG || {};
  const isWedding = /^w\d/i.test(cfg.code || cfg.id || '') || /\/wedding-/i.test(location.pathname);
  const isBirthday = /^b\d/i.test(cfg.code || cfg.id || '') || /\/birthday-/i.test(location.pathname);
  const isAutoExperience = true;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const myanmarDigits = ['၀','၁','၂','၃','၄','၅','၆','၇','၈','၉'];
  const toMM = (n) => String(n).replace(/\d/g, d => myanmarDigits[Number(d)]);

  let audioCtx = null, musicTimer = null;
  const SCRIPT_BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/assets\/js\/invitation\.js.*$/, '') : '';
  let autoScrollOn = false, autoScrollRaf = null, lastTs = 0, scrollAccumulator = 0;

  const THEME_PARTICLES = {
    royal: {
      sealStops: ['#FFF4CC', '#E2BF72', '#B2842C'],
      items: [
        { type: 'petal', color: '#C9384F', shade: '#82182B', dir: 'petal', count: 8 },
        { type: 'petal', color: '#F2B8B5', shade: '#D4767C', dir: 'petal', count: 4 },
        { type: 'dust', color: '#F5D47A', dir: 'fall', count: 9 },
        { type: 'dust', color: '#E9EEF6', dir: 'fall', count: 4 },
        { type: 'heart', color: '#E6A85C', shade: '#C94B61', dir: 'rise', count: 4 },
        { type: 'cupid', color: '#F5D27A', shade: '#D94B64', dir: 'cupid', count: 2 },
        { type: 'dove', color: '#FFF6E3', shade: '#E8C676', dir: 'dove', count: 2 }
      ]
    },
    emerald: {
      sealStops: ['#F8F2D6', '#D9BA6F', '#8E7434'],
      items: [
        { type: 'petal', color: '#F6C7BE', shade: '#D98680', dir: 'petal', count: 7 },
        { type: 'petal', color: '#F3DFC1', shade: '#CFA76E', dir: 'petal', count: 4 },
        { type: 'dust', color: '#F0D07A', dir: 'fall', count: 8 },
        { type: 'dust', color: '#DCECE2', dir: 'fall', count: 5 },
        { type: 'heart', color: '#E8B89A', shade: '#D48A78', dir: 'rise', count: 4 },
        { type: 'cupid', color: '#EED082', shade: '#E28C88', dir: 'cupid', count: 2 },
        { type: 'dove', color: '#FFFFFF', shade: '#D9BA6F', dir: 'dove', count: 2 }
      ]
    },
    midnight: {
      sealStops: ['#FFFFFF', '#D2DEF0', '#8EA4C8'],
      items: [
        { type: 'petal', color: '#E8B4C4', shade: '#A66A82', dir: 'petal', count: 6 },
        { type: 'petal', color: '#DCE8FA', shade: '#9DB7DB', dir: 'petal', count: 4 },
        { type: 'dust', color: '#E8F0FC', dir: 'fall', count: 9 },
        { type: 'dust', color: '#F3D98C', dir: 'fall', count: 5 },
        { type: 'heart', color: '#C6DAF6', shade: '#8FAED9', dir: 'rise', count: 4 },
        { type: 'cupid', color: '#E6EFFC', shade: '#E598B2', dir: 'cupid', count: 2 },
        { type: 'dove', color: '#F7FAFF', shade: '#B9CCE8', dir: 'dove', count: 2 }
      ]
    },
    ivory: {
      sealStops: ['#FFF8EA', '#DFC08E', '#A88249'],
      items: [
        { type: 'petal', color: '#F4B6C2', shade: '#D67B90', dir: 'petal', count: 8 },
        { type: 'petal', color: '#F7DFC4', shade: '#D8A677', dir: 'petal', count: 4 },
        { type: 'dust', color: '#E6BE6A', dir: 'fall', count: 8 },
        { type: 'dust', color: '#ECEFF4', dir: 'fall', count: 4 },
        { type: 'heart', color: '#E58FA2', shade: '#C9697F', dir: 'rise', count: 4 },
        { type: 'cupid', color: '#D9AE62', shade: '#E28397', dir: 'cupid', count: 2 },
        { type: 'dove', color: '#FFFBF2', shade: '#D4B06A', dir: 'dove', count: 2 }
      ]
    },
    ahlu: {
      sealStops: ['#FFF4CC', '#E2BF72', '#B2842C'],
      items: [{ type: 'dust', color: '#E8C56E', dir: 'fall', count: 14 }]
    },
    birthday: {
      sealStops: ['#FFF6DA', '#E4BE72', '#B58334'],
      items: [
        { type: 'balloon', color: '#E2BE74', shade: '#B08030', dir: 'balloon', count: 4 },
        { type: 'balloon', color: '#E7B5B0', shade: '#BC7772', dir: 'balloon', count: 3 },
        { type: 'balloon', color: '#FDF6EC', shade: '#DCC7AE', dir: 'balloon', count: 3 },
        { type: 'dust', color: '#E6C275', dir: 'fall', count: 8 }
      ]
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
    const raw = (params.get('to') || params.get('guest') || '').replace(/_/g, ' ').trim();
    if (!raw) return; // Keep the custom default guest name already rendered inside the HTML
    const withSuffix = raw.endsWith('ထံသို့') ? raw : raw + 'ထံသို့';
    const envEl = document.getElementById('invEnvelopeGuest');
    if (envEl) envEl.textContent = withSuffix;
    document.querySelectorAll('.guest-inline').forEach(el => { el.textContent = raw; });
  }

  let balloonUid = 0;
  function ensureParticleStyles() {
    if (document.getElementById('sntRomanticParticleCss')) return;
    const st = document.createElement('style');
    st.id = 'sntRomanticParticleCss';
    st.textContent = `
      @keyframes sntPetalDrift {
        0%   { transform: translate3d(0, -10vh, 0) rotate(0deg) rotateY(0deg); opacity: 0; }
        10%  { opacity: var(--p-op, 0.85); }
        50%  { transform: translate3d(var(--sway, 36px), 48vh, 0) rotate(160deg) rotateY(180deg); opacity: var(--p-op, 0.85); }
        88%  { opacity: var(--p-op, 0.8); }
        100% { transform: translate3d(calc(var(--sway, 36px) * -0.5), 112vh, 0) rotate(330deg) rotateY(360deg); opacity: 0; }
      }
      @keyframes sntDoveGlide {
        0%   { transform: translate3d(-16vw, 0, 0) scale(0.92) rotate(-6deg); opacity: 0; }
        12%  { opacity: var(--p-op, 0.88); }
        50%  { transform: translate3d(48vw, -28px, 0) scale(1.04) rotate(4deg); opacity: var(--p-op, 0.9); }
        88%  { opacity: var(--p-op, 0.85); }
        100% { transform: translate3d(114vw, -56px, 0) scale(0.95) rotate(-4deg); opacity: 0; }
      }
      @keyframes sntCupidFloat {
        0%   { transform: translate3d(0, 108vh, 0) rotate(-14deg) scale(0.9); opacity: 0; }
        15%  { opacity: var(--p-op, 0.86); }
        50%  { transform: translate3d(var(--sway, 28px), 48vh, 0) rotate(6deg) scale(1.05); opacity: var(--p-op, 0.9); }
        85%  { opacity: var(--p-op, 0.82); }
        100% { transform: translate3d(calc(var(--sway, 28px) * -0.4), -14vh, 0) rotate(-10deg) scale(0.95); opacity: 0; }
      }
      @keyframes sntWingBeat {
        0%, 100% { transform: scaleY(1); }
        50%      { transform: scaleY(0.76); }
      }
      .snt-dove-svg { animation: sntWingBeat 1.25s ease-in-out infinite; transform-origin: center; }
    `;
    document.head.appendChild(st);
  }

  function particleSvg(type, color, size, shade) {
    if (type === 'balloon') {
      const gid = 'bln_' + (++balloonUid);
      const bw = Math.round(size * 1.05);
      const bh = Math.round(size * 1.95);
      const c2 = shade || '#B68B35';
      return `<svg class="inv-balloon" width="${bw}" height="${bh}" viewBox="0 0 46 86" fill="none"><defs><radialGradient id="${gid}" cx="34%" cy="28%" r="68%"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.95"/><stop offset="28%" stop-color="${color}"/><stop offset="100%" stop-color="${c2}"/></radialGradient></defs><path d="M23 49 C20 58, 27 66, 22 75 C19 80, 23 84, 24 86" stroke="#D8B36A" stroke-width="1.25" stroke-linecap="round" opacity="0.85"/><path d="M20.5 48 L25.5 48 L23 51.5 Z" fill="${c2}"/><ellipse cx="23" cy="25" rx="18" ry="22.5" fill="url(#${gid})"/><ellipse cx="16.5" cy="16.5" rx="4.2" ry="7.2" transform="rotate(-22 16.5 16.5)" fill="#FFFFFF" opacity="0.48"/></svg>`;
    }
    if (type === 'petal') {
      const gid = 'ptl_' + (++balloonUid);
      const c2 = shade || color;
      return `<svg width="${size}" height="${Math.round(size * 1.25)}" viewBox="0 0 28 36" fill="none"><defs><radialGradient id="${gid}" cx="35%" cy="25%" r="75%"><stop offset="0%" stop-color="#FFF5F5" stop-opacity="0.72"/><stop offset="35%" stop-color="${color}"/><stop offset="100%" stop-color="${c2}"/></radialGradient></defs><path d="M14 2 C22 6, 27 16, 23 26 C20 32, 16 35, 14 35 C12 35, 8 32, 5 26 C1 16, 6 6, 14 2 Z" fill="url(#${gid})" opacity="0.9"/><path d="M14 6 C15 14, 15 24, 14 33" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="0.9" stroke-linecap="round"/></svg>`;
    }
    if (type === 'cupid') {
      const gid = 'cpd_' + (++balloonUid);
      const hCol = shade || '#D94B64';
      const w = Math.round(size * 1.75), h = Math.round(size * 1.35);
      return `<svg width="${w}" height="${h}" viewBox="0 0 44 34" fill="none"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FFF2CC"/><stop offset="50%" stop-color="${color}"/><stop offset="100%" stop-color="${hCol}"/></linearGradient></defs><path d="M5 29 L37 6" stroke="${color}" stroke-width="1.9" stroke-linecap="round"/><path d="M33 5 L39 5 L37 11" fill="${color}"/><path d="M4 26 L9 25 L8 30 L3 31 Z" fill="${color}" opacity="0.9"/><path d="M22 25.5 L20.7 24.3 C16.3 20.3 13.5 17.7 13.5 14.6 C13.5 12 15.5 10 18.1 10 C19.6 10 21 10.7 22 11.8 C23 10.7 24.4 10 25.9 10 C28.5 10 30.5 12 30.5 14.6 C30.5 17.7 27.7 20.3 23.3 24.3 L22 25.5 Z" fill="url(#${gid})" opacity="0.92"/></svg>`;
    }
    if (type === 'dove') {
      const gid = 'dv_' + (++balloonUid);
      const c2 = shade || '#E6C87E';
      const w = Math.round(size * 1.9), h = Math.round(size * 1.35);
      return `<svg class="snt-dove-svg" width="${w}" height="${h}" viewBox="0 0 48 34" fill="none"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${color}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs><path d="M4 22 C11 19, 16 14, 21 6 C23 11, 26 15, 31 15 C34 15, 37 13, 39 11 C40 12, 42 13, 44 13.5 C42 15, 40 16, 38 17 C36 22, 29 26, 20 25 C14 24.5, 9 27, 4 29 C7 26, 7 24, 4 22 Z" fill="url(#${gid})" opacity="0.92"/><path d="M17 16 C12 9, 10 4, 15 3 C20 2.5, 24 8, 25 14" fill="${color}" opacity="0.72"/></svg>`;
    }
    if (type === 'heart') {
      const gid = 'hrt_' + (++balloonUid);
      const c2 = shade || color;
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FFF4E6" stop-opacity="0.85"/><stop offset="40%" stop-color="${color}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" fill="url(#${gid})" opacity="0.86"/></svg>`;
    }
    if (type === 'butterfly') return `<svg class="inv-butterfly" width="${size + 4}" height="${size + 4}" viewBox="0 0 32 32" fill="${color}" opacity="0.82"><path d="M16 15C13 9 5 6 4 12c-.7 4.2 3.2 7.5 7 7.5-2.8 1.5-4.5 4.8-2.5 7.2 2.2 2.5 6.2.3 7.5-4.2 1.3 4.5 5.3 6.7 7.5 4.2 2-2.4.3-5.7-2.5-7.2 3.8 0 7.7-3.3 7-7.5-1-6-9-3-12 3z"/></svg>`;
    return `<svg width="${size}" height="${size}" viewBox="0 0 20 20" fill="${color}" opacity="0.9"><path d="M10 0L12.2 7.8L20 10L12.2 12.2L10 20L7.8 12.2L0 10L7.8 7.8Z"/></svg>`;
  }

  function initParticles() {
    ensureParticleStyles();
    const layer = document.getElementById('invParticleLayer');
    if (!layer) return;
    const pCfg = THEME_PARTICLES[cfg.particles] || THEME_PARTICLES.royal;
    const stops = document.querySelectorAll('#sealHeartGrad stop');
    if (stops.length === 3) {
      stops[0].setAttribute('stop-color', pCfg.sealStops[0]);
      stops[1].setAttribute('stop-color', pCfg.sealStops[1]);
      stops[2].setAttribute('stop-color', pCfg.sealStops[2]);
    }
    let html = '', seed = 11;
    pCfg.items.forEach(group => {
      for (let i = 0; i < group.count; i++) {
        seed = (seed * 9301 + 49297) % 233280; const r1 = seed / 233280;
        seed = (seed * 9301 + 49297) % 233280; const r2 = seed / 233280;
        seed = (seed * 9301 + 49297) % 233280; const r3 = seed / 233280;
        const leftPct = Math.round(4 + r1 * 92);
        const isBalloon = group.type === 'balloon';
        const isDove = group.type === 'dove';
        const isPetal = group.type === 'petal';
        const isCupid = group.type === 'cupid';
        const dur = isBalloon ? (13.5 + r2 * 6.5).toFixed(1)
          : isDove ? (15 + r2 * 7).toFixed(1)
          : isPetal ? (10 + r2 * 6).toFixed(1)
          : isCupid ? (13 + r2 * 5).toFixed(1)
          : (8.5 + r2 * 6.5).toFixed(1);
        const delay = isBalloon ? (-((i * 2.4 + r3 * 3.5) % 16)).toFixed(1) : (-r3 * 14).toFixed(1);
        const size = isBalloon ? Math.round(34 + r2 * 16)
          : group.type === 'dust' ? Math.round(7 + r2 * 7)
          : isPetal ? Math.round(15 + r2 * 9)
          : isCupid ? Math.round(16 + r2 * 5)
          : isDove ? Math.round(17 + r2 * 6)
          : Math.round(13 + r2 * 6);
        const sway = Math.round((r1 - 0.5) * (isPetal ? 76 : 44)) + 'px';
        const anim = isBalloon ? 'balloonRise'
          : isDove ? 'sntDoveGlide'
          : isPetal ? 'sntPetalDrift'
          : isCupid ? 'sntCupidFloat'
          : (group.dir === 'rise' ? 'particleRise' : 'particleFall');
        const op = isBalloon ? 0.92 : (group.type === 'dust' ? 0.78 : 0.86);
        const posStyle = isDove
          ? `left:0; top:${Math.round(16 + (i * 34 + r2 * 18) % 62)}vh;`
          : `left:${leftPct}%;`;
        html += `<div class="inv-particle" style="${posStyle} --sway:${sway}; --p-op:${op}; animation:${anim} ${dur}s linear ${delay}s infinite;">${particleSvg(group.type, group.color, size, group.shade)}</div>`;
      }
    });
    layer.innerHTML = html;
  }

  function spawnSealHeartBurst() {
    const stage = document.getElementById('sealStage');
    if (!stage) return;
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

  function getWeddingAudioUrl() {
    if (cfg.audio) return cfg.audio;
    const themeKey = String(cfg.code || cfg.id || '');
    if (themeKey.startsWith('w') || /wedding-/i.test(window.location.pathname)) {
      return (SCRIPT_BASE || '') + 'assets/audio/wedding_theme.mp3';
    }
    return '';
  }

  const musicButton = document.getElementById('musicToggleBtn');
  const soundPill = document.getElementById('videoSoundPill');
  const trackUrl = getWeddingAudioUrl();
  const videoSound = !isWedding && cfg.videoHasAudio && document.getElementById('heroVideo');
  const musicMedia = videoSound || (trackUrl ? new Audio() : null);
  let musicState = 'off';
  let playAttempt = 0;

  function setMusicState(state) {
    musicState = state;
    const name = videoSound ? 'အသံ' : 'တေးဂီတ';
    const action = {off: 'ဖွင့်', loading: 'ရယူနေသည်…', playing: 'ပိတ်', error: 'ပြန်ဖွင့်'}[state];
    for (const control of [musicButton, soundPill]) {
      if (!control) continue;
      control.setAttribute('aria-pressed', String(state === 'playing'));
      const label = control.querySelector('span');
      if (label) label.textContent = name + ' ' + action;
    }
  }

  if (musicMedia) {
    if (!videoSound) {
      musicMedia.preload = 'none';
      musicMedia.loop = true;
      musicMedia.volume = 0.58;
      musicMedia.src = trackUrl;
    }
    musicMedia.addEventListener('playing', () => {
      if (musicState === 'loading' && !musicMedia.muted) setMusicState('playing');
    });
    musicMedia.addEventListener('waiting', () => {
      if (musicState === 'playing') setMusicState('loading');
    });
    musicMedia.addEventListener('pause', () => {
    if (!isAutoExperience)   if (musicMedia.paused && musicState === 'playing') stopMusic();
    });
    musicMedia.addEventListener('error', () => {
      if (musicState !== 'off') setMusicState('error');
    });
  }

  async function startMusic() {
    const attempt = ++playAttempt;
    setMusicState('loading');
    try {
      if (musicMedia) {
        if (musicMedia.error) musicMedia.load();
        musicMedia.muted = false;
        await musicMedia.play();
      } else {
        audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
        await audioCtx.resume();
        if (attempt !== playAttempt) return;
        if (audioCtx.state !== 'running') throw new Error('Audio suspended');
        const notes = [261.63, 293.66, 329.63, 392, 440, 523.25, 392, 329.63];
        let step = 0;
        const chime = () => {
          const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
          const now = audioCtx.currentTime;
          osc.frequency.value = notes[step++ % notes.length];
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.exponentialRampToValueAtTime(0.04, now + 0.12);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
          osc.connect(gain); gain.connect(audioCtx.destination);
          osc.start(); osc.stop(now + 1.65);
        };
        chime();
        musicTimer = setInterval(chime, 1150);
      }
      if (attempt === playAttempt) setMusicState('playing');
    } catch {
      if (attempt === playAttempt) {
        setMusicState('error');
      if (!isAutoExperience)   showToast('အသံဖွင့်ရန် တေးဂီတခလုတ်ကို ထပ်နှိပ်ပါ။');
      }
    }
  }
  function stopMusic() {
    ++playAttempt;
    setMusicState('off');
    clearInterval(musicTimer);
    if (videoSound) videoSound.muted = true;
    else if (musicMedia) musicMedia.pause();
    else if (audioCtx) audioCtx.suspend().catch(() => {});
  }
  function toggleMusic() {
    if (musicState === 'loading' || musicState === 'playing') stopMusic();
    else startMusic();
  }
  setMusicState('off');
  let programmaticScrollUntil = 0, weddingEnvelopeOpened = false, weddingScrollResumeTimer = null, lastAppliedScrollY = -1;
  function isWeddingScrollBlocked() {
    const a = document.activeElement;
    const lb = document.getElementById('lightboxModal');
    return document.hidden || (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable)) || (lb && !lb.classList.contains('hidden'));
  }
  function scheduleWeddingAutoScrollResume() {
    if (!isAutoExperience || !weddingEnvelopeOpened) return;
    clearTimeout(weddingScrollResumeTimer);
    weddingScrollResumeTimer = setTimeout(() => {
      if (!isAutoExperience || !weddingEnvelopeOpened || autoScrollOn) return;
      if (isWeddingScrollBlocked()) { scheduleWeddingAutoScrollResume(); return; }
      if (getScrollTop() < getMaxScrollTop() - 4) startAutoScroll();
    }, 5000);
  }
  if (isAutoExperience) {
    ['floatingControls', 'autoScrollToggleBtn', 'musicToggleBtn', 'videoSoundPill'].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.classList.add('hidden'); el.style.display = 'none'; }
    });
  }
  function getScrollTop() {
    return window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
  }
  function getMaxScrollTop() {
    const docHeight = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
    const viewHeight = window.innerHeight || document.documentElement.clientHeight;
    return Math.max(0, docHeight - viewHeight);
  }
  function setScrollTopInstant(y) {
    programmaticScrollUntil = performance.now() + 260;
    lastAppliedScrollY = y;
    try {
      window.scrollTo({ top: y, left: 0, behavior: 'instant' });
    } catch (e) {
      window.scrollTo(0, y);
    }
  }

  function updateAutoScrollBtn() {
    const lbl = document.getElementById('autoScrollLabel');
    document.getElementById('autoScrollToggleBtn')?.setAttribute('aria-pressed', String(autoScrollOn));
    if (lbl) lbl.textContent = autoScrollOn ? 'အလိုအလျောက် ရွှေ့ဖတ်မှု ရပ်ရန်' : 'အလိုအလျောက် ရွှေ့ဖတ်ရန်';
  }
  function startAutoScroll() {
    stopAutoScroll();
    const maxY = getMaxScrollTop();
    if (maxY > 20 && getScrollTop() >= maxY - 4) {
      setScrollTopInstant(0);
    }
    autoScrollOn = true;
    document.documentElement.classList.add('is-autoscrolling');
    document.body.style.scrollBehavior = 'auto';
    updateAutoScrollBtn();
    scrollAccumulator = getScrollTop();
    lastAppliedScrollY = Math.floor(scrollAccumulator);
    lastTs = performance.now();
    const SPEED_PX_PER_SEC = 34;

    const tick = (now) => {
      if (isAutoExperience && isWeddingScrollBlocked()) { stopAutoScroll(); scheduleWeddingAutoScrollResume(); return; }
      if (!autoScrollOn) return;
      const dt = Math.min(80, Math.max(0, now - lastTs));
      lastTs = now;
      const currentMax = getMaxScrollTop();
      if (currentMax <= 10) {
        autoScrollRaf = requestAnimationFrame(tick);
        return;
      }
      scrollAccumulator += (SPEED_PX_PER_SEC * dt) / 1000;
      const targetY = Math.floor(scrollAccumulator);

      if (targetY >= currentMax - 2) {
        setScrollTopInstant(currentMax);
        stopAutoScroll();
        return;
      }
      if (targetY > lastAppliedScrollY) {
        setScrollTopInstant(targetY);
      }
      autoScrollRaf = requestAnimationFrame(tick);
    };
    autoScrollRaf = requestAnimationFrame(tick);
  }
  function stopAutoScroll() {
    autoScrollOn = false;
    document.documentElement.classList.remove('is-autoscrolling');
    document.body.style.scrollBehavior = '';
    if (autoScrollRaf) { cancelAnimationFrame(autoScrollRaf); autoScrollRaf = null; }
    updateAutoScrollBtn();
  }

  // Graceful hero video loader: pre-buffers quietly and crossfades in only after smooth frames start
  let heroVideoRevealed = false;
  function revealHeroVideo() {
    const vid = document.getElementById('heroVideo');
    const fallbackImg = document.getElementById('heroFallbackImg');
    if (!vid || !fallbackImg || heroVideoRevealed) return;
    heroVideoRevealed = true;
    vid.classList.remove('hidden', 'opacity-0');
    vid.style.opacity = '1';
    setTimeout(() => {
      if (!vid.paused && heroVideoRevealed) {
        fallbackImg.classList.add('invisible');
        fallbackImg.classList.remove('animate-kenburns');
      }
    }, 520);
  }
  function initHeroVideo() {
    const vid = document.getElementById('heroVideo');
    const fallbackImg = document.getElementById('heroFallbackImg');
    if (!vid || !fallbackImg) return;
    heroVideoRevealed = false;
    vid.classList.remove('hidden');
    vid.classList.add('absolute', 'inset-0', 'opacity-0');
    vid.style.opacity = '0';
    vid.style.transition = 'opacity 0.5s ease';
    vid.style.willChange = 'opacity';
    fallbackImg.classList.remove('hidden');
    if (isAutoExperience) {
      vid.controls = false; vid.removeAttribute('controls'); vid.loop = true; vid.muted = true;
      vid.playsInline = true;
      vid.setAttribute('playsinline', '');
      vid.setAttribute('webkit-playsinline', '');
      vid.style.pointerEvents = 'none';
      const resumeWeddingVideo = () => {
        if (!document.hidden && vid.autoplay && (vid.paused || vid.error)) {
          if (isBirthday) playBirthdayVideo(vid); else playWeddingVideo(vid);
        }
      };
      window.addEventListener('online', resumeWeddingVideo);
      vid.addEventListener('ended', () => {
        if (!document.hidden && vid.autoplay) {
          vid.currentTime = 0;
          if (isBirthday) playBirthdayVideo(vid); else playWeddingVideo(vid);
        }
      });
      document.addEventListener('visibilitychange', resumeWeddingVideo);
    }
    vid.autoplay = false;
    // Pre-buffer lightweight mobile MP4 quietly while guest views the cover
    if (!navigator.connection?.saveData) {
      vid.preload = 'auto';
      setTimeout(() => {
        try { if (vid.readyState < 2) vid.load(); } catch (e) {}
      }, 250);
    } else {
      vid.preload = 'metadata';
    }
    let revealFallbackTimer = null;
    const checkSmoothPlayback = () => {
      if (heroVideoRevealed) return;
      if (!vid.paused && (vid.currentTime >= 0.12 || vid.readyState >= 3)) {
        clearTimeout(revealFallbackTimer);
        revealHeroVideo();
      }
    };
    vid.addEventListener('timeupdate', checkSmoothPlayback);
    vid.addEventListener('playing', () => {
      checkSmoothPlayback();
      if (!heroVideoRevealed) {
        clearTimeout(revealFallbackTimer);
        revealFallbackTimer = setTimeout(() => {
          if (!vid.paused) revealHeroVideo();
        }, 420);
      }
    });
    vid.addEventListener('error', () => {
      heroVideoRevealed = false;
      vid.classList.add('opacity-0');
      vid.style.opacity = '0';
      fallbackImg.classList.remove('invisible');
    });
  }

  function playWeddingVideo(vid) {
    vid.muted = true;
    vid.autoplay = true;
    if (vid.error) vid.load();
    vid.play().catch(() => {
      if (vid.paused) {
        heroVideoRevealed = false;
        vid.classList.add('opacity-0');
        vid.style.opacity = '0';
        document.getElementById('heroFallbackImg')?.classList.remove('invisible');
      }
    });
  }

  function playBirthdayVideo(vid) {
    vid.controls = false;
    vid.loop = true;
    vid.muted = false;
    vid.autoplay = true;
    if (vid.error) vid.load();
    vid.play().catch(() => { vid.muted = true; vid.play().catch(() => {}); });
  }

  function openEnvelope() {
    const overlay = document.getElementById('invEnvelopeOverlay');
    const content = document.getElementById('invContent');
    const sealBtn = document.getElementById('openSealBtn');
    const layer = document.getElementById('invParticleLayer');
    const bar = document.getElementById('floatingControls');
    const vid = document.getElementById('heroVideo');

    if (overlay.classList.contains('opened')) return;
    content.classList.remove('hidden');
    setScrollTopInstant(0);

    if (vid && isBirthday) {
      playBirthdayVideo(vid);
    } else if (vid) {
      playWeddingVideo(vid);
    } else if (vid && !reduceMotion.matches && !navigator.connection?.saveData) {
      vid.muted = true;
      vid.play().catch(() => {
        const retry = vid.parentElement.querySelector('.video-retry');
        if (retry) retry.hidden = false;
      });
    }
    if (!videoSound) startMusic();
  weddingEnvelopeOpened = true;   if (isAutoExperience) { clearTimeout(weddingScrollResumeTimer); weddingScrollResumeTimer = setTimeout(() => { if (weddingEnvelopeOpened && !autoScrollOn && !isWeddingScrollBlocked()) startAutoScroll(); }, 620); }
    if (!reduceMotion.matches) {
      sealBtn?.classList.add('heart-flying');
      spawnSealHeartBurst();
    }
    overlay.classList.add('opened');
    setTimeout(() => {
      overlay.classList.add('hidden');
      sealBtn?.classList.remove('heart-flying');
      if (!reduceMotion.matches) layer?.classList.remove('hidden');
  if (isAutoExperience) bar?.classList.add('hidden'); else     bar?.classList.remove('hidden');
      const heading = content.querySelector('h1, h2');
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
    }, reduceMotion.matches ? 0 : 440);
  }

  function downloadCalendar() {
    const start = new Date(cfg.dateIso);
    if (!Number.isFinite(start.getTime())) return;
    const end = new Date(cfg.endIso);
    const utc = date => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const escape = value => String(value).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[;,]/g, '\\$&');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Shwe Nae Thit//Invitations//MY',
      'BEGIN:VEVENT', 'UID:' + escape(location.origin + location.pathname + '#' + utc(start)),
      'DTSTAMP:' + utc(new Date()), 'DTSTART:' + utc(start),
      'SUMMARY:' + escape(document.title)];
    if (end > start) lines.push('DTEND:' + utc(end));
    if (cfg.venue) lines.push('LOCATION:' + escape(cfg.venue));
    lines.push('END:VEVENT', 'END:VCALENDAR', '');
    const url = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'shwe-nae-thit.ics';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function updateCountdown() {
    const target = new Date(cfg.dateIso || '2027-02-22T09:00:00+06:30').getTime();
    const diff = Math.max(0, target - Date.now());
    const _cdD = document.getElementById('cdDays'); if (_cdD) _cdD.textContent = toMM(Math.floor(diff / 86400000));
    const _cdH = document.getElementById('cdHours'); if (_cdH) _cdH.textContent = toMM(Math.floor((diff % 86400000) / 3600000));
    const _cdM = document.getElementById('cdMins'); if (_cdM) _cdM.textContent = toMM(Math.floor((diff % 3600000) / 60000));
    const _cdS = document.getElementById('cdSecs'); if (_cdS) _cdS.textContent = toMM(Math.floor((diff % 60000) / 1000));
  }

  // Wire listeners
  const sealOpenEl = document.getElementById('openSealBtn');
  if (sealOpenEl) sealOpenEl.addEventListener('click', openEnvelope);
  document.getElementById('openEnvelopeTextBtn')?.addEventListener('click', openEnvelope);
  musicButton?.addEventListener('click', toggleMusic);
  soundPill?.addEventListener('click', toggleMusic);
  document.getElementById('autoScrollToggleBtn')?.addEventListener('click', () => autoScrollOn ? stopAutoScroll() : startAutoScroll());

  const pauseOnUserScroll = (e) => {
    if (e.target && e.target.closest && (e.target.closest('#autoScrollToggleBtn') || e.target.closest('#invEnvelopeOverlay'))) return;
    if (isAutoExperience) {
      if (!weddingEnvelopeOpened) return;
      if ((e.type === 'touchstart' || e.type === 'pointerdown') && isBirthday) {
        const hv = document.getElementById('heroVideo');
        if (hv && (hv.paused || hv.muted)) { hv.muted = false; hv.play().catch(() => {}); }
      }
      if ((e.type === 'touchstart' || e.type === 'pointerdown') && !videoSound && (!musicMedia || musicMedia.paused)) startMusic();
      if (autoScrollOn) stopAutoScroll();
      scheduleWeddingAutoScrollResume();
      return;
    }
    if (!autoScrollOn) return;
    stopAutoScroll();
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { stopAutoScroll(); stopMusic(); } else if (isAutoExperience) { if (weddingEnvelopeOpened && !videoSound) startMusic(); scheduleWeddingAutoScrollResume(); }
  });
  ['wheel', 'touchstart', 'pointerdown'].forEach(ev => window.addEventListener(ev, pauseOnUserScroll, { passive: true }));
  window.addEventListener('scroll', () => {
    if (!isAutoExperience || !weddingEnvelopeOpened || !autoScrollOn) return;
    if (performance.now() < programmaticScrollUntil) return;
    if (Math.abs(getScrollTop() - lastAppliedScrollY) > 14) {
      stopAutoScroll();
      scheduleWeddingAutoScrollResume();
    }
  }, { passive: true });
  document.addEventListener('focusin', (e) => { if (!isAutoExperience) return; const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) { if (autoScrollOn) stopAutoScroll(); scheduleWeddingAutoScrollResume(); } });
  document.addEventListener('focusout', () => { if (isAutoExperience) scheduleWeddingAutoScrollResume(); });
  document.querySelectorAll('header nav a[href^="#"]').forEach(link => {
    link.addEventListener('click', () => { if (autoScrollOn) stopAutoScroll(); });
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Tab' && !document.getElementById('lightboxModal')?.classList.contains('hidden')) {
      event.preventDefault();
      document.getElementById('closeLightboxBtn')?.focus();
    }
    if (event.key === 'Escape') document.getElementById('closeLightboxBtn')?.click();
  });

  const toggleGiftBtn = document.getElementById('toggleGiftBtn');
  if (toggleGiftBtn) toggleGiftBtn.addEventListener('click', () => { const gp = document.getElementById('giftPanel'); if (gp) gp.classList.toggle('hidden'); });
  document.querySelectorAll('[data-copy-text]').forEach(b => b.addEventListener('click', () => copyText(b.dataset.copyText)));
  const saveCalBtn = document.getElementById('saveCalendarBtn');
  saveCalBtn?.addEventListener('click', downloadCalendar);

  // A failed thumbnail can use its full-size local original on a second request.
  const retryImage = img => {
    if (img.dataset.retried || !navigator.onLine) return;
    const original = img.closest('.gallery-thumb')?.dataset.src || img.getAttribute('src');
    if (!original) return;
    img.dataset.retried = 'true';
    img.closest('picture')?.querySelector('source')?.remove();
    img.src = original;
  };
  document.addEventListener('error', event => {
    if (event.target instanceof HTMLImageElement) retryImage(event.target);
  }, true);
  const retryMissing = () => document.querySelectorAll('img[src]').forEach(img => {
    if (img.complete && !img.naturalWidth && img.getAttribute('src')) retryImage(img);
  });
  retryMissing();
  window.addEventListener('online', () => {
    document.querySelectorAll('img[data-retried]').forEach(img => { delete img.dataset.retried; });
    retryMissing();
  });

  let lastThumbnail;
  document.querySelectorAll('.gallery-thumb').forEach(btn => {
    btn.addEventListener('click', () => {
      stopAutoScroll();
      lastThumbnail = btn;
      const photo = document.getElementById('lightboxImg');
      const thumb = btn.querySelector('img');
      photo.alt = thumb?.alt || 'အမှတ်တရ ဓာတ်ပုံ';
      photo.src = thumb?.currentSrc || btn.dataset.src;
      if (thumb?.currentSrc !== new URL(btn.dataset.src, document.baseURI).href) {
        const large = new Image();
        large.onload = () => { if (lastThumbnail === btn) photo.src = large.src; };
        large.src = btn.dataset.src;
      }
      const lb = document.getElementById('lightboxModal');
      lb.classList.remove('hidden'); lb.classList.add('flex');
      lb.setAttribute('role', 'dialog');
      lb.setAttribute('aria-label', 'အမှတ်တရ ဓာတ်ပုံ');
      lb.setAttribute('aria-modal', 'true');
      document.getElementById('closeLightboxBtn')?.focus({preventScroll:true});
    });
  });
  document.getElementById('closeLightboxBtn')?.addEventListener('click', () => {
    const lb = document.getElementById('lightboxModal');
    if (lb.classList.contains('hidden')) return;
    lb.classList.add('hidden'); lb.classList.remove('flex');
    lastThumbnail?.focus({preventScroll:true});
    lastThumbnail = null; scheduleWeddingAutoScrollResume();
  });

  const rsvpForm = document.getElementById('rsvpForm');
  const rsvpEmail = typeof cfg.rsvpEmail === 'string' ? cfg.rsvpEmail.trim() : '';
  if (rsvpForm) {
    const notice = document.createElement('p');
    notice.className = 'rsvp-notice';
    notice.textContent = cfg.demo
      ? 'စမ်းသပ်နမူနာဖြစ်၍ ပွဲရှင်ထံ အကြောင်းပြန်စာ မပို့ပါ။'
      : 'အီးမေးလ်ဖွင့်လာပါက ပွဲရှင်ထံ ပေးပို့ရန် Send ကို နှိပ်ပါ။';
    if (!cfg.demo && !rsvpEmail) notice.textContent = 'အကြောင်းပြန်ရန် ပွဲရှင်၏ ဆက်သွယ်ရန်အချက်အလက် လိုအပ်ပါသည်။';
    rsvpForm.before(notice);
    rsvpForm.hidden = !cfg.demo && !rsvpEmail;
    rsvpForm.querySelector('textarea')?.removeAttribute('required');
    rsvpForm.addEventListener('submit', event => {
      event.preventDefault();
      if (cfg.demo) {
        showToast('နမူနာ အကြောင်းပြန်စာ စစ်ဆေးပြီးပါပြီ။');
        return;
      }
      if (!/^[^\s@?&#]+@[^\s@?&#]+$/.test(rsvpEmail)) return;
      const body = ['rsvpName', 'rsvpStatus', 'rsvpCount', 'rsvpWish']
        .map(id => document.getElementById(id)?.value.trim() || '').join('\n');
      location.href = 'mailto:' + rsvpEmail + '?subject=' + encodeURIComponent(document.title)
        + '&body=' + encodeURIComponent(body);
    });
  }
  document.getElementById('wishesList')?.remove();

  // Built-in Host Mode (?host=1): lets the bride/groom/host type guest names directly inside their own invitation link and share clean ?to= links!
  function initHostMode() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('host') !== '1' || document.getElementById('hostModeToggleBtn')) return;

    const cleanBaseUrl = window.location.origin + window.location.pathname;
    const pill = document.createElement('button');
    pill.id = 'hostModeToggleBtn';
    pill.type = 'button';
    pill.style.cssText = 'position:fixed;top:12px;left:12px;z-index:55;padding:8px 14px;border-radius:999px;background:linear-gradient(90deg,#C89632,#F3D27C);color:#1B1105;font-size:11.5px;font-weight:700;box-shadow:0 6px 20px rgba(0,0,0,0.45);border:1px solid rgba(255,248,220,0.7);cursor:pointer;';
    pill.textContent = '✦ ပွဲရှင် · ဧည့်သည်နာမည် ထည့်ပို့ရန်';

    const modal = document.createElement('div');
    modal.id = 'hostModeModal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:58;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(6,13,28,0.72);backdrop-filter:blur(6px);';
    modal.innerHTML = `
      <div style="width:100%;max-width:390px;background:#10203F;border:1.5px solid rgba(229,184,91,0.55);border-radius:24px;padding:22px;color:#FFF9EC;box-shadow:0 24px 60px rgba(0,0,0,0.55);font-family:'Padauk',sans-serif;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px;">
          <div>
            <p style="font-size:10px;letter-spacing:0.18em;text-transform:uppercase;color:#F5D27A;font-weight:700;margin:0;">HOST INVITE MODE</p>
            <h3 style="font-size:16px;font-weight:700;color:#FFF9EC;margin:2px 0 0;">ဧည့်သည်နာမည် ထည့်ပြီး ဖိတ်ရန်</h3>
          </div>
          <button id="hostCloseBtn" type="button" style="width:32px;height:32px;border-radius:999px;background:#091326;border:1px solid rgba(229,184,91,0.4);color:#F8DFA0;cursor:pointer;font-size:13px;">✕</button>
        </div>
        <p style="font-size:12px;color:#C2CFE6;line-height:1.6;margin:0 0 12px;">
          ဖိတ်မည့်ဧည့်သည်အမည် ရိုက်ထည့်ပြီး Copy (သို့) Share နှိပ်ပို့လိုက်ရုံပါပဲ။ ဧည့်သည်ဖွင့်ကြည့်တဲ့အခါ ဒီဘောက်စ် မပေါ်ဘဲ သူ့နာမည်နဲ့ ဖိတ်စာအလှအတိုင်းပဲ မြင်ရမှာပါ။
        </p>
        <input id="hostGuestInput" type="text" placeholder="ဥပမာ — ဦးမင်းသန့် နှင့် မိသားစု"
               style="width:100%;padding:11px 14px;border-radius:14px;background:#091326;border:1px solid rgba(229,184,91,0.45);color:#FFF9EC;font-size:13.5px;outline:none;margin-bottom:10px;" />
        <div style="display:flex;gap:8px;margin-bottom:8px;">
          <button id="hostCopyLinkBtn" type="button" style="flex:1;padding:10px 14px;border-radius:999px;background:linear-gradient(90deg,#C89632,#F3D27C);color:#1B1105;font-size:12.5px;font-weight:700;border:none;cursor:pointer;">🔗 ဖိတ်စာ Link Copy ကူးမယ်</button>
        </div>
        <div style="display:flex;gap:8px;">
          <button id="hostShareBtn" type="button" style="flex:1;padding:10px 12px;border-radius:999px;background:#1A3363;border:1px solid rgba(229,184,91,0.4);color:#FFF9EC;font-size:12px;font-weight:700;cursor:pointer;">📤 Viber / Messenger ပို့မယ်</button>
          <button id="hostPreviewBtn" type="button" style="padding:10px 14px;border-radius:999px;background:transparent;border:1px solid rgba(255,255,255,0.22);color:#DCE4F4;font-size:12px;font-weight:700;cursor:pointer;">👁 ကြည့်မယ်</button>
        </div>
      </div>
    `;

    document.body.appendChild(pill);
    document.body.appendChild(modal);

    const input = modal.querySelector('#hostGuestInput');
    const initialGuest = (params.get('to') || params.get('guest') || '').replace(/_/g, ' ').trim();
    if (initialGuest) input.value = initialGuest;

    const getGuestName = () => input.value.trim() || 'ဧည့်သည်တော်နှင့် မိသားစု';
    const buildGuestLink = () => {
      const cleanName = getGuestName().replace(/[&#=?]/g, '').replace(/\s+/g, '_');
      return cleanBaseUrl + '?to=' + cleanName;
    };

    const syncLivePreview = () => {
      const g = getGuestName();
      const withSuffix = g.endsWith('ထံသို့') ? g : g + 'ထံသို့';
      const envEl = document.getElementById('invEnvelopeGuest');
      if (envEl) envEl.textContent = withSuffix;
      document.querySelectorAll('.guest-inline').forEach(el => { el.textContent = g; });
    };

    input.addEventListener('input', syncLivePreview);
    pill.addEventListener('click', () => { modal.style.display = 'flex'; });
    modal.querySelector('#hostCloseBtn').addEventListener('click', () => { modal.style.display = 'none'; });
    modal.querySelector('#hostPreviewBtn').addEventListener('click', () => { syncLivePreview(); modal.style.display = 'none'; });
    modal.querySelector('#hostCopyLinkBtn').addEventListener('click', () => { syncLivePreview(); copyText(buildGuestLink()); });
    modal.querySelector('#hostShareBtn').addEventListener('click', () => {
      syncLivePreview();
      const url = buildGuestLink();
      if (navigator.share) {
        navigator.share({ url }).catch(() => {});
      } else {
        copyText(url);
      }
    });
  }

  applyGuestFromUrl();
  initHostMode();
  initParticles();
  initHeroVideo();
  updateCountdown();
  setInterval(updateCountdown, 1000);
  if (window.lucide) window.lucide.createIcons();
})();

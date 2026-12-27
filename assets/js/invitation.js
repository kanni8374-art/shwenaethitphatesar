(function () {
  // New guest links use a fragment, never sent to the server. Keep old links readable.
  let privateGuest = new URLSearchParams(location.hash.slice(1)).get('to') || '';
  if (location.hash === '#sample' && /wedding-01-royal-gold/.test(location.pathname)) {
    try {
      privateGuest = sessionStorage.getItem('snt-demo-name') || '';
      sessionStorage.removeItem('snt-demo-name');
    } catch {}
    history.replaceState(null, '', location.pathname);
  }
  const cfg = window.INV_CONFIG || {};
  const isWedding = /^w\d/i.test(cfg.code || cfg.id || '') || /\/wedding-/i.test(location.pathname);
  const isBirthday = /^b\d/i.test(cfg.code || cfg.id || '') || /\/birthday-/i.test(location.pathname);
  const isAutoExperience = cfg.manualScroll !== true;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const myanmarDigits = ['၀','၁','၂','၃','၄','၅','၆','၇','၈','၉'];
  const toMM = (n) => String(n).replace(/\d/g, d => myanmarDigits[Number(d)]);

  let audioCtx = null, musicTimer = null;
  const SCRIPT_BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/assets\/js\/invitation\.js.*$/, '') : '';
  let autoScrollOn = false, autoScrollRaf = null, lastTs = 0, scrollAccumulator = 0;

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
    const raw = (params.get('to') || params.get('guest') || privateGuest).replace(/_/g, ' ').trim();
    if (!raw) return; // Keep the custom default guest name already rendered inside the HTML
    const withSuffix = raw.endsWith('ထံသို့') ? raw : raw + 'ထံသို့';
    const envEl = document.getElementById('invEnvelopeGuest');
    if (envEl) envEl.textContent = withSuffix;
    document.querySelectorAll('.guest-inline').forEach(el => { el.textContent = raw; });
  }

  let balloonUid = 0;
  function particleSvg(type, color, size, shade) {
    if (type === 'balloon') {
      const gid = 'bln_' + (++balloonUid);
      const bw = Math.round(size * 1.05);
      const bh = Math.round(size * 1.95);
      const c2 = shade || '#B68B35';
      return `<svg class="inv-balloon" width="${bw}" height="${bh}" viewBox="0 0 46 86" fill="none"><defs><radialGradient id="${gid}" cx="34%" cy="28%" r="68%"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.95"/><stop offset="28%" stop-color="${color}"/><stop offset="100%" stop-color="${c2}"/></radialGradient></defs><path d="M23 49 C20 58, 27 66, 22 75 C19 80, 23 84, 24 86" stroke="#D8B36A" stroke-width="1.25" stroke-linecap="round" opacity="0.85"/><path d="M20.5 48 L25.5 48 L23 51.5 Z" fill="${c2}"/><ellipse cx="23" cy="25" rx="18" ry="22.5" fill="url(#${gid})"/><ellipse cx="16.5" cy="16.5" rx="4.2" ry="7.2" transform="rotate(-22 16.5 16.5)" fill="#FFFFFF" opacity="0.48"/></svg>`;
    }
    if (type === 'heart') return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}" opacity="0.82"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`;
    if (type === 'butterfly') return `<svg class="inv-butterfly" width="${size + 4}" height="${size + 4}" viewBox="0 0 32 32" fill="${color}" opacity="0.82"><path d="M16 15C13 9 5 6 4 12c-.7 4.2 3.2 7.5 7 7.5-2.8 1.5-4.5 4.8-2.5 7.2 2.2 2.5 6.2.3 7.5-4.2 1.3 4.5 5.3 6.7 7.5 4.2 2-2.4.3-5.7-2.5-7.2 3.8 0 7.7-3.3 7-7.5-1-6-9-3-12 3z"/></svg>`;
    return `<svg width="${size}" height="${size}" viewBox="0 0 20 20" fill="${color}" opacity="0.85"><path d="M10 0L12.2 7.8L20 10L12.2 12.2L10 20L7.8 12.2L0 10L7.8 7.8Z"/></svg>`;
  }

  function initParticles() {
    const layer = document.getElementById('invParticleLayer');
    if (!layer) return;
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
        const isBalloon = group.type === 'balloon';
        const dur = isBalloon ? (13.5 + r2 * 6.5).toFixed(1) : (9 + r2 * 7).toFixed(1);
        const delay = isBalloon ? (-((i * 2.4 + r3 * 3.5) % 16)).toFixed(1) : (-r3 * 12).toFixed(1);
        const size = isBalloon ? Math.round(34 + r2 * 16) : (group.type === 'dust' ? Math.round(7 + r2 * 6) : Math.round(13 + r2 * 6));
        const sway = Math.round((r1 - 0.5) * (isBalloon ? 34 : 40)) + 'px';
        const anim = isBalloon ? 'balloonRise' : (group.dir === 'rise' ? 'particleRise' : 'particleFall');
        const op = isBalloon ? 0.92 : (group.type === 'dust' ? 0.72 : 0.82);
        html += `<div class="inv-particle" style="left:${leftPct}%; --sway:${sway}; --p-op:${op}; animation:${anim} ${dur}s linear ${delay}s infinite;">${particleSvg(group.type, group.color, size, group.shade)}</div>`;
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
    const cfLbOpen = Boolean(document.querySelector('.snt-cf-lightbox.is-open'));
    return document.hidden || cfLbOpen || Boolean(document.querySelector('.wedding-reel[open]')) || (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable)) || (lb && !lb.classList.contains('hidden'));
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

    if (!overlay || !content || overlay.classList.contains('opened')) return;
    content.classList.remove('hidden');
    setScrollTopInstant(0);

    if (vid && isBirthday) {
      playBirthdayVideo(vid);
    } else if (vid && !reduceMotion.matches && !navigator.connection?.saveData) {
      playWeddingVideo(vid);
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
    }, reduceMotion.matches ? 0 : (cfg.envelopeMs || 440));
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
      const lb = document.getElementById('lightboxModal');
      if (!photo || !lb) return;
      const thumb = btn.querySelector('img');
      photo.alt = thumb?.alt || 'အမှတ်တရ ဓာတ်ပုံ';
      photo.src = thumb?.currentSrc || btn.dataset.src;
      if (thumb?.currentSrc !== new URL(btn.dataset.src, document.baseURI).href) {
        const large = new Image();
        large.onload = () => { if (lastThumbnail === btn) photo.src = large.src; };
        large.src = btn.dataset.src;
      }
      lb.classList.remove('hidden'); lb.classList.add('flex');
      lb.setAttribute('role', 'dialog');
      lb.setAttribute('aria-label', 'အမှတ်တရ ဓာတ်ပုံ');
      lb.setAttribute('aria-modal', 'true');
      document.getElementById('closeLightboxBtn')?.focus({preventScroll:true});
    });
  });
  document.getElementById('closeLightboxBtn')?.addEventListener('click', () => {
    const lb = document.getElementById('lightboxModal');
    if (!lb || lb.classList.contains('hidden')) return;
    lb.classList.add('hidden'); lb.classList.remove('flex');
    lastThumbnail?.focus({preventScroll:true});
    lastThumbnail = null; scheduleWeddingAutoScrollResume();
  });

  function initRsvp() {
    const form = document.getElementById('rsvpForm');
    if (!form) return;
    const nameInput = document.getElementById('rsvpName');
    const statusInput = document.getElementById('rsvpStatus');
    const countInput = document.getElementById('rsvpCount');
    const wishInput = document.getElementById('rsvpWish');
    const reply = form.querySelector('button[type="submit"]');
    if (!nameInput || !statusInput || !countInput || !wishInput || !reply) return;

    const params = new URLSearchParams(location.search);
    const host = params.get('host') === '1';
    const slug = location.pathname.replace(/\/$/, '').split('/').pop().replace(/\.html$/i, '').toLowerCase();
    const demo = cfg.demo === true || !/^[a-z0-9_-]{1,100}$/.test(slug) || !/^https?:$/.test(location.protocol);
    const eventId = 'snt-rsvp-' + slug;
    const service = "https://script.google.com/macros/s/AKfycbyoU6MiPQJlfTYmHl-RT8heumVuvW2cHOkHiVQ6yJWZSenPNen8bfTtNvWifzOQO8MB2A/exec";
    const receiptImage = "data:image/jpeg;base64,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";
    const labels = {yes:'တက်ရောက်မည်', no:'မတက်ရောက်နိုင်ပါ', wish:'ဆုတောင်းစာ'};
    const yes = 'တက်ရောက်မည်';
    const no = 'မတက်ရောက်နိုင်ပါ';

    function node(tag, text, id) {
      const el = document.createElement(tag);
      if (text) el.textContent = text;
      if (id) el.id = id;
      return el;
    }

    const notice = node('p', demo
      ? 'စမ်းသပ်နမူနာဖြစ်၍ ဖြည့်ထားသည့်စာကို သိမ်းဆည်းမည်မဟုတ်ပါ။'
      : 'အကြောင်းပြန်စာကို ဒီဖိတ်စာထဲမှ ပေးပို့နိုင်ပါတယ်။ ပွဲလင့်ရှိသူများက ပွဲရှင် Mode မှာ စာရင်းကြည့်နိုင်ပါတယ်။');
    notice.className = 'rsvp-notice';
    form.before(notice);
    form.hidden = false;

    const statusOptions = [['','တက်ရောက်မှု ရွေးပါ'],[yes,yes],[no,no]];
    statusInput.replaceChildren(...statusOptions.map(([value,text]) => new Option(text,value)));
    statusInput.setAttribute('aria-label','တက်ရောက်မှု');
    countInput.setAttribute('aria-label','ဧည့်သည်အရေအတွက်');
    const nameFromLink = (params.get('to') || params.get('guest') || privateGuest).replace(/_/g,' ').replace(/ထံသို့$/, '').trim();
    nameInput.value ||= nameFromLink.slice(0,100);
    nameInput.maxLength = 100;
    nameInput.autocomplete = 'name';
    nameInput.setAttribute('aria-label','ဧည့်သည်အမည်');
    wishInput.maxLength = 450;
    wishInput.removeAttribute('required');
    wishInput.setAttribute('aria-label','ဆုတောင်းစာ');
    function updateCount() {
      countInput.disabled = statusInput.value !== yes;
      if (!countInput.disabled && !countInput.value) countInput.selectedIndex = 0;
    }
    statusInput.addEventListener('change',updateCount);
    updateCount();

    const controls = node('div');
    controls.className = 'rsvp-actions';
    form.insertBefore(controls,reply);
    reply.textContent = 'တက်ရောက်မှု ပို့မယ်';
    const wishOnly = node('button','ဆုတောင်းစာပဲ ပို့မယ်');
    wishOnly.className = 'rsvp-wish-only';
    wishOnly.type = 'submit';
    controls.append(reply,wishOnly);

    const feedback = node('p','','rsvpFeedback');
    feedback.setAttribute('role','status');
    form.after(feedback);
    const confirmation = node('p','','rsvpReceipt');
    confirmation.hidden = true;
    confirmation.setAttribute('aria-live','polite');
    feedback.after(confirmation);

    if (host && !demo) {
      const results = node('section','','rsvpHostResults');
      const heading = node('h4','ရောက်ရှိထားသော RSVP နှင့် ဆုတောင်းစာများ');
      const reload = node('button','စာရင်း ပြန်ဖွင့်ရန်');
      reload.type = 'button';
      const summary = node('p');
      summary.setAttribute('role','status');
      const responses = node('ul');
      results.append(heading,reload,summary,responses);
      confirmation.after(results);
      reload.addEventListener('click',refreshResponses);
      refreshResponses();
      if (params.get('view') === 'rsvp') {
        document.getElementById('invEnvelopeOverlay')?.classList.add('opened','hidden');
        document.getElementById('invContent')?.classList.remove('hidden');
        results.tabIndex = -1;
        requestAnimationFrame(() => {
          results.scrollIntoView({block:'start'});
          results.focus({preventScroll:true});
        });
      }

      async function refreshResponses() {
        if (reload.disabled) return;
        reload.disabled = true;
        summary.textContent = 'စာရင်း ယူနေပါသည်…';
        try {
          const url = new URL(service);
          url.searchParams.set('event',eventId);
          const response = await fetch(url,{cache:'no-store'});
          const data = await response.json();
          if (!response.ok || !data?.ok || !Array.isArray(data.photos)) throw new Error('Read failed');
          const entries = [];
          const seen = new Set();
          for (const item of data.photos) {
            const [header,...lines] = String(item.wish || '').split('\n');
            const m = /^SNT-RSVP-1\|(yes|no|wish)\|(0|1|2|3|4|5)\|([a-z0-9-]+)$/.exec(header);
            if (!m || seen.has(m[3])) continue;
            seen.add(m[3]);
            entries.push({name:item.name || '',status:m[1],count:Number(m[2]),wish:lines.join('\n')});
          }
          summary.textContent = entries.length
            ? `တက်ရောက်မည် ${toMM(entries.filter(e=>e.status==='yes').length)} စောင် · မတက်ရောက်နိုင်ပါ ${toMM(entries.filter(e=>e.status==='no').length)} စောင် · ဆုတောင်းစာ ${toMM(entries.filter(e=>e.wish).length)} စောင်`
            : 'အကြောင်းပြန်စာ မရှိသေးပါ။';
          responses.replaceChildren(...entries.map(entry => {
            const item = node('li');
            item.append(node('strong',entry.name));
            item.append(node('p',labels[entry.status] + (entry.count ? ' · ' + toMM(entry.count) + ' ဦး' + (entry.count === 3 ? '+' : '') : '')));
            if (entry.wish) item.append(node('p',entry.wish));
            return item;
          }));
        } catch {
          summary.textContent = 'စာရင်း မယူနိုင်သေးပါ။ အင်တာနက် စစ်ပြီး ပြန်ဖွင့်ပါ။';
        } finally {
          reload.disabled = false;
        }
      }
    }

    let sending = false;
    let attempt = null;
    form.addEventListener('submit',async event => {
      event.preventDefault();
      if (sending) return;
      const name = nameInput.value.trim();
      const wish = wishInput.value.trim();
      const status = event.submitter === wishOnly ? 'wish'
        : statusInput.value === yes ? 'yes' : statusInput.value === no ? 'no' : '';
      confirmation.hidden = true;
      feedback.textContent = '';
      if (!name || !status || (status === 'wish' && !wish)) {
        feedback.textContent = !name ? 'ဧည့်သည်အမည် ဖြည့်ပါ။'
          : !status ? 'တက်ရောက်မည် သို့မဟုတ် မတက်ရောက်နိုင်ပါ ရွေးပါ။' : 'ဆုတောင်းစာ ရေးပေးပါ။';
        (!name ? nameInput : !status ? statusInput : wishInput).focus();
        return;
      }
      const count = status === 'yes'
        ? Number(countInput.value.replace(/[၀-၉]/g,d=>'၀၁၂၃၄၅၆၇၈၉'.indexOf(d)).match(/[1-5]/)?.[0] || 1) : 0;
      if (demo) {
        confirmation.textContent = 'စမ်းသပ် အကြောင်းပြန်စာ ပေးပို့ပုံ အောင်မြင်ပါသည်။';
        confirmation.hidden = false;
        return;
      }
      const fingerprint = JSON.stringify([name,status,count,wish]);
      if (attempt?.fingerprint !== fingerprint) {
        const id = Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>x.toString(16).padStart(2,'0')).join('');
        attempt = {fingerprint,id};
      }

      sending = true;
      reply.disabled = wishOnly.disabled = true;
      feedback.textContent = 'အကြောင်းပြန်စာ ပို့နေပါသည်…';
      try {
        const response = await fetch(service,{
          method:'POST',
          headers:{'Content-Type':'text/plain;charset=utf-8'},
          body:JSON.stringify({
            action:'upload',
            event:eventId,
            image:receiptImage,
            name,
            wish:`SNT-RSVP-1|${status}|${count}|${attempt.id}\n${wish}`,
            time:new Date().toLocaleTimeString('my-MM',{hour:'2-digit',minute:'2-digit'})
          }),
          signal: typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(28000) : undefined
        });
        const data = await response.json();
        if (!response.ok || !data?.ok) throw new Error('Send failed');
        attempt = null;
        confirmation.textContent = status === 'wish' ? 'ဆုတောင်းစာ ရောက်ပါပြီ။ ကျေးဇူးတင်ပါတယ်။'
          : `${labels[status]}${count ? ' · ' + toMM(count) + ' ဦး' + (count === 3 ? '+' : '') : ''} အကြောင်းပြန်ပြီးပါပြီ။`;
        confirmation.hidden = false;
        feedback.textContent = '';
        if (wishInput.value.trim() === wish) wishInput.value = '';
        if (status !== 'wish') {
          statusInput.value = '';
          updateCount();
        }
      } catch {
        feedback.textContent = 'ပို့ပြီးကြောင်း အတည်မပြုနိုင်သေးပါ။ အင်တာနက် စစ်ပြီး ထပ်နှိပ်ပါ။';
      } finally {
        sending = false;
        reply.disabled = wishOnly.disabled = false;
      }
    });

    document.getElementById('wishesList')?.remove();
  }
  initRsvp();

  // Built-in Host Mode (?host=1): lets the bride/groom/host type guest names directly inside their own invitation link and share #to= links!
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
    const initialGuest = (params.get('to') || params.get('guest') || privateGuest).replace(/_/g, ' ').trim();
    if (initialGuest) input.value = initialGuest;

    const getGuestName = () => input.value.trim() || 'ဧည့်သည်တော်နှင့် မိသားစု';
    const buildGuestLink = () => {
      const cleanName = getGuestName().replace(/[&#=?]/g, '').replace(/\s+/g, '_');
      return cleanBaseUrl + '#to=' + encodeURIComponent(cleanName);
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

  window.addEventListener('hashchange', () => {
    if (location.hash.startsWith('#to=')) {
      privateGuest = new URLSearchParams(location.hash.slice(1)).get('to') || '';
      applyGuestFromUrl();
    }
  });
  applyGuestFromUrl();
  initHostMode();
  if (!reduceMotion.matches) initParticles();
  initHeroVideo();
  updateCountdown();
  setInterval(updateCountdown, 1000);
  document.addEventListener('snt-lightbox-open', () => { stopAutoScroll(); });
  document.addEventListener('snt-lightbox-close', () => { scheduleWeddingAutoScrollResume(); });
  if (window.lucide) window.lucide.createIcons();
})();


/* === SNT 3D Coverflow Photo Gallery & Thumbnail Lightbox Controller (v26 - Self-Styled & Cache-Proof) === */
(function initSntSlideGallery() {
  function injectGalleryStyles() {
    if (document.getElementById('snt-slide-gallery-style')) return;
    const style = document.createElement('style');
    style.id = 'snt-slide-gallery-style';
    style.textContent = `
.snt-cf-gallery {
  position: relative !important;
  width: 100% !important;
  max-width: 100% !important;
  margin: 4px auto 0 !important;
  padding: 6px 0 10px !important;
  box-sizing: border-box !important;
  user-select: none !important;
  -webkit-user-select: none !important;
}
.snt-cf-gallery *, .snt-cf-gallery *::before, .snt-cf-gallery *::after,
.snt-cf-lightbox *, .snt-cf-lightbox *::before, .snt-cf-lightbox *::after {
  box-sizing: border-box !important;
}
.snt-cf-stage {
  position: relative !important;
  width: 100% !important;
  height: clamp(290px, 66vw, 410px) !important;
  perspective: 1150px !important;
  perspective-origin: 50% 50% !important;
  overflow: hidden !important;
  touch-action: pan-y !important;
  border-radius: 20px !important;
}
.snt-cf-track {
  position: relative !important;
  width: 100% !important;
  height: 100% !important;
  transform-style: preserve-3d !important;
}
.snt-cf-card {
  position: absolute !important;
  top: 50% !important;
  left: 50% !important;
  width: clamp(192px, 52%, 275px) !important;
  height: clamp(256px, 86%, 368px) !important;
  border-radius: 18px !important;
  overflow: hidden !important;
  background: #1b1512 !important;
  box-shadow: 0 22px 46px -14px rgba(24, 16, 10, 0.34), 0 4px 14px rgba(24, 16, 10, 0.14) !important;
  transition: transform 0.62s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.55s ease, filter 0.55s ease, box-shadow 0.55s ease !important;
  will-change: transform, opacity !important;
  cursor: pointer !important;
  border: 1px solid rgba(255, 255, 255, 0.22) !important;
  padding: 0 !important;
  margin: 0 !important;
  -webkit-tap-highlight-color: transparent !important;
}
.snt-cf-card img {
  width: 100% !important;
  height: 100% !important;
  object-fit: cover !important;
  object-position: 50% 22% !important;
  display: block !important;
  pointer-events: none !important;
  margin: 0 !important;
  border-radius: 0 !important;
}
.snt-cf-card[data-pos="0"] {
  transform: translate(-50%, -50%) translateX(0%) translateZ(0px) rotateY(0deg) scale(1) !important;
  z-index: 10 !important;
  opacity: 1 !important;
  filter: brightness(1) !important;
  cursor: zoom-in !important;
  box-shadow: 0 26px 54px -14px rgba(24, 16, 10, 0.40), 0 6px 18px rgba(24, 16, 10, 0.16) !important;
}
.snt-cf-card[data-pos="-1"] {
  transform: translate(-50%, -50%) translateX(-58%) translateZ(-125px) rotateY(32deg) scale(0.82) !important;
  z-index: 6 !important;
  opacity: 0.88 !important;
  filter: brightness(0.92) saturate(0.92) !important;
}
.snt-cf-card[data-pos="1"] {
  transform: translate(-50%, -50%) translateX(58%) translateZ(-125px) rotateY(-32deg) scale(0.82) !important;
  z-index: 6 !important;
  opacity: 0.88 !important;
  filter: brightness(0.92) saturate(0.92) !important;
}
.snt-cf-card[data-pos="-2"] {
  transform: translate(-50%, -50%) translateX(-98%) translateZ(-245px) rotateY(48deg) scale(0.66) !important;
  z-index: 3 !important;
  opacity: 0.52 !important;
  filter: brightness(0.88) saturate(0.85) !important;
}
.snt-cf-card[data-pos="2"] {
  transform: translate(-50%, -50%) translateX(98%) translateZ(-245px) rotateY(-48deg) scale(0.66) !important;
  z-index: 3 !important;
  opacity: 0.52 !important;
  filter: brightness(0.88) saturate(0.85) !important;
}
.snt-cf-card[data-pos="far-left"] {
  transform: translate(-50%, -50%) translateX(-124%) translateZ(-320px) rotateY(56deg) scale(0.52) !important;
  z-index: 1 !important;
  opacity: 0 !important;
  pointer-events: none !important;
}
.snt-cf-card[data-pos="far-right"] {
  transform: translate(-50%, -50%) translateX(124%) translateZ(-320px) rotateY(-56deg) scale(0.52) !important;
  z-index: 1 !important;
  opacity: 0 !important;
  pointer-events: none !important;
}
.snt-cf-nav {
  position: absolute !important;
  top: 50% !important;
  transform: translateY(-50%) !important;
  z-index: 15 !important;
  width: 36px !important;
  height: 36px !important;
  padding: 0 !important;
  border-radius: 999px !important;
  border: 1px solid rgba(130, 112, 92, 0.22) !important;
  background: rgba(255, 253, 249, 0.86) !important;
  backdrop-filter: blur(8px) !important;
  -webkit-backdrop-filter: blur(8px) !important;
  color: #4A3E35 !important;
  font-size: 20px !important;
  font-weight: 500 !important;
  line-height: 1 !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  cursor: pointer !important;
  box-shadow: 0 6px 18px rgba(24, 16, 10, 0.14) !important;
  transition: transform 0.2s ease, background 0.2s ease, box-shadow 0.2s ease !important;
}
.snt-cf-nav:hover {
  background: #FFFFFF !important;
  transform: translateY(-50%) scale(1.08) !important;
  box-shadow: 0 8px 22px rgba(24, 16, 10, 0.20) !important;
}
.snt-cf-prev { left: 8px !important; }
.snt-cf-next { right: 8px !important; }
.snt-cf-dots {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 7px !important;
  margin-top: 14px !important;
  padding: 0 8px !important;
}
.snt-cf-dot {
  width: 7px !important;
  height: 7px !important;
  border-radius: 999px !important;
  border: none !important;
  padding: 0 !important;
  margin: 0 !important;
  background-color: rgba(122, 107, 93, 0.30) !important;
  background-color: color-mix(in srgb, var(--inv-primary, #7A6B5D) 28%, transparent) !important;
  cursor: pointer !important;
  transition: width 0.36s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.3s ease !important;
}
.snt-cf-dot.is-active {
  width: 24px !important;
  background-color: var(--inv-primary, #7A6B5D) !important;
}
/* Fullscreen Lightbox with Bottom Thumbnail Strip */
.snt-cf-lightbox {
  position: fixed !important;
  inset: 0 !important;
  z-index: 99999 !important;
  background: rgba(10, 8, 7, 0.88) !important;
  backdrop-filter: blur(8px) !important;
  -webkit-backdrop-filter: blur(8px) !important;
  display: flex !important;
  flex-direction: column !important;
  align-items: center !important;
  justify-content: center !important;
  padding: 20px 16px 18px !important;
  opacity: 0 !important;
  visibility: hidden !important;
  pointer-events: none !important;
  transition: opacity 0.28s ease, visibility 0.28s ease !important;
}
.snt-cf-lightbox.is-open {
  opacity: 1 !important;
  visibility: visible !important;
  pointer-events: auto !important;
}
.snt-cf-lb-close {
  position: absolute !important;
  top: 16px !important;
  right: 16px !important;
  width: 40px !important;
  height: 40px !important;
  border-radius: 999px !important;
  border: 1px solid rgba(255, 255, 255, 0.25) !important;
  background: rgba(255, 255, 255, 0.12) !important;
  color: #FFFFFF !important;
  font-size: 22px !important;
  line-height: 1 !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  cursor: pointer !important;
  transition: background 0.2s ease, transform 0.2s ease !important;
  z-index: 4 !important;
}
.snt-cf-lb-close:hover {
  background: rgba(255, 255, 255, 0.24) !important;
  transform: scale(1.06) !important;
}
.snt-cf-lb-main {
  position: relative !important;
  flex: 1 1 auto !important;
  width: 100% !important;
  max-width: 780px !important;
  min-height: 0 !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
}
.snt-cf-lb-img {
  max-width: 92% !important;
  max-height: calc(100vh - 150px) !important;
  width: auto !important;
  height: auto !important;
  border-radius: 18px !important;
  box-shadow: 0 28px 64px rgba(0, 0, 0, 0.6) !important;
  object-fit: contain !important;
  display: block !important;
  transition: opacity 0.22s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1) !important;
}
.snt-cf-lb-nav {
  position: absolute !important;
  top: 50% !important;
  transform: translateY(-50%) !important;
  width: 42px !important;
  height: 42px !important;
  border-radius: 999px !important;
  border: 1px solid rgba(255, 255, 255, 0.22) !important;
  background: rgba(20, 16, 14, 0.58) !important;
  color: #FFFFFF !important;
  font-size: 24px !important;
  line-height: 1 !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  cursor: pointer !important;
  transition: background 0.2s ease, transform 0.2s ease !important;
}
.snt-cf-lb-nav:hover {
  background: rgba(255, 255, 255, 0.22) !important;
  transform: translateY(-50%) scale(1.07) !important;
}
.snt-cf-lb-prev { left: 4px !important; }
.snt-cf-lb-next { right: 4px !important; }
.snt-cf-lb-strip {
  flex: 0 0 auto !important;
  display: flex !important;
  align-items: center !important;
  justify-content: safe center !important;
  gap: 8px !important;
  width: 100% !important;
  max-width: 720px !important;
  overflow-x: auto !important;
  padding: 12px 6px 4px !important;
  scrollbar-width: none !important;
  -webkit-overflow-scrolling: touch !important;
}
.snt-cf-lb-strip::-webkit-scrollbar { display: none !important; }
.snt-cf-lb-thumb {
  flex: 0 0 56px !important;
  width: 56px !important;
  height: 56px !important;
  border-radius: 10px !important;
  overflow: hidden !important;
  border: 2px solid transparent !important;
  opacity: 0.50 !important;
  padding: 0 !important;
  margin: 0 !important;
  background: #1a1512 !important;
  cursor: pointer !important;
  transition: opacity 0.22s ease, transform 0.22s ease, border-color 0.22s ease !important;
}
.snt-cf-lb-thumb img {
  width: 100% !important;
  height: 100% !important;
  object-fit: cover !important;
  object-position: 50% 20% !important;
  display: block !important;
}
.snt-cf-lb-thumb.is-active {
  opacity: 1 !important;
  border-color: #FFFFFF !important;
  transform: scale(1.06) !important;
  box-shadow: 0 4px 16px rgba(255, 255, 255, 0.28) !important;
}
@media (prefers-reduced-motion: reduce) {
  .snt-cf-card, .snt-cf-dot, .snt-cf-lightbox { transition: none !important; }
}
`;
    document.head.appendChild(style);
  }

  function getCircularOffset(idx, cur, total) {
    let diff = idx - cur;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  }

  function mountGallery(sec) {
    if (!sec || sec.dataset.sntSlideMounted === '1') return;
    const rawBtns = Array.from(sec.querySelectorAll('.gallery-thumb'));
    if (rawBtns.length < 2) return;
    const items = rawBtns.map((btn, idx) => {
      const img = btn.querySelector('img');
      return {
        src: btn.dataset.src || img?.getAttribute('src') || '',
        alt: img?.getAttribute('alt') || ('Pre-Wedding အမှတ်တရ ' + (idx + 1)),
        caption: btn.dataset.caption || img?.getAttribute('alt') || ''
      };
    }).filter(it => it.src);
    if (items.length < 2) return;

    const container = rawBtns[0].parentElement;
    if (!container) return;
    injectGalleryStyles();
    sec.dataset.sntSlideMounted = '1';

    const wrap = document.createElement('div');
    wrap.className = 'snt-cf-gallery';
    wrap.innerHTML = `
      <div class="snt-cf-stage" role="region" aria-label="3D Coverflow Photo Gallery">
        <div class="snt-cf-track">
          ${items.map((it, i) => `
            <button type="button" class="snt-cf-card" data-idx="${i}" aria-label="${it.alt.replace(/"/g, '&quot;')}">
              <img src="${it.src.replace(/"/g, '&quot;')}" alt="${it.alt.replace(/"/g, '&quot;')}" loading="${i < 3 ? 'eager' : 'lazy'}" decoding="async" draggable="false">
            </button>
          `).join('')}
        </div>
        <button type="button" class="snt-cf-nav snt-cf-prev" aria-label="ရှေ့ပုံ">‹</button>
        <button type="button" class="snt-cf-nav snt-cf-next" aria-label="နောက်ပုံ">›</button>
      </div>
      <div class="snt-cf-dots" role="tablist" aria-label="ဓာတ်ပုံရွေးချယ်ရန်">
        ${items.map((_, i) => `
          <button type="button" class="snt-cf-dot${i === 0 ? ' is-active' : ''}" data-idx="${i}" aria-label="ပုံ ${i + 1}"></button>
        `).join('')}
      </div>
    `;
    container.replaceWith(wrap);

    // Fullscreen Lightbox with Bottom Thumbnail Strip
    const lb = document.createElement('div');
    lb.className = 'snt-cf-lightbox';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Photo Lightbox');
    lb.innerHTML = `
      <button type="button" class="snt-cf-lb-close" aria-label="ပိတ်မည်">×</button>
      <div class="snt-cf-lb-main">
        <button type="button" class="snt-cf-lb-nav snt-cf-lb-prev" aria-label="ရှေ့ပုံ">‹</button>
        <img class="snt-cf-lb-img" src="" alt="">
        <button type="button" class="snt-cf-lb-nav snt-cf-lb-next" aria-label="နောက်ပုံ">›</button>
      </div>
      <div class="snt-cf-lb-strip" role="tablist" aria-label="ဓာတ်ပုံအားလုံး">
        ${items.map((it, i) => `
          <button type="button" class="snt-cf-lb-thumb" data-idx="${i}" aria-label="ပုံ ${i + 1}">
            <img src="${it.src.replace(/"/g, '&quot;')}" alt="${it.alt.replace(/"/g, '&quot;')}" loading="lazy" decoding="async">
          </button>
        `).join('')}
      </div>
    `;
    document.body.appendChild(lb);

    const cards = Array.from(wrap.querySelectorAll('.snt-cf-card'));
    const dots = Array.from(wrap.querySelectorAll('.snt-cf-dot'));
    const stageEl = wrap.querySelector('.snt-cf-stage');
    const lbImg = lb.querySelector('.snt-cf-lb-img');
    const lbStrip = lb.querySelector('.snt-cf-lb-strip');
    const lbThumbs = Array.from(lb.querySelectorAll('.snt-cf-lb-thumb'));

    let cur = 0;
    let paused = false;
    let lbOpen = false;
    let timer = null;
    const AUTO_MS = 4200;

    function updatePositions() {
      const total = items.length;
      cards.forEach((card, i) => {
        const diff = getCircularOffset(i, cur, total);
        let pos = 'far-right';
        if (diff === 0) pos = '0';
        else if (diff === -1) pos = '-1';
        else if (diff === 1) pos = '1';
        else if (diff === -2) pos = '-2';
        else if (diff === 2) pos = '2';
        else if (diff < -2) pos = 'far-left';
        else pos = 'far-right';
        card.setAttribute('data-pos', pos);
        card.setAttribute('aria-current', diff === 0 ? 'true' : 'false');
      });
      dots.forEach((d, i) => d.classList.toggle('is-active', i === cur));
      if (lbOpen) syncLightbox();
    }

    function syncLightbox() {
      lbImg.src = items[cur].src;
      lbImg.alt = items[cur].alt;
      lbThumbs.forEach((t, i) => t.classList.toggle('is-active', i === cur));
      const activeThumb = lbThumbs[cur];
      if (activeThumb && lbStrip) {
        const left = activeThumb.offsetLeft - (lbStrip.clientWidth / 2) + (activeThumb.clientWidth / 2);
        lbStrip.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
      }
    }

    function show(nextIdx) {
      cur = ((nextIdx % items.length) + items.length) % items.length;
      updatePositions();
      resetTimer();
    }

    function openLightbox(idx) {
      cur = ((idx % items.length) + items.length) % items.length;
      lbOpen = true;
      updatePositions();
      lb.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      document.dispatchEvent(new CustomEvent('snt-lightbox-open'));
      lb.querySelector('.snt-cf-lb-close')?.focus({ preventScroll: true });
    }

    function closeLightbox() {
      lbOpen = false;
      lb.classList.remove('is-open');
      document.body.style.overflow = '';
      resetTimer();
      document.dispatchEvent(new CustomEvent('snt-lightbox-close'));
    }

    function resetTimer() {
      clearInterval(timer);
      timer = setInterval(() => {
        if (!paused && !lbOpen && !document.hidden) {
          cur = (cur + 1) % items.length;
          updatePositions();
        }
      }, AUTO_MS);
    }

    // Card clicks: center opens lightbox, side card rotates to center
    cards.forEach((card, i) => {
      card.addEventListener('click', () => {
        if (i === cur) openLightbox(i);
        else show(i);
      });
    });

    wrap.querySelector('.snt-cf-prev').addEventListener('click', (e) => { e.stopPropagation(); show(cur - 1); });
    wrap.querySelector('.snt-cf-next').addEventListener('click', (e) => { e.stopPropagation(); show(cur + 1); });
    dots.forEach(d => d.addEventListener('click', () => show(Number(d.dataset.idx))));

    stageEl.addEventListener('mouseenter', () => { paused = true; });
    stageEl.addEventListener('mouseleave', () => { paused = false; });

    // Touch swipe on coverflow stage
    let sx = 0, sy = 0;
    stageEl.addEventListener('touchstart', (e) => {
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; paused = true;
    }, { passive: true });
    stageEl.addEventListener('touchend', (e) => {
      paused = false;
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy)) {
        show(dx < 0 ? cur + 1 : cur - 1);
      }
    }, { passive: true });

    // Lightbox controls
    lb.querySelector('.snt-cf-lb-close').addEventListener('click', closeLightbox);
    lb.querySelector('.snt-cf-lb-prev').addEventListener('click', (e) => { e.stopPropagation(); show(cur - 1); });
    lb.querySelector('.snt-cf-lb-next').addEventListener('click', (e) => { e.stopPropagation(); show(cur + 1); });
    lbThumbs.forEach(t => t.addEventListener('click', (e) => { e.stopPropagation(); show(Number(t.dataset.idx)); }));
    lb.addEventListener('click', (e) => {
      if (e.target === lb || e.target === lb.querySelector('.snt-cf-lb-main')) closeLightbox();
    });

    // Touch swipe inside lightbox
    let lsx = 0, lsy = 0;
    lb.addEventListener('touchstart', (e) => {
      lsx = e.touches[0].clientX; lsy = e.touches[0].clientY;
    }, { passive: true });
    lb.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - lsx;
      const dy = e.changedTouches[0].clientY - lsy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        show(dx < 0 ? cur + 1 : cur - 1);
      }
    }, { passive: true });

    // Keyboard navigation when lightbox is open
    document.addEventListener('keydown', (e) => {
      if (!lbOpen) return;
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') show(cur - 1);
      else if (e.key === 'ArrowRight') show(cur + 1);
    });

    updatePositions();
    resetTimer();
  }

  function run() {
    document.querySelectorAll('#sec-gallery').forEach(mountGallery);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();
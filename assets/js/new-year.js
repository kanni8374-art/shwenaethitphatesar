// Myanmar midnight is independent of the visitor's local time zone.
(() => {
  const start = Date.parse('2027-01-01T00:00:00+06:30');
  const end = Date.parse('2027-01-04T00:00:00+06:30');
  const root = document.documentElement;
  function refresh() {
    const now = Date.now();
    const active = now >= start && now < end;
    if (active !== root.classList.contains('new-year')) {
      root.classList.toggle('new-year', active);
      document.dispatchEvent(new Event('snt-offer-change'));
    }
    const days = document.getElementById('nyDays');
    if (active && days) {
      const seconds = Math.ceil((end - now) / 1000);
      const parts = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24,
        Math.floor(seconds / 60) % 60, seconds % 60];
      ['nyDays','nyHours','nyMinutes','nySeconds'].forEach((id, i) => {
        document.getElementById(id).textContent = String(parts[i]).padStart(2, '0');
      });
    }
    clearTimeout(timer);
    if (now < end) {
      timer = setTimeout(refresh, Math.min(86400000, active && days ? 1000 : (active ? end : start) - now));
    }
  }
  let timer;
  refresh();
  document.addEventListener('DOMContentLoaded', refresh);
  window.addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', refresh);
})();

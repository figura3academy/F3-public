/* Figura 3: shared date-based activity display helpers.
   Local calendar dates are used consistently across Dashboard and Progreso. */
(function () {
  'use strict';
  function key(value) {
    if (!value) return null;
    const d = new Date(value);
    if (!Number.isFinite(d.getTime())) return null;
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function dayOffset(n) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - n);
    return key(d);
  }
  function calculate(activities) {
    const counts = new Map();
    (activities || []).forEach(a => {
      const k = key(a.updated_at || a.created_at || a.completed_at || a.answered_at || a.started_at);
      if (k) counts.set(k, (counts.get(k) || 0) + 1);
    });
    const labels = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
    const week = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      week.push({ label: labels[d.getDay()], value: counts.get(dayOffset(i)) || 0, hot: i === 0 });
    }
    let streak = 0;
    const start = counts.get(dayOffset(0)) ? 0 : 1;
    for (let i = start; i < 3650; i++) {
      if (counts.get(dayOffset(i))) streak++;
      else break;
    }
    return { week, streak };
  }
  window.F3Streak = { calculate, computeStreak: activities => calculate(activities).streak };
})();

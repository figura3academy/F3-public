/* These are independent arithmetic examples, not AMIB material or product records. */
(() => {
  'use strict';
  const examples = [
    { text: 'Una caja contiene 4 filas de 6 fichas. ¿Cuántas fichas hay?', options: [10, 20, 24], answer: 24, explanation: '4 × 6 = 24.' },
    { text: 'Tienes 20 fichas y usas una cuarta parte. ¿Cuántas te quedan?', options: [5, 15, 16], answer: 15, explanation: 'Usas 5, por lo que quedan 15.' },
    { text: 'Dos grupos tienen 8 y 12 fichas. ¿Cuál es el tamaño promedio?', options: [8, 10, 20], answer: 10, explanation: '(8 + 12) ÷ 2 = 10.' }
  ];
  const byId = id => document.getElementById(id);
  let index = 0, completed = 0, hits = 0;
  const events = [];
  const theme = byId('demo-theme'), exercise = byId('exercise');
  const next = byId('next'), feedback = byId('feedback');
  function syncTheme() {
    const dark = document.documentElement.dataset.theme === 'dark';
    theme.setAttribute('aria-pressed', String(dark));
    theme.textContent = dark ? 'Modo claro' : 'Modo oscuro';
  }
  theme.addEventListener('click', () => { window.F3Theme.toggle(); syncTheme(); });
  new MutationObserver(syncTheme).observe(document.documentElement, {attributes:true,attributeFilter:['data-theme']});
  syncTheme();
  function render() {
    const item = examples[index];
    const question = document.createElement('p');
    question.textContent = item.text;
    question.tabIndex = -1;
    const controls = document.createElement('div');
    controls.className = 'option-set';
    item.options.forEach(value => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.value = String(value);
      button.textContent = String(value);
      controls.append(button);
    });
    controls.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button || button.disabled) return;
      const right = Number(button.dataset.value) === item.answer;
      completed++;
      if (right) hits++;
      events.push({created_at:new Date().toISOString()});
      byId('completed').textContent = completed;
      byId('correct').textContent = hits;
      const streak = window.F3Streak.computeStreak(events);
      byId('streak').textContent = streak + (streak === 1 ? ' día' : ' días');
      for (const option of controls.children) {
        option.disabled = true;
        option.classList.toggle('correct', Number(option.dataset.value) === item.answer);
      }
      feedback.textContent = (right ? 'Correcto. ' : 'No es esa opción. ') + item.explanation;
      next.hidden = false;
      next.focus();
    });
    exercise.replaceChildren(question, controls);
    next.hidden = true;
    feedback.textContent = '';
    return question;
  }
  next.addEventListener('click', () => { index = (index + 1) % examples.length; render().focus(); });
  render();
})();

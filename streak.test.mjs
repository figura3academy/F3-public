import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

const root = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(root, 'f3-streak.js'), 'utf8');
const context = { window: {} };
runInNewContext(source, context, { filename: 'f3-streak.js' });
const { calculate, computeStreak } = context.window.F3Streak;

function dateAtNoon(daysAgo) {
  const value = new Date();
  value.setHours(12, 0, 0, 0);
  value.setDate(value.getDate() - daysAgo);
  return value.toISOString();
}

test('sin actividad devuelve racha cero y siete días en la semana', () => {
  const result = calculate([]);
  assert.equal(result.streak, 0);
  assert.equal(result.week.length, 7);
  assert.equal(result.week.every(day => day.value === 0), true);
  assert.equal(result.week[6].hot, true);
});

test('dos actividades hoy cuentan por separado pero forman una sola jornada de racha', () => {
  const result = calculate([{ updated_at: dateAtNoon(0) }, { updated_at: dateAtNoon(0) }]);
  assert.equal(result.streak, 1);
  assert.equal(result.week[6].value, 2);
  assert.equal(computeStreak([{ updated_at: dateAtNoon(0) }]), 1);
});

test('actividad de ayer mantiene la racha aunque hoy no haya estudiado', () => {
  const result = calculate([{ created_at: dateAtNoon(1) }]);
  assert.equal(result.streak, 1);
  assert.equal(result.week[5].value, 1);
  assert.equal(result.week[6].value, 0);
});

test('racha consecutiva abarca hoy, ayer y anteayer', () => {
  const result = calculate([0, 1, 2].map(offset => ({ completed_at: dateAtNoon(offset) })));
  assert.equal(result.streak, 3);
});

test('un hueco interrumpe la racha aunque existan registros antiguos', () => {
  const result = calculate([0, 2, 3].map(offset => ({ answered_at: dateAtNoon(offset) })));
  assert.equal(result.streak, 1);
});

test('usa la fecha updated_at cuando hay varias marcas temporales', () => {
  const result = calculate([{ updated_at: dateAtNoon(0), created_at: dateAtNoon(5) }]);
  assert.equal(result.streak, 1);
  assert.equal(result.week[6].value, 1);
  assert.equal(result.week[1].value, 0);
});

test('ignora fechas inválidas y entradas vacías sin generar actividad ficticia', () => {
  const result = calculate([{ updated_at: 'fecha-imposible' }, {}, { started_at: null }]);
  assert.equal(result.streak, 0);
  assert.equal(result.week.reduce((sum, day) => sum + day.value, 0), 0);
});

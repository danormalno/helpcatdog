const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync(`${__dirname}/index.html`, 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]);
const context = vm.createContext({ window: {} });
for (const script of scripts) {
  new vm.Script(script);
  if (script.trim().startsWith('window.__ANIMALS__')) vm.runInContext(script, context);
}

const cardSource = html.match(/  function cardHtml\(a\)\{[\s\S]*?\n  \}\n  function renderCards/)[0]
  .replace(/\n  function renderCards$/, '');
context.esc = value => (value || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
context.speciesIcon = species => species === 'cat' ? '🐱' : '🐶';
vm.runInContext(cardSource, context);

const animals = context.window.__ANIMALS__;
assert(animals.length > 0);
for (const animal of animals) {
  const card = context.cardHtml(animal);
  assert.equal((card.match(/class="ribbon"/g) || []).length, 1, animal.name);
  assert(card.includes(`class="ribbon">${animal.adopted ? 'Вже вдома' : 'Шукає дім'}</span>`), animal.name);
}
assert(context.cardHtml({ ...animals[0], adopted: false, ribbon: '' }).includes('>Шукає дім</span>'));
assert(context.cardHtml({ ...animals[0], adopted: true, ribbon: 'Шукає дім' }).includes('>Вже вдома</span>'));

const donate = html.match(/<li class="help-donate">([\s\S]*?)<\/li>/)[1];
assert(donate.includes('href="https://send.monobank.ua/jar/2vTZ5txnwo"'));
assert(donate.includes('target="_blank" rel="noopener"'));
assert(donate.includes('class="donate-cta">Підтримати на Monobank ↗'));
assert(html.includes('.help-donate a:focus-visible'));
console.log(`OK: ${animals.length} animal status badges, donation link and visible call to action; all scripts parse.`);

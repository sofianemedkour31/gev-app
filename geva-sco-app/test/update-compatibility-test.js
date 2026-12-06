const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const GevaExport = require('../geva-export.js');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const plain = value => JSON.parse(JSON.stringify(value));

// Representative v1 records, including fields belonging to the former workflow.
const legacy = {
  eleves: [{
    id: 'existing-1', created: '2026-09-01', updated: '2026-11-18',
    v: { _nom: 'EXEMPLE', _prenom: 'Camille', _annee: '2026-2027',
      _naissance: '2017-06-04', _dateEss: '2026-12-10', Lire: 'C', PAI: true,
      Scolarite: '#1', Communication_Cadre1: 'Observation déjà rédigée.' },
    notes: { Communication_Cadre1: 'Notes privées à conserver.' },
    baseline: { year: '2025-2026', values: { Lire: 'D' }, rawText: 'Ancienne référence' },
    guided: { Lire: { answer: 'Réponse déjà saisie.' } },
  }, { id: 'existing-2', v: { _prenom: 'Alex', Ecrire: 'B' }, notes: {} }],
  currentId: 'existing-1',
};

function boot(database = legacy) {
  const storage = new Map([
    ['gevasco-ulis-v1', JSON.stringify(database)],
    ['gevasco-ulis-settings', JSON.stringify({ token: 'test-token', defaults: { CMP: true }, participants: 'Référent ; Enseignant' })],
  ]);
  const writes = [];
  const timers = new Map();
  const elements = new Map();
  const listeners = new Map();
  const element = selector => {
    if (!elements.has(selector)) elements.set(selector, {
      innerHTML: '', textContent: '', value: '', style: {}, dataset: {},
      addEventListener() {}, classList: { add() {}, remove() {}, toggle() {} },
      querySelectorAll: () => [],
    });
    return elements.get(selector);
  };
  const context = vm.createContext({
    console, Blob, Uint8Array, GevaExport, CSS: { escape: x => x },
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem(key, value) { writes.push(key); storage.set(key, value); },
    },
    sessionStorage: { getItem: () => 'history', setItem() {} },
    document: {
      querySelector: s => s.startsWith('#') ? element(s) : null,
      querySelectorAll: () => [], addEventListener() {},
    },
    setTimeout(fn) { const id = timers.size + 1; timers.set(id, fn); return id; },
    clearTimeout(id) { timers.delete(id); },
    fetch: async () => ({ ok: true, arrayBuffer: async () => fs.readFileSync(path.join(root, 'geva-sco-reexamen.pdf')) }),
    addEventListener(name, callback) { listeners.set(name, callback); }, scrollTo() {},
  });
  context.window = context;
  context.self = context;
  vm.runInContext(fs.readFileSync(path.join(root, 'guide-redaction.js'), 'utf8'), context);
  const inline = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)]
    .map(m => m[1]).filter(x => x.trim()).join('\n');
  vm.runInContext(inline, context);
  vm.runInContext(fs.readFileSync(path.join(root, 'analyse.js'), 'utf8'), context);
  return { context, storage, writes, timers, listeners, elements };
}

test('opening the update and saving preserve all existing records and settings', async () => {
  const app = boot();
  await app.listeners.get('DOMContentLoaded')();
  assert.equal(app.writes.length, 0, 'opening the update must not overwrite storage');
  assert.equal(vm.runInContext('section', app.context), 'ident');
  const actual = plain(vm.runInContext('db', app.context));
  assert.equal(actual.currentId, legacy.currentId);
  assert.equal(actual.eleves.length, 2);
  for (const [i, old] of legacy.eleves.entries()) {
    for (const [key, value] of Object.entries(old)) assert.deepEqual(actual.eleves[i][key], value, key);
    assert.deepEqual(actual.eleves[i].sources, []);
    assert.deepEqual(actual.eleves[i].history, []);
  }
  vm.runInContext('save()', app.context);
  for (const timer of app.timers.values()) timer();
  assert.deepEqual(JSON.parse(app.storage.get('gevasco-ulis-v1')), actual);
  assert.equal(vm.runInContext('settings.token', app.context), 'test-token');
  assert.equal(vm.runInContext('settings.defaults.CMP', app.context), true);
});

test('every updated section renders with an existing dossier', async () => {
  const app = boot();
  await app.listeners.get('DOMContentLoaded')();
  const sections = vm.runInContext('SECTIONS.map(s => s.id)', app.context);
  for (const id of sections) {
    const markup = vm.runInContext(`RENDER[${JSON.stringify(id)}]()`, app.context);
    assert.match(markup, /<h1>/, id);
    assert.doesNotMatch(markup, /undefined/, id);
  }
});

test('JSON backup retains legacy fields and newly added analysis data', async () => {
  const app = boot();
  await app.listeners.get('DOMContentLoaded')();
  vm.runInContext(`cur().sources.push({id:'S1', texte:'Source conservée'});
    download = blob => { globalThis.backup = blob; }; menuAction('save-all');`, app.context);
  const backup = JSON.parse(await app.context.backup.text());
  assert.equal(backup.eleves.length, 2);
  assert.deepEqual(backup.eleves[0].v, legacy.eleves[0].v);
  assert.deepEqual(backup.eleves[0].baseline, legacy.eleves[0].baseline);
  assert.equal(backup.eleves[0].sources[0].texte, 'Source conservée');
});

test('existing dossier exports to an editable PDF without losing observations or ratings', async () => {
  const app = boot();
  await app.listeners.get('DOMContentLoaded')();
  const bytes = await vm.runInContext('buildPdf(false)', app.context);
  const result = await GevaExport.read(bytes);
  assert.equal(result.eleveId, legacy.currentId);
  assert.equal(result.editable, true);
  assert.equal(result.values.Communication_Cadre1, legacy.eleves[0].v.Communication_Cadre1);
  assert.equal(result.values.Lire, 'C');
  assert.equal(result.values.PAI, 'Oui');
});

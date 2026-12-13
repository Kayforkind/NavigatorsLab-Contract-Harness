const test = require('node:test'), assert = require('node:assert/strict');
const { SPEC, run } = require('./logic.js'), sample = require('./sample.json');
test('T131 detects missing field, type mutation, new required request key, and status drift', () => {
  const r = run(sample.input);
  assert.equal(r.case.gate, 'Blocked');
  assert.ok(r.findings.length >= 4);
});
test('T131 backward-compatible evolution reaches Ready', () => { assert.equal(run(SPEC.presets[1].input).case.gate, 'Ready'); });
test('T131 rejects malformed JSON', () => { assert.throws(() => run(null)); assert.throws(() => run({ before: '{bad', after: '{}' })); });
test('T131 exposes its catalog case gate', () => {
  const r = run(sample.input);
  assert.equal(r.case.id, SPEC.case.id);
  assert.equal(r.case.gate, r.metrics.find(m => m.label === 'Case gate').value);
  assert.equal(r.case.acceptance.length, 3);
});

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { TacticalEstimator, isSupportedHost, parseMultiplier } = require('../src/content/index.js');

test('median averages middle values; reset clears observations', () => {
  const engine = TacticalEstimator();
  [1, 2, 4, 5].forEach(value => engine.observe(value));
  assert.equal(engine.nextEstimate().median, 3);
  engine.reset();
  assert.deepEqual(engine.nextEstimate(), { round: 0, estimate: null, median: null });
});

test('no seeded result or estimate before three observations', () => {
  const engine = TacticalEstimator();
  assert.equal(engine.observe(NaN), false);
  engine.observe(2);
  assert.equal(engine.nextEstimate().estimate, null);
  engine.observe(2);
  engine.observe(2);
  assert.equal(engine.nextEstimate().estimate, 2);
});

test('strict parsing and exact host suffix', () => {
  assert.equal(parseMultiplier('۱٫۵۶×'), 1.56);
  assert.equal(parseMultiplier('Round 3: 1.56×'), null);
  assert.equal(isSupportedHost('games.aliencdn.com'), true);
  assert.equal(isSupportedHost('aliencdn.com.example.org'), false);
});

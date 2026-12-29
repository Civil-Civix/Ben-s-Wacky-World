const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'accounts.js'), 'utf8');
const start = source.indexOf(' const towerId=');
const end = source.indexOf(" document.querySelectorAll('[data-ranking]')", start);
assert.ok(start >= 0 && end > start, 'Arcade section boundaries changed');
const arcade = source.slice(start, end);

function createHarness() {
  const handlers = new Map();
  const posts = [];
  const frame = {};
  const element = { dataset: {}, contentWindow: frame, append() {}, before() {}, setAttribute() {} };
  const window = { addEventListener(name, fn) { handlers.set(name, fn); } };
  const document = { querySelectorAll() { return []; }, createElement() { return { ...element, dataset: {} }; }, addEventListener() {} };
  const context = {
    window, document, location: { origin: 'https://example.test' },
    $: selector => selector === '#game-stage iframe' ? element : element,
    api: async (url, options) => { posts.push({ url, ...JSON.parse(JSON.stringify(options)) }); return { improved: true }; },
    setTimeout, clearTimeout, console, Map, Set, Object, Number, String, Math,
    alert() {}, prompt() { throw Error('Unexpected manual prompt'); }
  };
  vm.runInNewContext('let me=null,game=null;\n' + arcade +
    '\n globalThis.setState=(user,id)=>{me=user;game=id;};', context);
  return {
    posts, frame,
    flush() { handlers.get('pagehide')(); },
    state(user, game) { context.setState(user, game); },
    send(game, score, overrides = {}) {
      handlers.get('message')({ origin: 'https://example.test', source: frame,
        data: { type: 'bww:arcade-score', game, score }, ...overrides });
    }
  };
}
async function settle() { await new Promise(resolve => setImmediate(resolve)); }

async function run() {
  for (const game of ['slope', 'reincarnage']) {
    const h = createHarness();
    const user = { id: 'qa-user' };
    h.state(null, game);
    h.send(game, 12);
    h.state(user, game);
    h.send(game === 'slope' ? 'reincarnage' : 'slope', 12);
    h.send(game, 12, { origin: 'https://other.test' });
    h.send(game, 12, { source: {} });
    h.send(game, 12, { data: { type: 'other', game, score: 12 } });
    for (const score of [-1, 0, 1.5, '12', NaN, 2147483648]) h.send(game, score);
    await settle();
    assert.equal(h.posts.length, 0, game + ': invalid events rejected');
    h.send(game, 12);
    await settle();
    assert.equal(h.posts.length, 1, game + ': first score saved');
    assert.equal(h.posts[0].url, '/arcade/score');
    assert.deepEqual(h.posts[0].data, { game, score: 12 });
    h.send(game, 12);
    h.send(game, 11);
    await settle();
    assert.equal(h.posts.length, 1, game + ': duplicates and lower scores ignored');
    if(game==='reincarnage'){
      h.send(game, 17);
      assert.equal(h.posts.length, 1, 'Live updates wait for a batch');
    }
    h.send(game, 20);
    h.flush();
    await settle();
    assert.equal(h.posts.length, 2, game + ': improved score saved');
    assert.deepEqual(h.posts[1].data, { game, score: 20 });
    console.log('PASS', game);
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });

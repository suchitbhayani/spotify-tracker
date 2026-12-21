const test = require('node:test');
const assert = require('node:assert/strict');
const discover = require('../services/discover');

test('live queue prefers collaborations, removes top tracks and alternates seeds', async () => {
  const a = { id: 'a', name: 'A' };
  const b = { id: 'b', name: 'B' };
  const guest = { id: 'g', name: 'Guest' };
  const song = (id, ...artists) => ({ id, name: id, artists });
  const result = await discover(async (path, params) => {
    if (path === '/me/top/artists') return { items: [a, b] };
    if (path === '/me/top/tracks') return { items: [song('known', a)] };
    const items = params.q === 'artist:"A"'
      ? [song('wrong', b), song('known', a), song('solo', a), song('duet', a, guest), song('both', a, b)]
      : [song('both', a, b), song('second', b)];
    return { tracks: { items } };
  });
  assert.deepEqual(result.queue.map(t => t.id), ['duet', 'both', 'solo', 'second']);
  assert.equal(result.queue[0].reason, 'A with Guest');
});

test('empty listening history needs no searches', async () => {
  const result = await discover(async path => {
    assert.notEqual(path, '/search');
    return { items: [] };
  });
  assert.deepEqual(result.queue, []);
});

test('partial catalog failures retain successful lists and total failures surface', async () => {
  const a = { id: 'a', name: 'A' };
  const get = async (path, params) => {
    if (path === '/me/top/artists') return { items: [a, { id: 'b', name: 'B' }] };
    if (path === '/me/top/tracks') return { items: [] };
    if (params.q === 'artist:"B"') throw new Error('limited');
    return { tracks: { items: [{ id: 'x', name: 'Song', artists: [a] }] } };
  };
  const result = await discover(get);
  assert.equal(result.partial, true);
  assert.equal(result.queue.length, 1);
  await assert.rejects(discover((path, params) => path === '/search'
    ? Promise.reject(new Error('limited')) : get(path, params)), /limited/);
});

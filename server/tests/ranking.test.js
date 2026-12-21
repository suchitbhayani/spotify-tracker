const test = require('node:test');
const assert = require('node:assert/strict');
const {
  getCuratedRecommendations: curate,
  getRecommendationDetails,
  jaccardSimilarity,
  rankCandidates
} = require('../utils/recommendationCuration');

test('Jaccard measures overlap and handles empty sets', () => {
  assert.equal(jaccardSimilarity(new Set('abcde'), new Set('defgh')), 0.25);
  assert.equal(jaccardSimilarity(new Set(), new Set()), 0);
});

test('overlap breaks a positional tie in favor of the connected seed', () => {
  const ranked = rankCandidates([['solo'], ['a', 'shared'], ['b', 'shared']]);
  assert.deepEqual(ranked.map(t => t.id), ['shared', 'a', 'b', 'solo']);
  assert.equal(ranked[1].score, 5.5 + 0.1 / 3);
});

test('a repeated third choice beats a single first choice', () => {
  assert.deepEqual(curate([['a','b','x'], ['c','d','x']], 1), ['x']);
});

test('duplicate IDs within a seed count once', () => {
  assert.deepEqual(rankCandidates([['a','a','b']]), rankCandidates([['a','b']]));
});

test('only available unique tracks are returned', () => {
  assert.deepEqual(curate([[], ['a'], ['a']]), ['a']);
  assert.deepEqual(curate([]), []);
});

test('cap defers overrepresented seeds and backfills if needed', () => {
  const common = ['a', 'b', 'c', 'd', 'e'];
  assert.deepEqual(curate([common, common, ['f'], ['g'], ['h']]), ['a','b','f','g','h']);
  assert.deepEqual(curate([common, common, common]), common);
});

test('details match returned IDs and include both seeds in the bonus', () => {
  const lists = [['a', 'shared'], ['b', 'shared']];
  const details = getRecommendationDetails(lists);
  assert.deepEqual(details.map(track => track.trackId), curate(lists));
  assert.deepEqual(details[0], {
    trackId: 'shared',
    finalScore: 9.413,
    jaccardBonus: 0.067,
    supportingArtists: 2,
    reason: 'Appeared in 2 artist lists'
  });
});

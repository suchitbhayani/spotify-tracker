function jaccardSimilarity(a, b) {
  let overlap = 0;
  for (const id of a) if (b.has(id)) overlap++;
  const union = a.size + b.size - overlap;
  return union ? overlap / union : 0;
}

// Each list represents one seed artist. Compute each pair's overlap once.
function rankCandidates(lists) {
  const sets = lists.map(list => new Set(list));
  const bonuses = sets.map(() => 0);
  for (let i = 0; i < sets.length; i++) {
    for (let j = i + 1; j < sets.length; j++) {
      const bonus = 0.1 * jaccardSimilarity(sets[i], sets[j]);
      bonuses[i] += bonus;
      bonuses[j] += bonus;
    }
  }

  const tracks = new Map();
  sets.forEach((ids, seed) => {
    let position = 0;
    for (const id of ids) {
      if (!tracks.has(id)) tracks.set(id, { id, seeds: [], score: 0, jaccardBonus: 0 });
      const track = tracks.get(id);
      track.seeds.push(seed);
      track.score += Math.max(0, 5 - position) + 0.5;
      track.jaccardBonus += bonuses[seed];
      position++;
    }
  });
  for (const track of tracks.values()) {
    track.score += track.jaccardBonus + 0.5 * Math.log(track.seeds.length);
  }
  return [...tracks.values()].sort((a, b) => b.score - a.score);
}

function getRecommendationDetails(lists, targetCount = 5) {
  if (!Array.isArray(lists) || targetCount <= 0) return [];
  const valid = lists.filter(list => Array.isArray(list) && list.length);
  if (!valid.length) return [];

  const limit = Math.ceil(targetCount / valid.length) + 1;
  const counts = valid.map(() => 0);
  const selected = [];
  const deferred = [];
  for (const track of rankCandidates(valid)) {
    if (track.seeds.some(seed => counts[seed] >= limit)) {
      deferred.push(track);
      continue;
    }
    selected.push(track);
    for (const seed of track.seeds) counts[seed]++;
    if (selected.length === targetCount) break;
  }
  // Relax the seed cap only when necessary to fill the requested list.
  return selected.concat(deferred).slice(0, targetCount).map(track => ({
    trackId: track.id,
    finalScore: Number(track.score.toFixed(3)),
    jaccardBonus: Number(track.jaccardBonus.toFixed(3)),
    supportingArtists: track.seeds.length,
    reason: track.seeds.length === 1
      ? 'Appeared in one artist list'
      : `Appeared in ${track.seeds.length} artist lists`
  }));
}

function getCuratedRecommendations(lists, targetCount) {
  return getRecommendationDetails(lists, targetCount).map(track => track.trackId);
}

module.exports = { jaccardSimilarity, rankCandidates, getRecommendationDetails, getCuratedRecommendations };

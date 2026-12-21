// Keep Spotify catalog browsing separate from model inference.
async function discover(get) {
  const [artists, tracks] = await Promise.all([
    get('/me/top/artists', { limit: 10 }),
    get('/me/top/tracks', { limit: 50 })
  ]);
  const seeds = artists.items.slice(0, 5);
  const searches = await Promise.allSettled(seeds.map(artist =>
    get('/search', { type: 'track', q: 'artist:"' + artist.name.replaceAll('"', '') + '"', limit: 10 })
  ));
  const failed = searches.filter(result => result.status === 'rejected');
  if (seeds.length && failed.length === seeds.length) throw failed[0].reason;

  const known = new Set(artists.items.map(a => a.id));
  const seen = new Set(tracks.items.map(t => t.id));
  const lists = searches.map((result, i) => {
    if (result.status === 'rejected') return [];
    const seed = seeds[i];
    return result.value.tracks.items
      .filter(t => t?.id && t.name && t.is_playable !== false && t.artists.some(a => a.id === seed.id))
      .map(t => {
        const guest = t.artists.find(a => a.id && !known.has(a.id));
        return {
          id: t.id, title: t.name, artists: t.artists.map(a => a.name).join(', '),
          image: t.album?.images?.[0]?.url, collaboration: Boolean(guest),
          reason: guest ? seed.name + ' with ' + guest.name : 'From your top artists: ' + seed.name
        };
      })
      .sort((a, b) => Number(b.collaboration) - Number(a.collaboration));
  });

  // Take turns across artists, even when a list contains familiar tracks.
  const queue = [];
  while (lists.some(list => list.length)) {
    for (const list of lists) {
      while (list.length && seen.has(list[0].id)) list.shift();
      if (!list.length) continue;
      const track = list.shift();
      seen.add(track.id);
      queue.push(track);
    }
  }
  return {
    queue, partial: failed.length > 0,
    artists: artists.items.map(a => ({ id: a.id, name: a.name, image: a.images?.[0]?.url }))
  };
}

module.exports = discover;

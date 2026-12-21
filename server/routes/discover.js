const axios = require('axios');
const router = require('express').Router();
const discover = require('../services/discover');

router.get('/discover', async (req, res) => {
  res.set('Cache-Control', 'private, no-store');
  const token = req.session.access_token;
  if (!token) return res.status(401).json({ error: 'Connect Spotify first.' });
  try {
    const result = await discover(async (path, params) => {
      const response = await axios.get('https://api.spotify.com/v1' + path, {
        headers: { Authorization: 'Bearer ' + token }, params, timeout: 5000
      });
      return response.data;
    });
    return res.json(result);
  } catch (err) {
    const status = err.response?.status;
    if (status === 401) return res.status(401).json({ error: 'Reconnect Spotify.' });
    if (status === 403) return res.status(403).json({ error: 'Spotify denied access. Check your app permissions.' });
    if (status === 429) {
      const wait = err.response.headers?.['retry-after'];
      if (wait) res.set('Retry-After', wait);
      return res.status(429).json({ error: 'Spotify is busy. Try again ' + (wait ? 'in ' + wait + ' seconds.' : 'later.') });
    }
    return res.status(502).json({ error: 'Could not load Spotify tracks. Please try again.' });
  }
});

module.exports = router;

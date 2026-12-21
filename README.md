# Spotify Tracker

A team prototype for exploring Spotify top artists and generating track suggestions from artist names. React displays top artists. Recommendation endpoints exist separately. The current UI disables the artist selection and automatic recommendation flow.

## How suggestions work

1. Express handles Spotify OAuth with PKCE and requests up to ten top artists through `GET /api/top_artists`.
2. FastAPI exposes the training vocabulary at `GET /artists`. For `GET /predict?user_id=...`, pass an exact artist name from that list. Unknown names return 404.
3. LightFM ranks tracks for that artist. The response contains five Million Song Dataset IDs. These need a catalog lookup before they can become playable Spotify links.
4. Express automatically generates recommendations when at least five distinct names match via `POST /api/check_artists_availability`. Manual `POST /api/recommend` requires five or more distinct supported names. Both routes pass full prediction lists to the [shared reranker](server/utils/recommendationCuration.js) and save up to five unique tracks to MongoDB. If all predictions fail or are empty, the routes return 502 without saving.

## Ranking example

Both routes keep `recommendations` as track IDs and return `recommendationDetails` alongside them in the same order. Scores are ranking weights, not predicted ratings.

```json
{"trackId":"shared","finalScore":9.413,"jaccardBonus":0.067,"supportingArtists":2,"reason":"Appeared in 2 artist lists"}
```


If two artists both rank a track third, it earns 6 position points, 1 frequency point and 0.5 times ln(2) for consensus. That beats a single first-place result at 5.5 before similarity bonuses. Each seed also contributes 0.1 times the sum of its Jaccard similarities with other seed lists. This rewards overlapping lists, even for a track unique to one of them. A soft cap on results per seed makes room for other lists. These weights are heuristics and have not been validated against listener feedback.

Run `npm --prefix server test` with Node 20+ to test ranking without external services.

## Local development

Run each service in its own terminal from the repository root. Use a Python environment with build tools for LightFM. Only load trusted pickle files.

```sh
cd api
python -m pip install -r requirements.txt
python -m uvicorn main:app --port 8000
```

Open http://127.0.0.1:8000/docs to try the model independently of Spotify and MongoDB.

Copy `server/.env.example` to `server/.env`. Set MONGO_URI, ML_SERVICE_URL (http://127.0.0.1:8000), SESSION_SECRET, CLIENT_ID, SPOTIFY_REDIRECT_URI and FRONTEND_URI. Match the registered Spotify callback to the Express auth route.

```sh
cd server
npm ci
npm start
```

```sh
cd client
npm ci
npm run dev
```

## Training and testing

[Training script](ml_training/training.py) reads HDF5 files under /data/MillionSongSubset and writes artifacts under /api. Artist names are the user rows. An artist's own tracks are positives. The model uses BPR, 25 dimensions, 12 epochs and six audio attributes. Serving uses the mapping bundled with the model. The original standalone dataset pickle has reversed counts.

Run `python tests/test_prediction.py` from the root with NumPy and FastAPI installed. It substitutes a deterministic scorer to check catalog coverage and unknown artists. It does not measure ranking quality.

"""Rank tracks for artist names represented in the training set."""

from fastapi import FastAPI, HTTPException
import pickle
import numpy as np
import os

# load model & dataset
BASE_DIR = os.path.dirname(__file__)  # folder containing main.py

MODEL_PATH = os.path.join(BASE_DIR, "lightfm_msd_model.pkl")
with open(MODEL_PATH, "rb") as f:
    # Keep IDs aligned with the exact model that learned their embeddings.
    model, dataset = pickle.load(f)

user_mapping, _, item_mapping, _ = dataset.mapping()
internal_to_item = {v: k for k, v in item_mapping.items()}
# Older standalone dataset files have their artist and track counts reversed.
num_items = len(item_mapping)

# Fast API
app = FastAPI(title="Spotify LightFM Recommender")

@app.get('/artists')
def artists():
    """
    Returns all artists we can make recommendations for
    """
    artist_list = sorted(user_mapping.keys())
    return {"artists": artist_list}

@app.get("/predict")
def predict(user_id: str):
    """
    Predict top 5 tracks for an existing artist.
    """

    if user_id not in user_mapping:
        raise HTTPException(status_code=404, detail=f"Artist '{user_id}' not in training dataset")

    internal_user_id = user_mapping[user_id]

    scores = model.predict(
        user_ids=internal_user_id,
        item_ids=np.arange(num_items),
    )
    top_indices = np.argsort(-scores)[:5]
    top_item_ids = [internal_to_item[i] for i in top_indices]

    return {
        "user_id": user_id,
        "top_items": top_item_ids,
        "cold_start": False
    }
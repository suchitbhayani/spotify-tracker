"""Exercise the prediction handler without loading pickled objects or needing LightFM."""
import runpy
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

import numpy as np
from fastapi import HTTPException


class PredictionTest(unittest.TestCase):
    def setUp(self):
        model, dataset = Mock(), Mock()
        tracks = {f"track{i}": i for i in range(10)}
        dataset.mapping.return_value = ({"seed": 0}, {}, tracks, {})
        model.predict.side_effect = lambda user_ids, item_ids: item_ids.astype(float)
        path = Path(__file__).resolve().parents[1] / "api" / "main.py"
        with patch("pickle.load", return_value=(model, dataset)):
            self.api = runpy.run_path(str(path))
        self.model = model

    def test_full_catalog_including_last_track(self):
        result = self.api["predict"]("seed")
        np.testing.assert_array_equal(
            self.model.predict.call_args.kwargs["item_ids"], np.arange(10)
        )
        self.assertEqual(result["top_items"], [f"track{i}" for i in range(9, 4, -1)])

    def test_unknown_artist(self):
        with self.assertRaises(HTTPException) as error:
            self.api["predict"]("unknown")
        self.assertEqual(error.exception.status_code, 404)
        self.model.predict.assert_not_called()


if __name__ == "__main__":
    unittest.main()

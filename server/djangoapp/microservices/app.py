import os
from pathlib import Path

import nltk
from flask import Flask, jsonify, request
from nltk.sentiment import SentimentIntensityAnalyzer

nltk.data.path.insert(0, str(Path(__file__).resolve().parent))
sia = SentimentIntensityAnalyzer(lexicon_file="sentiment/vader_lexicon.zip/vader_lexicon/vader_lexicon.txt")
app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024


@app.get("/")
def home():
    return "Sentiment service ready"


@app.get("/analyze/<path:text>")
def analyze_path(text):
    return classify(text)


@app.post("/analyze")
def analyze():
    data = request.get_json(silent=True)
    return classify(data.get("text") if isinstance(data, dict) else None)


def classify(text):
    if not isinstance(text, str) or not 0 < len(text.strip()) <= 1500:
        return jsonify(error="Text must contain 1–1500 characters."), 400
    score = sia.polarity_scores(text)["compound"]
    sentiment = "neutral"
    if score >= 0.05:
        sentiment = "positive"
    elif score <= -0.05:
        sentiment = "negative"
    return jsonify(sentiment=sentiment)


if __name__ == "__main__":
    app.run(port=int(os.environ.get("PORT", "5050")))

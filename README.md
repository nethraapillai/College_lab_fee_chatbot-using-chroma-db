# Campus Companion

A Flask-powered college assistant that answers questions using the notices in
`chroma_db` and a locally running Ollama model. The responsive chat interface
uses Tailwind CSS.

## Run locally

1. Install the Python dependencies: `python3 -m pip install -r requirements.txt`
2. Make sure Ollama is running and has the models used by the app:
   `ollama pull nomic-embed-text` and `ollama pull llama3.2`
3. Start the app from this directory: `python3 chatbot.py`
4. Open [http://127.0.0.1:5000](http://127.0.0.1:5000)

The chat endpoint accepts `POST /api/chat` with JSON such as
`{"message":"When are exams?"}` and returns an answer with its document sources.
The app binds to localhost by default.

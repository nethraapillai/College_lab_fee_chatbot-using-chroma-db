import logging
from functools import lru_cache
from pathlib import Path
from threading import Lock

from flask import Flask, jsonify, render_template, request
from langchain_chroma import Chroma
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain_ollama import ChatOllama, OllamaEmbeddings


logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).resolve().parent
MAX_MESSAGE_LENGTH = 2_000
initialization_lock = Lock()

app = Flask(__name__)


@lru_cache(maxsize=1)
def get_chat_components():
    embeddings = OllamaEmbeddings(model="nomic-embed-text")
    database = Chroma(
        persist_directory=str(BASE_DIR / "chroma_db"),
        embedding_function=embeddings,
    )
    retriever = database.as_retriever(search_kwargs={"k": 4})
    llm = ChatOllama(model="llama3.2", temperature=0)
    prompt = ChatPromptTemplate.from_template(
        """You are a helpful college assistant.
Answer ONLY using the context below.
If the answer is not in the context, say "I don't know".

Context:
{context}

Question: {question}
"""
    )
    return retriever, prompt | llm | StrOutputParser()


def answer_question(question):
    with initialization_lock:
        retriever, chain = get_chat_components()

    documents = retriever.invoke(question)
    context = "\n\n".join(document.page_content for document in documents)
    answer = chain.invoke({"context": context, "question": question})

    sources = []
    seen_sources = set()
    for document in documents:
        source = document.metadata.get("source")
        page = document.metadata.get("page")
        key = (source, page)
        if source and key not in seen_sources:
            sources.append({"document": str(source), "page": page})
            seen_sources.add(key)

    return {"answer": answer, "sources": sources}


@app.get("/")
def home():
    return render_template("index.html")


@app.get("/api/health")
def health():
    return jsonify({"status": "ok"})


@app.post("/api/chat")
def chat():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict) or not isinstance(payload.get("message"), str):
        return jsonify({"error": "Send a JSON object with a message string."}), 400

    message = payload["message"].strip()
    if not message:
        return jsonify({"error": "Type a message before sending."}), 400
    if len(message) > MAX_MESSAGE_LENGTH:
        return jsonify(
            {"error": f"Messages must be {MAX_MESSAGE_LENGTH} characters or fewer."}
        ), 400

    try:
        return jsonify(answer_question(message))
    except Exception:
        logger.exception("Unable to answer chat request")
        return jsonify(
            {
                "error": (
                    "The assistant is temporarily unavailable. Check that the local "
                    "knowledge database and Ollama models are available, then try again."
                )
            }
        ), 503


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 
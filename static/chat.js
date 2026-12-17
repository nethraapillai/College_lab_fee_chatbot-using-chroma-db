const form = document.querySelector("#chat-form");
const input = document.querySelector("#message-input");
const messages = document.querySelector("#messages");
const conversation = document.querySelector("#conversation");
const sendButton = document.querySelector("#send-button");
const sendIcon = document.querySelector("#send-icon");
const loadingIcon = document.querySelector("#loading-icon");

function scrollToLatest() {
  conversation.scrollTop = conversation.scrollHeight;
}

function addMessage(role, text, sources = []) {
  const isUser = role === "user";
  const row = document.createElement("div");
  row.className = isUser ? "flex justify-end" : "flex gap-3";

  if (!isUser) {
    const avatar = document.createElement("span");
    avatar.className = "assistant-avatar mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-indigo-600 text-xs font-semibold text-white";
    avatar.textContent = "CC";
    row.append(avatar);
  }

  const content = document.createElement("div");
  content.className = isUser ? "max-w-[85%] sm:max-w-[75%]" : "max-w-[min(90%,620px)]";

  const label = document.createElement("p");
  label.className = `mb-2 text-xs font-semibold ${isUser ? "text-right text-slate-500" : "text-slate-500"}`;
  label.textContent = isUser ? "You" : "Campus Companion";

  const bubble = document.createElement("div");
  bubble.className = isUser
    ? "message-copy rounded-2xl rounded-tr-md bg-indigo-600 px-4 py-3.5 text-sm leading-6 text-white"
    : "message-copy rounded-2xl rounded-tl-md border border-slate-100 bg-slate-50 px-4 py-3.5 text-sm leading-6 text-slate-700 sm:px-5";
  bubble.textContent = text;

  content.append(label, bubble);

  if (!isUser && sources.length > 0) {
    const sourceList = document.createElement("div");
    sourceList.className = "mt-3 flex flex-wrap gap-2";
    for (const source of sources) {
      const chip = document.createElement("span");
      chip.className = "inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-500";
      chip.textContent = source.page
        ? `${source.document} · page ${source.page}`
        : source.document;
      sourceList.append(chip);
    }
    content.append(sourceList);
  }

  row.append(content);
  messages.append(row);
  scrollToLatest();
  return row;
}

function addTypingIndicator() {
  const row = document.createElement("div");
  row.className = "flex gap-3";
  row.innerHTML = `
    <span class="assistant-avatar mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-indigo-600 text-xs font-semibold text-white">CC</span>
    <div>
      <p class="mb-2 text-xs font-semibold text-slate-500">Campus Companion</p>
      <div class="flex h-11 items-center gap-1.5 rounded-2xl rounded-tl-md border border-slate-100 bg-slate-50 px-5">
        <span class="typing-dot h-1.5 w-1.5 rounded-full bg-indigo-400"></span>
        <span class="typing-dot h-1.5 w-1.5 rounded-full bg-indigo-400"></span>
        <span class="typing-dot h-1.5 w-1.5 rounded-full bg-indigo-400"></span>
      </div>
    </div>`;
  messages.append(row);
  scrollToLatest();
  return row;
}

function setLoading(loading) {
  sendButton.disabled = loading;
  input.disabled = loading;
  sendIcon.classList.toggle("hidden", loading);
  loadingIcon.classList.toggle("hidden", !loading);
}

async function sendMessage(message) {
  addMessage("user", message);
  input.value = "";
  input.style.height = "auto";
  setLoading(true);
  const typing = addTypingIndicator();

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    });
    const result = await response.json();
    typing.remove();

    if (!response.ok) {
      addMessage("assistant", result.error || "Something went wrong. Please try again.");
      return;
    }

    addMessage("assistant", result.answer, result.sources);
  } catch {
    typing.remove();
    addMessage("assistant", "I couldn't connect to the assistant. Please check your connection and try again.");
  } finally {
    setLoading(false);
    input.focus();
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const message = input.value.trim();
  if (message && !sendButton.disabled) {
    sendMessage(message);
  }
});

input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 128)}px`;
});

input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});

document.querySelectorAll("[data-prompt]").forEach((button) => {
  button.addEventListener("click", () => {
    input.value = button.dataset.prompt;
    form.requestSubmit();
  });
});

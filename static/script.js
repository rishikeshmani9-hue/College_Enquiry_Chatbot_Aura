const chatForm = document.getElementById("chat-form");
const userInput = document.getElementById("user-input");
const chatBox = document.getElementById("chat-box");
const statusText = document.getElementById("status-text");
const statusDot = document.getElementById("status-dot");

function appendMessage(text, sender, mode = null, imageUrl = null) {
  const msgDiv = document.createElement("div");
  msgDiv.classList.add("message", sender === "user" ? "user-message" : "bot-message");
  msgDiv.textContent = text;

  if (imageUrl) {
    const img = document.createElement("img");
    img.src = imageUrl;
    img.alt = "KKMMPTC Campus";
    img.classList.add("chat-image");
    msgDiv.appendChild(img);
  }

  if (sender === "bot" && mode) {
    const badge = document.createElement("div");
    badge.classList.add("mode-badge");
    if (mode === "online") {
      badge.textContent = "✦ AI Agent (Online)";
      statusText.textContent = "Online | AI Agent Enabled";
      statusDot.className = "dot online";
    } else {
      badge.textContent = "⚡ Offline Mode";
      statusText.textContent = "Offline | Local Rule Engine";
      statusDot.className = "dot offline";
    }
    msgDiv.appendChild(document.createElement("br"));
    msgDiv.appendChild(badge);
  }

  chatBox.appendChild(msgDiv);
  chatBox.scrollTop = chatBox.scrollHeight;
  return msgDiv;
}

chatForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const message = userInput.value.trim();
  if (!message) return;

  appendMessage(message, "user");
  userInput.value = "";

  const typingBubble = appendMessage("Thinking...", "bot");

  try {
    const res = await fetch("/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message })
    });

    const data = await res.json();
    typingBubble.remove();
    appendMessage(data.reply, "bot", data.mode, data.image_url || null);
  } catch (err) {
    typingBubble.remove();
    appendMessage(
      "⚡ Server connection lost. Please check if Flask is running.",
      "bot",
      "offline"
    );
  }
});
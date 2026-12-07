const chatForm = document.getElementById("chat-form");
const userInput = document.getElementById("user-input");
const chatBox = document.getElementById("chat-box");
const statusBadge = document.getElementById("status-badge");

const menuToggle = document.getElementById("menu-toggle");
const menuDrawer = document.getElementById("menu-drawer");
const menuChips = document.querySelectorAll(".menu-chip");
const aiImgPreset = document.getElementById("ai-img-preset");
const clearChatBtn = document.getElementById("clear-chat-btn");

menuToggle.addEventListener("click", () => {
    menuDrawer.classList.toggle("hidden");
});

menuChips.forEach((chip) => {
    chip.addEventListener("click", () => {
        const query = chip.getAttribute("data-query");
        menuDrawer.classList.add("hidden");
        sendMessage(query);
    });
});

aiImgPreset.addEventListener("click", () => {
    menuDrawer.classList.add("hidden");
    userInput.value = "Generate ";
    userInput.focus();
});

clearChatBtn.addEventListener("click", () => {
    chatBox.innerHTML = `
        <div class="message bot-message">
            <div class="bubble">
                Chat cleared! 🧹 Tap <strong>☰ Menu</strong> above or ask me anything about KKMMPTC.
            </div>
        </div>
    `;
    menuDrawer.classList.add("hidden");
});

function appendMessage(text, sender, imageUrl = null, mode = null) {
    const msgDiv = document.createElement("div");
    msgDiv.className = `message ${sender === "user" ? "user-message" : "bot-message"}`;

    const bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.textContent = text;

    if (imageUrl) {
        const img = document.createElement("img");
        img.src = imageUrl;
        img.alt = "Generated visual";
        bubble.appendChild(img);
    }

    if (sender === "bot" && mode) {
        const tag = document.createElement("div");
        tag.className = "mode-tag";
        tag.textContent = mode === "online" ? "✦ AI Agent" : "⚡ Offline Mode";
        bubble.appendChild(document.createElement("br"));
        bubble.appendChild(tag);
    }

    msgDiv.appendChild(bubble);
    chatBox.appendChild(msgDiv);
    chatBox.scrollTop = chatBox.scrollHeight;
}

async function sendMessage(messageText) {
    const trimmed = messageText.trim();
    if (!trimmed) return;

    appendMessage(trimmed, "user");
    userInput.value = "";

    const typingDiv = document.createElement("div");
    typingDiv.className = "message bot-message";
    typingDiv.innerHTML = `<div class="bubble">Thinking...</div>`;
    chatBox.appendChild(typingDiv);
    chatBox.scrollTop = chatBox.scrollHeight;

    try {
        const response = await fetch("/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message: trimmed })
        });

        const data = await response.json();
        typingDiv.remove();

        if (data.mode === "online") {
            statusBadge.textContent = "Online | Gemini AI + Offline Fallback 🟢";
        } else {
            statusBadge.textContent = "Offline | Local Rule Engine 🟡";
        }

        appendMessage(data.reply, "bot", data.image_url || null, data.mode);
    } catch (error) {
        typingDiv.remove();
        appendMessage("⚡ Server connection lost. Please try again in a moment.", "bot", null, "offline");
    }
}

chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    sendMessage(userInput.value);
});

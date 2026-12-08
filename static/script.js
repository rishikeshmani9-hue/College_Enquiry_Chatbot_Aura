const chatForm = document.getElementById("chat-form");
const userInput = document.getElementById("user-input");
const chatBox = document.getElementById("chat-box");
const statusBadge = document.getElementById("status-badge");

const menuToggle = document.getElementById("menu-toggle");
const menuDrawer = document.getElementById("menu-drawer");
const menuChips = document.querySelectorAll(".menu-chip");
const pillBtns = document.querySelectorAll(".pill-btn");
const aiImgPreset = document.getElementById("ai-img-preset");
const clearChatBtn = document.getElementById("clear-chat-btn");

const slides = document.querySelectorAll(".bg-slide");
let currentSlide = 0;

if (slides.length > 1) {
    setInterval(() => {
        slides[currentSlide].classList.remove("active");
        currentSlide = (currentSlide + 1) % slides.length;
        slides[currentSlide].classList.add("active");
    }, 6000);
}

menuToggle.addEventListener("click", () => {
    menuDrawer.classList.toggle("hidden");
});

function bindQuickButtons(buttons) {
    buttons.forEach((btn) => {
        btn.addEventListener("click", () => {
            const query = btn.getAttribute("data-query");
            menuDrawer.classList.add("hidden");
            sendMessage(query);
        });
    });
}

bindQuickButtons(menuChips);
bindQuickButtons(pillBtns);

aiImgPreset.addEventListener("click", () => {
    menuDrawer.classList.add("hidden");
    userInput.value = "Generate ";
    userInput.focus();
});

const initialWelcomeHTML = chatBox.innerHTML.trim();

clearChatBtn.addEventListener("click", () => {
    chatBox.innerHTML = initialWelcomeHTML;
    menuDrawer.classList.add("hidden");
});

function formatBotMarkdown(rawText) {
    let safe = rawText
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

    safe = safe.replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>");
    safe = safe.replace(/^\s*\*\*(.+?)\*\*\s*$/gm, '<span class="section-pointer"><span class="pointer-arrow">▸</span><strong>$1</strong></span>');
    safe = safe.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    safe = safe.replace(/(^|\s)\*([^*\n]+?)\*(?=\s|$|[.,!?:;])/g, "$1<em>$2</em>");
    safe = safe.replace(/^\s*#{1,6}\s+(.+)$/gm, '<span class="section-pointer"><span class="pointer-arrow">▸</span><strong>$1</strong></span>');
    safe = safe.replace(/^\s*[\*\-]\s+/gm, "• ");

    // 1. Convert Markdown links [Label](https://...) into clickable anchors
    safe = safe.replace(
        /\[([^\]]+)\]\((https?:\/\/[^\s<]+)\)/g,
        '<a class="chat-link" href="$2" target="_blank" rel="noopener noreferrer">$1 <span class="link-arrow">↗</span></a>'
    );

    // 2. Convert remaining bare http(s) URLs into clickable anchors without grabbing trailing HTML attributes
    safe = safe.replace(
        /(^|[\s(>])(https?:\/\/[^\s<]+?)(?=[.,!?;:)]*(?:\s|<|$))/g,
        '$1<a class="chat-link" href="$2" target="_blank" rel="noopener noreferrer">$2 <span class="link-arrow">↗</span></a>'
    );

    return safe;
}

function appendMessage(text, sender, imageUrl = null, mode = null) {
    const msgDiv = document.createElement("div");
    msgDiv.className = `message ${sender === "user" ? "user-message" : "bot-message"}`;

    const bubble = document.createElement("div");
    bubble.className = "bubble";

    if (sender === "bot") {
        bubble.innerHTML = formatBotMarkdown(text);
    } else {
        bubble.textContent = text;
    }

    if (imageUrl) {
        const img = document.createElement("img");
        img.src = imageUrl;
        img.alt = "Generated AI Visual";
        bubble.appendChild(img);
    }

    if (sender === "bot" && mode) {
        const footer = document.createElement("div");
        footer.className = "msg-footer";

        const tag = document.createElement("span");
        tag.className = mode === "online" ? "mode-tag" : "mode-tag offline";
        tag.textContent = mode === "online" ? "✦ Gemini AI" : "⚡ Local Engine";

        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "copy-btn";
        copyBtn.textContent = "Copy";
        copyBtn.addEventListener("click", () => {
            navigator.clipboard.writeText(text);
            copyBtn.textContent = "Copied ✓";
            setTimeout(() => { copyBtn.textContent = "Copy"; }, 1800);
        });

        footer.appendChild(tag);
        footer.appendChild(copyBtn);
        bubble.appendChild(footer);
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
    typingDiv.innerHTML = `
        <div class="bubble">
            <div class="typing-dots"><span></span><span></span><span></span></div>
        </div>
    `;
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
            statusBadge.innerHTML = '<span class="status-dot online"></span> Online • Gemini 3.5 + FLUX.1';
        } else {
            statusBadge.innerHTML = '<span class="status-dot offline"></span> Offline • Local Rule Engine';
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


// Auto-embed interactive Google Maps card when KKMMPTC location is shown
(function () {
    const chatBox = document.getElementById("chat-box");
    if (!chatBox) return;

    const injectMapIfLocation = (node) => {
        if (!node || node.nodeType !== 1) return;
        const bubble = node.classList && node.classList.contains("bubble")
            ? node
            : node.querySelector && node.querySelector(".bubble");
        if (!bubble || bubble.dataset.mapInjected) return;

        const text = bubble.innerText || "";
        if (text.includes("Kallettumkara") && (text.includes("680 683") || text.includes("maps.google.com") || text.includes("0480-2720746"))) {
            bubble.dataset.mapInjected = "true";
            const mapCard = document.createElement("div");
            mapCard.style.cssText = "margin-top:12px;border-radius:12px;overflow:hidden;border:1px solid rgba(255,255,255,0.18);background:#0f172a;";
            mapCard.innerHTML = `
                <iframe
                    title="KKMMPTC Kallettumkara Location"
                    src="https://maps.google.com/maps?q=KKMMPTC%20Mala%20Kallettumkara%20Thrissur&t=&z=15&ie=UTF8&iwloc=&output=embed"
                    width="100%"
                    height="210"
                    style="border:0;display:block;"
                    loading="lazy"
                    referrerpolicy="no-referrer-when-downgrade">
                </iframe>
                <a href="https://maps.google.com/?q=KKMMPTC+Mala+Kallettumkara+Thrissur"
                   target="_blank"
                   rel="noopener noreferrer"
                   style="display:block;padding:9px 12px;text-align:center;font-size:13px;font-weight:600;color:#38bdf8;text-decoration:none;background:rgba(15,23,42,0.95);">
                   📍 Open KKMMPTC Kallettumkara in Google Maps ↗
                </a>
            `;
            bubble.appendChild(mapCard);
            chatBox.scrollTop = chatBox.scrollHeight;
        }
    };

    const observer = new MutationObserver((mutations) => {
        for (const m of mutations) {
            m.addedNodes.forEach(injectMapIfLocation);
        }
    });
    observer.observe(chatBox, { childList: true, subtree: true });
})();


// Live Date & Time widget in header + instant Date & Time response card
(function () {
    const badge = document.getElementById("live-datetime");
    const formatNow = () => {
        const now = new Date();
        const datePart = now.toLocaleDateString("en-IN", {
            weekday: "short",
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
        const timePart = now.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: true
        });
        return { datePart, timePart };
    };

    if (badge) {
        const tick = () => {
            const { datePart, timePart } = formatNow();
            badge.textContent = `🕒 ${datePart} • ${timePart}`;
        };
        tick();
        setInterval(tick, 1000);
    }

    // Intercept "What is the current date and time?" chip/query for instant zero-latency reply
    document.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-query]");
        if (!btn) return;
        const q = (btn.getAttribute("data-query") || "").toLowerCase();
        if (q.includes("date and time")) {
            const chatBox = document.getElementById("chat-box");
            if (!chatBox) return;
            const { datePart, timePart } = formatNow();
            setTimeout(() => {
                const msg = document.createElement("div");
                msg.className = "message bot-message";
                msg.innerHTML = `<div class="bubble"><strong>Current Date & Time</strong><br>📅 <strong>Date:</strong> ${datePart}<br>🕒 <strong>Time:</strong> ${timePart}</div>`;
                chatBox.appendChild(msg);
                chatBox.scrollTop = chatBox.scrollHeight;
            }, 150);
        }
    });
})();

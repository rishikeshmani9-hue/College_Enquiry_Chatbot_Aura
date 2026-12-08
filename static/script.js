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


// Competitive Chess Engine with Adjustable Elo (800 - 2400) — Smooth Animated Edition
(function () {
    const openBtn = document.getElementById("open-chess-btn");
    const closeBtn = document.getElementById("close-chess-btn");
    const modal = document.getElementById("chess-modal");
    const boardEl = document.getElementById("chess-board");
    const statusEl = document.getElementById("chess-status");
    const eloSelect = document.getElementById("chess-elo");
    const newBtn = document.getElementById("chess-new-btn");
    const undoBtn = document.getElementById("chess-undo-btn");
    const flipBtn = document.getElementById("chess-flip-btn");
    const infoEl = document.getElementById("chess-captured");

    if (!openBtn || !modal || !boardEl) return;

    let game = null;
    let selectedSq = null;
    let legalTargets = [];
    let flipped = false;
    let lastMove = null;
    let aiThinking = false;
    let audioCtx = null;
    const ttCache = new Map();

    const UNICODE = {
        wp: "♙", wn: "♘", wb: "♗", wr: "♖", wq: "♕", wk: "♔",
        bp: "♟", bn: "♞", bb: "♝", br: "♜", bq: "♛", bk: "♚"
    };

    const PIECE_VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

    // Fast opening replies for Black so early turns feel instantaneous
    const OPENING_BOOK = {
        "e4": ["e5", "c5", "e6", "c6"],
        "d4": ["d5", "Nf6", "e6"],
        "c4": ["e5", "Nf6", "c5"],
        "Nf3": ["d5", "Nf6", "c5"]
    };

    const PST = {
        p: [
            0,  0,  0,  0,  0,  0,  0,  0,
            50, 50, 50, 50, 50, 50, 50, 50,
            10, 10, 20, 30, 30, 20, 10, 10,
             5,  5, 10, 25, 25, 10,  5,  5,
             0,  0,  0, 20, 20,  0,  0,  0,
             5, -5,-10,  0,  0,-10, -5,  5,
             5, 10, 10,-20,-20, 10, 10,  5,
             0,  0,  0,  0,  0,  0,  0,  0
        ],
        n: [
            -50,-40,-30,-30,-30,-30,-40,-50,
            -40,-20,  0,  0,  0,  0,-20,-40,
            -30,  0, 10, 15, 15, 10,  0,-30,
            -30,  5, 15, 20, 20, 15,  5,-30,
            -30,  0, 15, 20, 20, 15,  0,-30,
            -30,  5, 10, 15, 15, 10,  5,-30,
            -40,-20,  0,  5,  5,  0,-20,-40,
            -50,-40,-30,-30,-30,-30,-40,-50
        ],
        b: [
            -20,-10,-10,-10,-10,-10,-10,-20,
            -10,  0,  0,  0,  0,  0,  0,-10,
            -10,  0,  5, 10, 10,  5,  0,-10,
            -10,  5,  5, 10, 10,  5,  5,-10,
            -10,  0, 10, 10, 10, 10,  0,-10,
            -10, 10, 10, 10, 10, 10, 10,-10,
            -10,  5,  0,  0,  0,  0,  5,-10,
            -20,-10,-10,-10,-10,-10,-10,-20
        ],
        r: [
             0,  0,  0,  0,  0,  0,  0,  0,
             5, 10, 10, 10, 10, 10, 10,  5,
            -5,  0,  0,  0,  0,  0,  0, -5,
            -5,  0,  0,  0,  0,  0,  0, -5,
            -5,  0,  0,  0,  0,  0,  0, -5,
            -5,  0,  0,  0,  0,  0,  0, -5,
            -5,  0,  0,  0,  0,  0,  0, -5,
             0,  0,  0,  5,  5,  0,  0,  0
        ],
        q: [
            -20,-10,-10, -5, -5,-10,-10,-20,
            -10,  0,  0,  0,  0,  0,  0,-10,
            -10,  0,  5,  5,  5,  5,  0,-10,
             -5,  0,  5,  5,  5,  5,  0, -5,
              0,  0,  5,  5,  5,  5,  0, -5,
            -10,  5,  5,  5,  5,  5,  0,-10,
            -10,  0,  5,  0,  0,  0,  0,-10,
            -20,-10,-10, -5, -5,-10,-10,-20
        ],
        k: [
            -30,-40,-40,-50,-50,-40,-40,-30,
            -30,-40,-40,-50,-50,-40,-40,-30,
            -30,-40,-40,-50,-50,-40,-40,-30,
            -30,-40,-40,-50,-50,-40,-40,-30,
            -20,-30,-30,-40,-40,-30,-30,-20,
            -10,-20,-20,-20,-20,-20,-20,-10,
             20, 20,  0,  0,  0,  0, 20, 20,
             20, 30, 10,  0,  0, 10, 30, 20
        ]
    };

    function playTone(type) {
        try {
            if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            if (audioCtx.state === "suspended") audioCtx.resume();
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            const now = audioCtx.currentTime;
            if (type === "capture") {
                osc.frequency.setValueAtTime(240, now);
                osc.frequency.exponentialRampToValueAtTime(110, now + 0.08);
            } else if (type === "check") {
                osc.frequency.setValueAtTime(520, now);
                osc.frequency.exponentialRampToValueAtTime(680, now + 0.11);
            } else {
                osc.frequency.setValueAtTime(340, now);
                osc.frequency.exponentialRampToValueAtTime(190, now + 0.055);
            }
            gain.gain.setValueAtTime(0.08, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
            osc.start(now);
            osc.stop(now + 0.12);
        } catch (_) {}
    }

    function evaluateBoard(g) {
        const b = g.board();
        let score = 0;
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const piece = b[r][c];
                if (!piece) continue;
                const idx = piece.color === "w" ? r * 8 + c : (7 - r) * 8 + c;
                const val = PIECE_VAL[piece.type] + (PST[piece.type][idx] || 0);
                score += piece.color === "w" ? val : -val;
            }
        }
        return score;
    }

    function orderMoves(moves) {
        return moves.sort((a, b) => {
            const scoreA = (a.captured ? 10 * PIECE_VAL[a.captured] - PIECE_VAL[a.piece] : 0) + (a.promotion ? 800 : 0);
            const scoreB = (b.captured ? 10 * PIECE_VAL[b.captured] - PIECE_VAL[b.piece] : 0) + (b.promotion ? 800 : 0);
            return scoreB - scoreA;
        });
    }

    function minimax(g, depth, alpha, beta, maximizing) {
        const key = g.fen().split(" ").slice(0, 4).join(" ") + "|" + depth;
        if (ttCache.has(key)) return ttCache.get(key);

        if (depth === 0 || g.game_over()) {
            let res;
            if (g.in_checkmate()) res = maximizing ? -99999 - depth : 99999 + depth;
            else if (g.in_draw() || g.in_stalemate() || g.in_threefold_repetition()) res = 0;
            else res = evaluateBoard(g);
            return res;
        }

        const moves = orderMoves(g.moves({ verbose: true }));
        let best;
        if (maximizing) {
            best = -Infinity;
            for (const m of moves) {
                g.move(m);
                const ev = minimax(g, depth - 1, alpha, beta, false);
                g.undo();
                if (ev > best) best = ev;
                if (ev > alpha) alpha = ev;
                if (beta <= alpha) break;
            }
        } else {
            best = Infinity;
            for (const m of moves) {
                g.move(m);
                const ev = minimax(g, depth - 1, alpha, beta, true);
                g.undo();
                if (ev < best) best = ev;
                if (ev < beta) beta = ev;
                if (beta <= alpha) break;
            }
        }
        if (ttCache.size > 25000) ttCache.clear();
        ttCache.set(key, best);
        return best;
    }

    function chooseBestAIMove(g, elo) {
        const hist = g.history();
        if (hist.length === 1 && OPENING_BOOK[hist[0]] && elo >= 1200) {
            const choices = OPENING_BOOK[hist[0]];
            const san = choices[Math.floor(Math.random() * choices.length)];
            const legal = g.moves({ verbose: true }).find(m => m.san === san);
            if (legal) return legal;
        }

        const moves = orderMoves(g.moves({ verbose: true }));
        if (!moves.length) return null;

        const config = {
            800:  { depth: 1, noise: 260 },
            1200: { depth: 2, noise: 105 },
            1600: { depth: 2, noise: 30 },
            2000: { depth: 3, noise: 8 },
            2400: { depth: 3, noise: 0 }
        }[elo] || { depth: 2, noise: 50 };

        let bestMove = moves[0];
        let bestScore = Infinity;

        for (const m of moves) {
            g.move(m);
            let score = minimax(g, config.depth - 1, -Infinity, Infinity, true);
            g.undo();
            if (config.noise > 0) score += (Math.random() - 0.5) * config.noise;
            if (score < bestScore) {
                bestScore = score;
                bestMove = m;
            }
        }
        return bestMove;
    }

    function updateStatus() {
        if (!game) return;
        const elo = eloSelect.value;
        if (game.in_checkmate()) {
            statusEl.textContent = game.turn() === "w"
                ? `Checkmate! AI (${elo} Elo) wins.`
                : `Checkmate! You defeated ${elo} Elo AI! 🏆`;
        } else if (game.in_draw() || game.in_stalemate()) {
            statusEl.textContent = "Game drawn!";
        } else if (aiThinking) {
            statusEl.textContent = `AI (${elo} Elo) is thinking...`;
        } else {
            const chk = game.in_check() ? " — Check!" : "";
            statusEl.textContent = (game.turn() === "w" ? "Your turn (White)" : `AI (${elo} Elo) turn`) + chk;
        }
        const hist = game.history();
        infoEl.textContent = hist.length ? `Last moves: ${hist.slice(-6).join(" ")}` : "Tap a White piece to move";
    }

    function renderBoard(animateMove) {
        if (!game) return;

        // Capture old square screen coordinates before re-rendering for smooth FLIP glide
        let fromRect = null;
        if (animateMove && animateMove.from) {
            const oldSq = boardEl.querySelector(`[data-sq="${animateMove.from}"]`);
            if (oldSq) fromRect = oldSq.getBoundingClientRect();
        }

        boardEl.innerHTML = "";
        const board = game.board();
        const files = ["a", "b", "c", "d", "e", "f", "g", "h"];
        const inCheck = game.in_check();
        const turnColor = game.turn();

        for (let rIdx = 0; rIdx < 8; rIdx++) {
            for (let cIdx = 0; cIdx < 8; cIdx++) {
                const r = flipped ? 7 - rIdx : rIdx;
                const c = flipped ? 7 - cIdx : cIdx;
                const sqName = files[c] + (8 - r);
                const piece = board[r][c];

                const sqEl = document.createElement("div");
                sqEl.dataset.sq = sqName;
                sqEl.className = "chess-sq " + ((r + c) % 2 === 0 ? "light" : "dark");
                if (selectedSq === sqName) sqEl.classList.add("selected");
                if (lastMove && (lastMove.from === sqName || lastMove.to === sqName)) sqEl.classList.add("last-move");
                if (inCheck && piece && piece.type === "k" && piece.color === turnColor) sqEl.classList.add("in-check");
                if (legalTargets.includes(sqName)) {
                    sqEl.classList.add("legal");
                    if (piece) sqEl.classList.add("has-piece");
                }

                if (piece) {
                    const span = document.createElement("span");
                    span.className = piece.color === "w" ? "chess-piece-w" : "chess-piece-b";
                    span.textContent = UNICODE[piece.color + piece.type];
                    sqEl.appendChild(span);

                    if (animateMove && animateMove.to === sqName && fromRect) {
                        requestAnimationFrame(() => {
                            const toRect = sqEl.getBoundingClientRect();
                            const dx = fromRect.left - toRect.left;
                            const dy = fromRect.top - toRect.top;
                            span.style.transition = "none";
                            span.style.transform = `translate(${dx}px, ${dy}px)`;
                            requestAnimationFrame(() => {
                                span.style.transition = "transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)";
                                span.style.transform = "translate(0, 0)";
                            });
                        });
                    }
                }

                sqEl.addEventListener("click", () => onSquareClick(sqName));
                boardEl.appendChild(sqEl);
            }
        }
        updateStatus();
    }

    function triggerAudio(moveObj) {
        if (game.in_check() || game.in_checkmate()) playTone("check");
        else if (moveObj && moveObj.captured) playTone("capture");
        else playTone("move");
    }

    function onSquareClick(sqName) {
        if (!game || aiThinking || game.game_over() || game.turn() !== "w") return;

        if (selectedSq && legalTargets.includes(sqName)) {
            const move = game.move({ from: selectedSq, to: sqName, promotion: "q" });
            if (move) {
                lastMove = { from: move.from, to: move.to };
                selectedSq = null;
                legalTargets = [];
                triggerAudio(move);
                renderBoard(lastMove);

                if (!game.game_over()) {
                    aiThinking = true;
                    updateStatus();
                    // Wait for player's slide animation to finish before AI slides back
                    setTimeout(() => {
                        requestAnimationFrame(() => {
                            const aiMove = chooseBestAIMove(game, parseInt(eloSelect.value, 10));
                            if (aiMove) {
                                const played = game.move(aiMove);
                                lastMove = { from: aiMove.from, to: aiMove.to };
                                triggerAudio(played);
                            }
                            aiThinking = false;
                            renderBoard(lastMove);
                        });
                    }, 270);
                }
                return;
            }
        }

        const piece = game.get(sqName);
        if (piece && piece.color === "w") {
            selectedSq = sqName;
            legalTargets = game.moves({ square: sqName, verbose: true }).map(m => m.to);
        } else {
            selectedSq = null;
            legalTargets = [];
        }
        renderBoard(null);
    }

    function initGame() {
        if (typeof Chess === "undefined") {
            statusEl.textContent = "Chess library still loading, try again in a second...";
            return;
        }
        game = new Chess();
        ttCache.clear();
        selectedSq = null;
        legalTargets = [];
        lastMove = null;
        aiThinking = false;
        renderBoard(null);
    }

    openBtn.addEventListener("click", () => {
        const drawer = document.getElementById("menu-drawer");
        if (drawer) drawer.classList.add("hidden");
        modal.classList.remove("hidden");
        if (!game) initGame();
        else renderBoard(null);
    });

    closeBtn.addEventListener("click", () => modal.classList.add("hidden"));
    modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.classList.add("hidden");
    });

    newBtn.addEventListener("click", initGame);
    undoBtn.addEventListener("click", () => {
        if (!game || aiThinking) return;
        game.undo();
        game.undo();
        selectedSq = null;
        legalTargets = [];
        lastMove = null;
        renderBoard(null);
    });
    flipBtn.addEventListener("click", () => {
        flipped = !flipped;
        renderBoard(null);
    });
    eloSelect.addEventListener("change", updateStatus);
})();

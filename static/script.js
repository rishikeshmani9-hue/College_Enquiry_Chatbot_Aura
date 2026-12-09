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
            const now = audioCtx.currentTime;

            const beep = (freqStart, freqEnd, dur, wave, vol, delay = 0) => {
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.type = wave;
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.frequency.setValueAtTime(freqStart, now + delay);
                osc.frequency.exponentialRampToValueAtTime(freqEnd, now + delay + dur);
                gain.gain.setValueAtTime(vol, now + delay);
                gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
                osc.start(now + delay);
                osc.stop(now + delay + dur + 0.01);
            };

            if (type === "select") {
                beep(520, 620, 0.04, "sine", 0.05);
            } else if (type === "capture") {
                beep(210, 75, 0.11, "triangle", 0.14);
                beep(420, 160, 0.07, "sine", 0.08, 0.02);
            } else if (type === "castle") {
                beep(310, 190, 0.06, "triangle", 0.10, 0);
                beep(370, 220, 0.06, "triangle", 0.10, 0.08);
            } else if (type === "check") {
                beep(580, 760, 0.10, "sine", 0.12, 0);
                beep(760, 880, 0.12, "sine", 0.12, 0.10);
            } else if (type === "mate") {
                [523, 659, 784, 1046].forEach((f, i) => beep(f, f * 1.02, 0.16, "triangle", 0.12, i * 0.09));
            } else {
                beep(290, 145, 0.065, "triangle", 0.11);
            }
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
        if (game.in_checkmate()) playTone("mate");
        else if (game.in_check()) playTone("check");
        else if (moveObj && (moveObj.flags.includes("k") || moveObj.flags.includes("q"))) playTone("castle");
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
            playTone("select");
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


// AURA Arena Ludo Engine — Ludo Master Pro Edition (Animated 3D Dice, Step Hopping & Full SFX)
(function () {
    const openBtn = document.getElementById("open-ludo-btn");
    const closeBtn = document.getElementById("close-ludo-btn");
    const modal = document.getElementById("ludo-modal");
    const boardEl = document.getElementById("ludo-board");
    const statusEl = document.getElementById("ludo-status");
    const modeSelect = document.getElementById("ludo-mode");
    const diceBtn = document.getElementById("ludo-dice-btn");
    const diceScene = document.getElementById("ludo-dice-scene");
    const diceCube = document.getElementById("ludo-dice-cube");
    const camBtn = document.getElementById("ludo-cam-btn");
    const newBtn = document.getElementById("ludo-new-btn");
    const scoreEl = document.getElementById("ludo-score");

    if (!openBtn || !modal || !boardEl) return;

    const DICE_FACES = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
    let audioCtx = null;

    function playLudoSFX(type) {
        try {
            if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            if (audioCtx.state === "suspended") audioCtx.resume();
            const now = audioCtx.currentTime;

            const tone = (f1, f2, dur, wave, vol, delay = 0) => {
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.type = wave;
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.frequency.setValueAtTime(f1, now + delay);
                osc.frequency.exponentialRampToValueAtTime(f2, now + delay + dur);
                gain.gain.setValueAtTime(vol, now + delay);
                gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
                osc.start(now + delay);
                osc.stop(now + delay + dur + 0.01);
            };

            if (type === "dice_rattle") {
                [0, 0.07, 0.14, 0.22, 0.31, 0.41].forEach((d, i) => {
                    tone(320 + i * 35, 160, 0.045, "triangle", 0.09, d);
                });
            } else if (type === "dice_land") {
                tone(260, 110, 0.09, "sine", 0.13);
            } else if (type === "roll_six") {
                tone(523, 659, 0.10, "triangle", 0.13, 0);
                tone(659, 784, 0.14, "triangle", 0.14, 0.09);
            } else if (type === "hop") {
                tone(440, 620, 0.055, "sine", 0.09);
            } else if (type === "unlock") {
                tone(392, 587, 0.11, "triangle", 0.12);
            } else if (type === "capture") {
                tone(220, 65, 0.18, "sawtooth", 0.14, 0);
                tone(160, 55, 0.20, "triangle", 0.15, 0.05);
            } else if (type === "home") {
                [523, 659, 784].forEach((f, i) => tone(f, f * 1.05, 0.13, "triangle", 0.13, i * 0.08));
            } else if (type === "win") {
                [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, f * 1.03, 0.18, "triangle", 0.14, i * 0.10));
            }
        } catch (_) {}
    }

    const MAIN_LOOP = [
        [13,6],[12,6],[11,6],[10,6],[9,6],
        [8,5],[8,4],[8,3],[8,2],[8,1],[8,0],
        [7,0],[6,0],
        [6,1],[6,2],[6,3],[6,4],[6,5],
        [5,6],[4,6],[3,6],[2,6],[1,6],[0,6],
        [0,7],[0,8],
        [1,8],[2,8],[3,8],[4,8],[5,8],
        [6,9],[6,10],[6,11],[6,12],[6,13],[6,14],
        [7,14],[8,14],
        [8,13],[8,12],[8,11],[8,10],[8,9],
        [9,8],[10,8],[11,8],[12,8],[13,8],[14,8],
        [14,7],[14,6]
    ];

    const SAFE_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

    const PLAYERS = {
        R: {
            id: "R", name: "Red", startIdx: 0,
            homeStretch: [[13,7],[12,7],[11,7],[10,7],[9,7],[8,7]],
            yardCoords: [[10,1],[10,4],[13,1],[13,4]]
        },
        G: {
            id: "G", name: "Green", startIdx: 13,
            homeStretch: [[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]],
            yardCoords: [[1,1],[1,4],[4,1],[4,4]]
        },
        Y: {
            id: "Y", name: "Yellow", startIdx: 26,
            homeStretch: [[1,7],[2,7],[3,7],[4,7],[5,7],[6,7]],
            yardCoords: [[1,10],[1,13],[4,10],[4,13]]
        },
        B: {
            id: "B", name: "Blue", startIdx: 39,
            homeStretch: [[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]],
            yardCoords: [[10,10],[10,13],[13,10],[13,13]]
        }
    };

    let activeOrder = ["R", "Y"];
    let aiPlayers = new Set(["Y"]);
    let turnIdx = 0;
    let diceVal = null;
    let rolling = false;
    let animatingMove = false;
    let waitingForMove = false;
    let movableTokens = [];
    let hoppingToken = null; // { pid, tokIdx }
    let blastCoord = null;   // "r,c"
    let gameOver = false;
    let state = {};

    function setupMode() {
        const mode = modeSelect.value;
        if (mode === "ai-2") { activeOrder = ["R", "Y"]; aiPlayers = new Set(["Y"]); }
        else if (mode === "ai-4") { activeOrder = ["R", "G", "Y", "B"]; aiPlayers = new Set(["G", "Y", "B"]); }
        else if (mode === "mp-2") { activeOrder = ["R", "Y"]; aiPlayers = new Set(); }
        else { activeOrder = ["R", "G", "Y", "B"]; aiPlayers = new Set(); }
    }

    function initLudo() {
        setupMode();
        state = { R: [-1,-1,-1,-1], G: [-1,-1,-1,-1], Y: [-1,-1,-1,-1], B: [-1,-1,-1,-1] };
        turnIdx = 0;
        diceVal = null;
        rolling = false;
        animatingMove = false;
        waitingForMove = false;
        movableTokens = [];
        hoppingToken = null;
        blastCoord = null;
        gameOver = false;
        if (diceCube) diceCube.className = "ludo-dice-cube show-1";
        diceBtn.textContent = "Roll";
        diceBtn.disabled = false;
        renderLudo();
        updateHeader();
    }

    function getGlobalIndex(pid, progress) {
        if (progress < 0 || progress > 50) return -1;
        return (PLAYERS[pid].startIdx + progress) % 52;
    }

    function getTokenCoord(pid, tokIdx, progress) {
        if (progress === -1) return PLAYERS[pid].yardCoords[tokIdx];
        if (progress <= 50) return MAIN_LOOP[getGlobalIndex(pid, progress)];
        const hsIdx = Math.min(progress - 51, 5);
        return PLAYERS[pid].homeStretch[hsIdx];
    }

    function getValidMoves(pid, roll) {
        const valid = [];
        state[pid].forEach((prog, idx) => {
            if (prog === -1 && roll === 6) valid.push(idx);
            else if (prog >= 0 && prog + roll <= 57) valid.push(idx);
        });
        return valid;
    }

    function scoreAIMove(pid, tokIdx, roll) {
        const cur = state[pid][tokIdx];
        if (cur === -1) return 95;
        const next = cur + roll;
        if (next === 57) return 130;
        let score = next;
        if (next <= 50) {
            const targetG = getGlobalIndex(pid, next);
            if (!SAFE_INDICES.has(targetG)) {
                for (const other of activeOrder) {
                    if (other === pid) continue;
                    for (const oProg of state[other]) {
                        if (oProg >= 0 && oProg <= 50 && getGlobalIndex(other, oProg) === targetG) {
                            score += 150;
                        }
                    }
                }
            } else {
                score += 40;
            }
        } else {
            score += 50;
        }
        return score;
    }

    function updateHeader(extraMsg) {
        const pid = activeOrder[turnIdx];
        const pName = PLAYERS[pid].name + (aiPlayers.has(pid) ? " (AI)" : "");
        if (extraMsg) statusEl.textContent = extraMsg;
        else if (gameOver) statusEl.textContent = `🏆 ${pName} wins the Ludo match!`;
        else if (waitingForMove && !animatingMove) statusEl.textContent = `${pName} rolled ${diceVal} — Tap a glowing token!`;
        else statusEl.textContent = `${pName}'s turn — ${aiPlayers.has(pid) ? "AI playing..." : "Roll the dice!"}`;

        scoreEl.textContent = activeOrder
            .map(id => `${PLAYERS[id].name}: ${state[id].filter(p => p === 57).length}/4`)
            .join(" • ");
    }

    function nextTurn(bonusRoll) {
        waitingForMove = false;
        animatingMove = false;
        movableTokens = [];
        hoppingToken = null;
        if (!bonusRoll) {
            turnIdx = (turnIdx + 1) % activeOrder.length;
        }
        renderLudo();
        updateHeader();

        const nextPid = activeOrder[turnIdx];
        if (!gameOver && aiPlayers.has(nextPid)) {
            diceBtn.disabled = true;
            setTimeout(() => rollDice(), 480);
        } else {
            diceBtn.disabled = gameOver;
        }
    }

    // Step-by-step tile hopping animation like Ludo Master
    function executeMoveAnimated(tokIdx) {
        if (animatingMove) return;
        animatingMove = true;
        movableTokens = [];
        const pid = activeOrder[turnIdx];
        const cur = state[pid][tokIdx];

        const finishLanding = (finalProg) => {
            let captured = false;
            const reachedHome = finalProg === 57;

            if (finalProg >= 0 && finalProg <= 50) {
                const gIdx = getGlobalIndex(pid, finalProg);
                if (!SAFE_INDICES.has(gIdx)) {
                    for (const other of activeOrder) {
                        if (other === pid) continue;
                        state[other] = state[other].map(oProg => {
                            if (oProg >= 0 && oProg <= 50 && getGlobalIndex(other, oProg) === gIdx) {
                                captured = true;
                                const [br, bc] = MAIN_LOOP[gIdx];
                                blastCoord = `${br},${bc}`;
                                setTimeout(() => { blastCoord = null; }, 520);
                                return -1;
                            }
                            return oProg;
                        });
                    }
                }
            }

            if (captured) playLudoSFX("capture");
            else if (reachedHome) playLudoSFX("home");

            renderLudo();

            if (state[pid].every(p => p === 57)) {
                gameOver = true;
                waitingForMove = false;
                animatingMove = false;
                diceBtn.disabled = true;
                playLudoSFX("win");
                renderLudo();
                updateHeader();
                return;
            }

            const bonus = diceVal === 6 || captured || reachedHome;
            setTimeout(() => nextTurn(bonus), captured || reachedHome ? 380 : 180);
        };

        // Unlock from yard to start square
        if (cur === -1) {
            state[pid][tokIdx] = 0;
            hoppingToken = { pid, tokIdx };
            playLudoSFX("unlock");
            renderLudo();
            setTimeout(() => finishLanding(0), 220);
            return;
        }

        // Hop one square at a time
        let stepsLeft = diceVal;
        const stepInterval = setInterval(() => {
            state[pid][tokIdx] += 1;
            hoppingToken = { pid, tokIdx };
            playLudoSFX("hop");
            renderLudo();
            stepsLeft -= 1;

            if (stepsLeft <= 0) {
                clearInterval(stepInterval);
                hoppingToken = null;
                finishLanding(state[pid][tokIdx]);
            }
        }, 105);
    }

    function rollDice() {
        if (gameOver || waitingForMove || rolling || animatingMove) return;
        const pid = activeOrder[turnIdx];
        rolling = true;
        diceBtn.disabled = true;

        if (diceCube) {
            diceCube.className = "ludo-dice-cube spinning";
        }
        playLudoSFX("dice_rattle");

        setTimeout(() => {
            rolling = false;
            diceVal = Math.floor(Math.random() * 6) + 1;
            if (diceCube) {
                diceCube.className = `ludo-dice-cube show-${diceVal}`;
            }
            diceBtn.textContent = `Rolled ${diceVal}`;
            playLudoSFX(diceVal === 6 ? "roll_six" : "dice_land");

            const valid = getValidMoves(pid, diceVal);
            if (!valid.length) {
                updateHeader(`${PLAYERS[pid].name} rolled ${diceVal} — No valid moves!`);
                setTimeout(() => nextTurn(false), 650);
                return;
            }

            if (aiPlayers.has(pid)) {
                waitingForMove = true;
                movableTokens = valid;
                renderLudo();
                updateHeader();
                let bestTok = valid[0];
                let bestScore = -Infinity;
                for (const t of valid) {
                    const s = scoreAIMove(pid, t, diceVal);
                    if (s > bestScore) { bestScore = s; bestTok = t; }
                }
                setTimeout(() => executeMoveAnimated(bestTok), 360);
            } else if (valid.length === 1) {
                waitingForMove = true;
                movableTokens = valid;
                renderLudo();
                updateHeader();
                setTimeout(() => executeMoveAnimated(valid[0]), 240);
            } else {
                waitingForMove = true;
                movableTokens = valid;
                renderLudo();
                updateHeader();
            }
        }, 520);
    }

    function getCellClass(r, c) {
        if (r >= 9 && c <= 5) return (r >= 10 && r <= 13 && c >= 1 && c <= 4) ? "yard-inner" : "yard-r";
        if (r <= 5 && c <= 5) return (r >= 1 && r <= 4 && c >= 1 && c <= 4) ? "yard-inner" : "yard-g";
        if (r <= 5 && c >= 9) return (r >= 1 && r <= 4 && c >= 10 && c <= 13) ? "yard-inner" : "yard-y";
        if (r >= 9 && c >= 9) return (r >= 10 && r <= 13 && c >= 10 && c <= 13) ? "yard-inner" : "yard-b";
        if (r >= 6 && r <= 8 && c >= 6 && c <= 8) return "center-home";
        if (r === 13 && c === 6) return "start-r";
        if (r === 6 && c === 1) return "start-g";
        if (r === 1 && c === 8) return "start-y";
        if (r === 8 && c === 13) return "start-b";
        if (c === 7 && r >= 9 && r <= 13) return "path-r";
        if (r === 7 && c >= 1 && c <= 5) return "path-g";
        if (c === 7 && r >= 1 && r <= 5) return "path-y";
        if (r === 7 && c >= 9 && c <= 13) return "path-b";
        return "";
    }

    function renderLudo() {
        boardEl.innerHTML = "";
        const tokenMap = new Map();
        const curPid = activeOrder[turnIdx];

        for (const pid of activeOrder) {
            state[pid].forEach((prog, tokIdx) => {
                const [tr, tc] = getTokenCoord(pid, tokIdx, prog);
                const key = `${tr},${tc}`;
                if (!tokenMap.has(key)) tokenMap.set(key, []);
                tokenMap.get(key).push({
                    pid,
                    tokIdx,
                    hopping: hoppingToken && hoppingToken.pid === pid && hoppingToken.tokIdx === tokIdx,
                    movable: waitingForMove && !animatingMove && pid === curPid && !aiPlayers.has(pid) && movableTokens.includes(tokIdx)
                });
            });
        }

        const starCoords = new Set(Array.from(SAFE_INDICES).map(i => `${MAIN_LOOP[i][0]},${MAIN_LOOP[i][1]}`));

        for (let r = 0; r < 15; r++) {
            for (let c = 0; c < 15; c++) {
                const cell = document.createElement("div");
                const cls = getCellClass(r, c);
                const key = `${r},${c}`;
                cell.className = "ludo-cell" + (cls ? " " + cls : "") + (blastCoord === key ? " capture-flash" : "");

                if (starCoords.has(key)) {
                    const star = document.createElement("span");
                    star.className = "ludo-star";
                    star.textContent = "★";
                    cell.appendChild(star);
                }

                const list = tokenMap.get(key);
                if (list && list.length) {
                    const wrap = document.createElement("div");
                    wrap.className = "ludo-tokens-wrap" + (list.length > 1 ? " multi" : "");
                    for (const item of list) {
                        const tok = document.createElement("div");
                        tok.className = `ludo-token tok-${item.pid.toLowerCase()}`
                            + (item.movable ? " movable" : "")
                            + (item.hopping ? " hopping" : "");
                        if (item.movable) {
                            tok.addEventListener("click", (e) => {
                                e.stopPropagation();
                                executeMoveAnimated(item.tokIdx);
                            });
                        }
                        wrap.appendChild(tok);
                    }
                    cell.appendChild(wrap);
                }
                boardEl.appendChild(cell);
            }
        }
    }

    openBtn.addEventListener("click", () => {
        const drawer = document.getElementById("menu-drawer");
        if (drawer) drawer.classList.add("hidden");
        modal.classList.remove("hidden");
        if (!Object.keys(state).length) initLudo();
        else renderLudo();
    });

    closeBtn.addEventListener("click", () => modal.classList.add("hidden"));
    modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.classList.add("hidden");
    });

    diceBtn.addEventListener("click", rollDice);
    if (diceScene) diceScene.addEventListener("click", rollDice);
    if (camBtn) {
        camBtn.addEventListener("click", () => {
            const is3d = boardEl.classList.toggle("is-3d");
            camBtn.textContent = is3d ? "3D Tilt" : "2D Top";
        });
    }
    newBtn.addEventListener("click", initLudo);
    modeSelect.addEventListener("change", initLudo);
})();


// ============================================================================
// 1. VOICE INPUT (ENGLISH / MALAYALAM) + VOICE READOUT (TTS)
// ============================================================================
(function () {
    const micBtn = document.getElementById("mic-btn");
    const langBtn = document.getElementById("voice-lang-btn");
    const ttsBtn = document.getElementById("tts-toggle-btn");
    const inputEl = document.getElementById("user-input");
    const formEl = document.getElementById("chat-form");
    const chatBox = document.getElementById("chat-box");

    let voiceLang = "en-IN";
    let ttsEnabled = false;

    if (langBtn && inputEl) {
        langBtn.addEventListener("click", () => {
            voiceLang = voiceLang === "en-IN" ? "ml-IN" : "en-IN";
            langBtn.textContent = voiceLang === "en-IN" ? "EN" : "ML";
            inputEl.placeholder = voiceLang === "en-IN"
                ? "Ask AURA in English, Malayalam or Manglish..."
                : "മലയാളത്തിൽ സംസാരിക്കൂ അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യൂ...";
        });
    }

    // Baymax-inspired calm, polite companion voice synthesizer
    let baymaxAudioCtx = null;

    function playBaymaxChime() {
        try {
            if (!baymaxAudioCtx) baymaxAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
            if (baymaxAudioCtx.state === "suspended") baymaxAudioCtx.resume();
            const now = baymaxAudioCtx.currentTime;
            // Gentle, warm Baymax-style soft harmonic chime
            [392.0, 493.88, 587.33].forEach((freq, idx) => {
                const osc = baymaxAudioCtx.createOscillator();
                const gain = baymaxAudioCtx.createGain();
                osc.type = "sine";
                osc.connect(gain);
                gain.connect(baymaxAudioCtx.destination);
                osc.frequency.setValueAtTime(freq, now + idx * 0.09);
                gain.gain.setValueAtTime(0.001, now + idx * 0.09);
                gain.gain.exponentialRampToValueAtTime(0.07, now + idx * 0.09 + 0.04);
                gain.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.09 + 0.28);
                osc.start(now + idx * 0.09);
                osc.stop(now + idx * 0.09 + 0.30);
            });
        } catch (_) {}
    }

    function pickBaymaxVoice(isMalayalam) {
        const voices = window.speechSynthesis.getVoices() || [];
        if (isMalayalam) {
            return voices.find(v => v.lang && v.lang.toLowerCase().includes("ml")) || null;
        }
        // Prefer calm, clear male/neutral voices closest to Baymax's soothing tone
        const preferredNames = [
            "Google UK English Male",
            "Microsoft Guy",
            "Microsoft Ryan",
            "Daniel",
            "Alex",
            "Fred",
            "Google US English"
        ];
        for (const name of preferredNames) {
            const match = voices.find(v => v.name && v.name.includes(name));
            if (match) return match;
        }
        return voices.find(v => v.lang && v.lang.toLowerCase().startsWith("en") && /male|uk|us/i.test(v.name))
            || voices.find(v => v.lang && v.lang.toLowerCase().startsWith("en"))
            || null;
    }

    function speakAsBaymax(rawText) {
        if (!("speechSynthesis" in window)) return;
        const clean = (rawText || "")
            .replace(/[*#•🔄🎓♟️🎲🎙️🔊🔇🏆⚠️💡]/g, " ")
            .replace(/KKMMPTC/g, "K K M M P T C")
            .replace(/IHRD/g, "I H R D")
            .replace(/SBTE/g, "S B T E")
            .replace(/AICTE/g, "A I C T E")
            .replace(/SGPA/g, "S G P A")
            .replace(/CGPA/g, "C G P A")
            .replace(/\s+/g, " ")
            .trim();
        if (!clean) return;

        window.speechSynthesis.cancel();
        const isMalayalam = /[\u0D00-\u0D7F]/.test(clean);
        const voice = pickBaymaxVoice(isMalayalam);

        // Split into calm, measured sentences so Baymax pauses naturally between thoughts
        const sentences = clean.slice(0, 520).match(/[^.!?]+[.!?]*/g) || [clean.slice(0, 520)];
        sentences.forEach((sentence, index) => {
            const part = sentence.trim();
            if (!part) return;
            const utter = new SpeechSynthesisUtterance(part);
            if (voice) utter.voice = voice;
            utter.lang = isMalayalam ? "ml-IN" : "en-US";
            // Baymax signature settings: slightly lower pitch, deliberate calm rate
            utter.pitch = isMalayalam ? 0.94 : 0.85;
            utter.rate = isMalayalam ? 0.92 : 0.86;
            utter.volume = 1.0;
            if (index === 0) playBaymaxChime();
            window.speechSynthesis.speak(utter);
        });
    }

    if ("speechSynthesis" in window) {
        window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
    }

    if (ttsBtn) {
        ttsBtn.addEventListener("click", () => {
            ttsEnabled = !ttsEnabled;
            ttsBtn.textContent = ttsEnabled ? "🔊 Baymax On" : "🔇 Voice Off";
            ttsBtn.classList.toggle("active", ttsEnabled);
            if (ttsEnabled) {
                speakAsBaymax("Hello. I am AURA, your personal K K M M P T C campus companion. How may I assist you today?");
            } else if ("speechSynthesis" in window) {
                window.speechSynthesis.cancel();
            }
        });
    }

    // Speak new bot responses aloud in Baymax's calm companion voice
    // Auto-activate Baymax Voice if user greets AURA with "hello" / "hi"
    if (formEl && inputEl) {
        formEl.addEventListener("submit", () => {
            const val = (inputEl.value || "").replace(/[^a-zA-Z\s]/g, "").trim().toLowerCase();
            if (["hi", "hello", "hey", "hello aura", "hi aura", "hey aura"].includes(val) && !ttsEnabled) {
                ttsEnabled = true;
                if (ttsBtn) {
                    ttsBtn.textContent = "🔊 Baymax On";
                    ttsBtn.classList.add("active");
                }
            }
        }, true);
    }

    if (chatBox && "speechSynthesis" in window) {
        const speakObserver = new MutationObserver((mutations) => {
            if (!ttsEnabled) return;
            for (const m of mutations) {
                m.addedNodes.forEach((node) => {
                    if (node.nodeType === 1 && node.classList && node.classList.contains("bot-message")) {
                        speakAsBaymax(node.innerText || "");
                    }
                });
            }
        });
        speakObserver.observe(chatBox, { childList: true });
    }

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (micBtn && SpeechRec && inputEl && formEl) {
        const recognition = new SpeechRec();
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        micBtn.addEventListener("click", () => {
            if (micBtn.classList.contains("listening")) {
                recognition.stop();
                return;
            }
            recognition.lang = voiceLang;
            micBtn.classList.add("listening");
            recognition.start();
        });

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            inputEl.value = transcript;
            micBtn.classList.remove("listening");
            formEl.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
        };

        recognition.onerror = () => micBtn.classList.remove("listening");
        recognition.onend = () => micBtn.classList.remove("listening");
    } else if (micBtn) {
        micBtn.title = "Voice input not supported in this browser";
        micBtn.style.opacity = "0.45";
    }
})();

// ============================================================================
// 2. SBTE KERALA POLYTECHNIC SGPA & CGPA CALCULATOR (S1-S6 SUBJECT PRESETS)
(function () {
    const openBtn = document.getElementById("open-gpa-btn");
    const closeBtn = document.getElementById("close-gpa-btn");
    const modal = document.getElementById("gpa-modal");
    const tabSgpaBtn = document.getElementById("tab-sgpa-btn");
    const tabCgpaBtn = document.getElementById("tab-cgpa-btn");
    const panelSgpa = document.getElementById("panel-sgpa");
    const panelCgpa = document.getElementById("panel-cgpa");

    const branchSel = document.getElementById("poly-branch");
    const semSel = document.getElementById("poly-sem");
    const loadBtn = document.getElementById("poly-load-btn");
    const rowsEl = document.getElementById("gpa-rows");
    const addRowBtn = document.getElementById("gpa-add-row");
    const pushCgpaBtn = document.getElementById("push-to-cgpa-btn");
    const resetBtn = document.getElementById("gpa-reset-btn");

    const sgpaCreditsEl = document.getElementById("sgpa-credits");
    const sgpaValEl = document.getElementById("sgpa-val");
    const sgpaPctEl = document.getElementById("sgpa-pct");

    const cgpaSemRowsEl = document.getElementById("cgpa-sem-rows");
    const cgpaTotalCredEl = document.getElementById("cgpa-total-cred");
    const cgpaValEl = document.getElementById("cgpa-val");
    const cgpaPctEl = document.getElementById("cgpa-pct");

    if (!openBtn || !modal || !rowsEl) return;

    const GRADES = [
        { label: "S (10)", gp: 10 },
        { label: "A+ (9)", gp: 9 },
        { label: "A (8.5)", gp: 8.5 },
        { label: "B+ (8)", gp: 8 },
        { label: "B (7.5)", gp: 7.5 },
        { label: "C+ (7)", gp: 7 },
        { label: "C (6.5)", gp: 6.5 },
        { label: "D (6)", gp: 6 },
        { label: "P (5.5)", gp: 5.5 },
        { label: "F (0)", gp: 0 }
    ];

    // SBTE Kerala Rev '21 Common S1 & S2 + Branch-Specific S3-S6 Subject & Credit Presets
    const COMMON_S1 = [
        ["Communication Skills in English", 3],
        ["Mathematics I", 4],
        ["Applied Physics I", 3],
        ["Applied Chemistry", 3],
        ["Engineering Graphics", 1.5],
        ["Applied Physics Lab", 1],
        ["Applied Chemistry Lab", 1],
        ["Introduction to IT Systems Lab", 2],
        ["Engineering Workshop Practice", 1.5],
        ["Sports and Yoga", 1]
    ];

    const COMMON_S2 = [
        ["Mathematics II", 4],
        ["Applied Physics II", 3],
        ["Environmental Science", 3],
        ["Fundamentals of Electrical & Electronics", 3],
        ["Problem Solving & Programming (C)", 3],
        ["Communication Skills Lab", 1.5],
        ["Applied Physics II Lab", 1],
        ["FEEE Lab", 1.5],
        ["Programming in C Lab", 1.5]
    ];

    const BRANCH_SUBJECTS = {
        CT: {
            3: [
                ["Computer Organisation", 4],
                ["Programming in C", 3],
                ["Database Management Systems", 3],
                ["Digital Computer Fundamentals", 3],
                ["Programming in C Lab", 1.5],
                ["Database Management System Lab", 1.5],
                ["Digital Computer Fundamentals Lab", 1.5],
                ["Web Technology Lab", 2.5]
            ],
            4: [
                ["Object Oriented Programming (Java)", 4],
                ["Data Structures", 4],
                ["Operating Systems", 3],
                ["Computer Networks", 3],
                ["OOP Lab", 1.5],
                ["Data Structures Lab", 1.5],
                ["System Administration Lab", 1.5],
                ["Minor Project", 2]
            ],
            5: [
                ["Project Management & Software Engg", 3],
                ["Embedded Systems & IoT", 4],
                ["Program Elective I", 3],
                ["Open Elective", 3],
                ["Embedded Systems & IoT Lab", 1.5],
                ["Elective Lab", 1.5],
                ["Seminar", 1],
                ["Major Project (Phase I)", 2]
            ],
            6: [
                ["Entrepreneurship & Startup", 3],
                ["Program Elective II", 3],
                ["Program Elective III", 3],
                ["Indian Constitution", 2],
                ["Full Stack / Cloud Lab", 2],
                ["Major Project (Phase II)", 5]
            ]
        },
        EL: {
            3: [
                ["Electronic Circuits", 4],
                ["Digital Electronics", 4],
                ["Electronic Measurements & Instrumentation", 3],
                ["Network Analysis", 3],
                ["Electronic Circuits Lab", 1.5],
                ["Digital Electronics Lab", 1.5],
                ["PCB & Workshop Lab", 2]
            ],
            4: [
                ["Microcontrollers & Applications", 4],
                ["Linear Integrated Circuits", 4],
                ["Communication Engineering", 3],
                ["Industrial Electronics & PLC", 3],
                ["Microcontroller Lab", 1.5],
                ["LIC Lab", 1.5],
                ["Minor Project", 2]
            ],
            5: [
                ["Embedded Systems", 4],
                ["Optical & Microwave Communication", 3],
                ["Program Elective I", 3],
                ["Open Elective", 3],
                ["Embedded Lab", 1.5],
                ["Communication Lab", 1.5],
                ["Major Project (Phase I)", 2]
            ],
            6: [
                ["Entrepreneurship & Startup", 3],
                ["Program Elective II", 3],
                ["Program Elective III", 3],
                ["Indian Constitution", 2],
                ["VLSI / IoT Lab", 2],
                ["Major Project (Phase II)", 5]
            ]
        },
        EEE: {
            3: [
                ["DC Machines & Transformers", 4],
                ["Electric Circuits & Networks", 4],
                ["Electrical Measurements", 3],
                ["Analog & Digital Electronics", 3],
                ["DC Machines Lab", 1.5],
                ["Electrical Workshop & Wiring", 2],
                ["Electronics Lab", 1.5]
            ],
            4: [
                ["Induction & Synchronous Machines", 4],
                ["Power Electronics", 4],
                ["Transmission & Distribution", 3],
                ["Electrical Estimation & Costing", 3],
                ["AC Machines Lab", 1.5],
                ["Power Electronics Lab", 1.5],
                ["Minor Project", 2]
            ],
            5: [
                ["Switchgear & Protection", 4],
                ["Renewable Energy & Solar PV", 3],
                ["Program Elective I", 3],
                ["Open Elective", 3],
                ["Solar & Drives Lab", 1.5],
                ["CAD & Simulation Lab", 1.5],
                ["Major Project (Phase I)", 2]
            ],
            6: [
                ["Entrepreneurship & Startup", 3],
                ["Program Elective II", 3],
                ["Program Elective III", 3],
                ["Indian Constitution", 2],
                ["Industrial Automation Lab", 2],
                ["Major Project (Phase II)", 5]
            ]
        },
        BM: {
            3: [
                ["Human Anatomy & Physiology", 4],
                ["Biomedical Sensors & Transducers", 4],
                ["Analog & Digital Circuits", 3],
                ["Medical Instrumentation I", 3],
                ["Biomedical Instrumentation Lab", 1.5],
                ["Circuits Lab", 1.5],
                ["Clinical Calibration Lab", 2]
            ],
            4: [
                ["Medical Instrumentation II", 4],
                ["Microcontrollers in Medicine", 4],
                ["Medical Imaging Systems", 3],
                ["Hospital Safety & Management", 3],
                ["Medical Signal Processing Lab", 1.5],
                ["Microcontroller Lab", 1.5],
                ["Minor Project", 2]
            ],
            5: [
                ["Therapeutic & ICU Equipment", 4],
                ["Biomaterials & Biomechanics", 3],
                ["Program Elective I", 3],
                ["Open Elective", 3],
                ["Diagnostic Equipment Lab", 1.5],
                ["Hospital Internship / Lab", 1.5],
                ["Major Project (Phase I)", 2]
            ],
            6: [
                ["Entrepreneurship & Startup", 3],
                ["Program Elective II", 3],
                ["Program Elective III", 3],
                ["Indian Constitution", 2],
                ["Biomedical Servicing Lab", 2],
                ["Major Project (Phase II)", 5]
            ]
        },
        RPA: {
            3: [
                ["Industrial Robotics Fundamentals", 4],
                ["Sensors, Actuators & Pneumatics", 4],
                ["Digital Electronics & PLC", 3],
                ["Python for Automation", 3],
                ["Industrial Robotics Lab", 1.5],
                ["Sensor & Pneumatics Lab", 1.5],
                ["Python Automation Lab", 2]
            ],
            4: [
                ["PLC & SCADA Systems", 4],
                ["Robotic Process Automation (UiPath)", 4],
                ["Mechatronics & Drives", 3],
                ["Machine Vision Basics", 3],
                ["PLC & SCADA Lab", 1.5],
                ["UiPath RPA Lab", 1.5],
                ["Minor Project", 2]
            ],
            5: [
                ["Industrial IoT & Smart Factory", 4],
                ["Robot Kinematics & Control", 3],
                ["Program Elective I", 3],
                ["Open Elective", 3],
                ["Robotics Simulation Lab", 1.5],
                ["RPA Workflow Lab", 1.5],
                ["Major Project (Phase I)", 2]
            ],
            6: [
                ["Entrepreneurship & Startup", 3],
                ["Program Elective II", 3],
                ["Program Elective III", 3],
                ["Indian Constitution", 2],
                ["Smart Automation Lab", 2],
                ["Major Project (Phase II)", 5]
            ]
        }
    };

    const DEFAULT_SEM_CREDITS = { 1: 21, 2: 21.5, 3: 20, 4: 20.5, 5: 19, 6: 18 };

    function switchTab(tab) {
        const isSgpa = tab === "sgpa";
        panelSgpa.classList.toggle("hidden", !isSgpa);
        panelCgpa.classList.toggle("hidden", isSgpa);
        tabSgpaBtn.style.borderColor = isSgpa ? "#38bdf8" : "rgba(255,255,255,0.16)";
        tabSgpaBtn.style.background = isSgpa ? "rgba(56,189,248,0.22)" : "rgba(30,41,59,0.65)";
        tabCgpaBtn.style.borderColor = !isSgpa ? "#4ade80" : "rgba(255,255,255,0.16)";
        tabCgpaBtn.style.background = !isSgpa ? "rgba(34,197,94,0.22)" : "rgba(30,41,59,0.65)";
    }

    function recalcSGPA() {
        let totalCredits = 0;
        let totalPoints = 0;
        rowsEl.querySelectorAll(".gpa-row").forEach((row) => {
            const cred = parseFloat(row.querySelector(".gpa-cred").value) || 0;
            const gp = parseFloat(row.querySelector(".gpa-grade").value) || 0;
            if (cred > 0) {
                totalCredits += cred;
                totalPoints += cred * gp;
            }
        });

        const sgpa = totalCredits > 0 ? totalPoints / totalCredits : 0;
        const pct = sgpa > 0 ? Math.max(0, (sgpa - 0.5) * 10) : 0;
        sgpaCreditsEl.textContent = totalCredits % 1 === 0 ? totalCredits : totalCredits.toFixed(1);
        sgpaValEl.textContent = sgpa.toFixed(2);
        sgpaPctEl.textContent = pct.toFixed(1) + "%";
        return { sgpa, totalCredits };
    }

    function addSubjectRow(name = "", cred = 3, defaultGp = 9) {
        const idx = rowsEl.children.length + 1;
        const row = document.createElement("div");
        row.className = "gpa-row";
        row.style.cssText = "display:flex;gap:6px;align-items:center;";
        const opts = GRADES.map(g => `<option value="${g.gp}" ${g.gp === defaultGp ? "selected" : ""}>${g.label}</option>`).join("");
        row.innerHTML = `
            <input type="text" value="${name || "Subject " + idx}" placeholder="Subject Name" style="flex:2;min-width:0;background:#1e293b;border:1px solid rgba(255,255,255,0.16);color:#f8fafc;border-radius:8px;padding:6px 8px;font-size:12px;">
            <input class="gpa-cred" type="number" min="0.5" max="10" step="0.5" value="${cred}" title="Credits" style="width:54px;background:#1e293b;border:1px solid rgba(255,255,255,0.16);color:#f8fafc;border-radius:8px;padding:6px 6px;font-size:12px;text-align:center;">
            <select class="gpa-grade" style="width:86px;background:#1e293b;border:1px solid rgba(255,255,255,0.16);color:#38bdf8;border-radius:8px;padding:6px 6px;font-size:12px;font-weight:600;">${opts}</select>
            <button type="button" class="gpa-del" title="Remove" style="background:rgba(239,68,68,0.16);border:1px solid rgba(239,68,68,0.35);color:#fca5a5;border-radius:8px;padding:5px 8px;font-size:12px;cursor:pointer;">✕</button>
        `;
        row.querySelector(".gpa-cred").addEventListener("input", recalcSGPA);
        row.querySelector(".gpa-grade").addEventListener("change", recalcSGPA);
        row.querySelector(".gpa-del").addEventListener("click", () => {
            row.remove();
            recalcSGPA();
        });
        rowsEl.appendChild(row);
        recalcSGPA();
    }

    function loadSemesterPreset() {
        const br = branchSel.value;
        const sem = parseInt(semSel.value, 10);
        let list = [];
        if (sem === 1) list = COMMON_S1;
        else if (sem === 2) list = COMMON_S2;
        else list = (BRANCH_SUBJECTS[br] && BRANCH_SUBJECTS[br][sem]) || COMMON_S1;

        rowsEl.innerHTML = "";
        list.forEach(([subj, cred]) => addSubjectRow(subj, cred, 9));
    }

    function buildCgpaRows() {
        if (!cgpaSemRowsEl || cgpaSemRowsEl.children.length) return;
        for (let s = 1; s <= 6; s++) {
            const row = document.createElement("div");
            row.className = "cgpa-sem-row";
            row.style.cssText = "display:grid;grid-template-columns:95px 1fr 1fr;gap:8px;align-items:center;";
            row.innerHTML = `
                <span style="font-size:12px;font-weight:700;color:#cbd5e1;">Semester ${s}</span>
                <input class="sem-sgpa-in" data-sem="${s}" type="number" step="0.01" min="0" max="10" placeholder="SGPA (e.g. 8.77)" style="background:#1e293b;border:1px solid rgba(255,255,255,0.16);color:#38bdf8;border-radius:8px;padding:6px 8px;font-size:12px;font-weight:600;">
                <input class="sem-cred-in" data-sem="${s}" type="number" step="0.5" min="1" max="35" value="${DEFAULT_SEM_CREDITS[s]}" placeholder="Credits" style="background:#1e293b;border:1px solid rgba(255,255,255,0.16);color:#f8fafc;border-radius:8px;padding:6px 8px;font-size:12px;">
            `;
            row.querySelector(".sem-sgpa-in").addEventListener("input", recalcCGPA);
            row.querySelector(".sem-cred-in").addEventListener("input", recalcCGPA);
            cgpaSemRowsEl.appendChild(row);
        }
    }

    function recalcCGPA() {
        let sumCred = 0;
        let sumWeighted = 0;
        cgpaSemRowsEl.querySelectorAll(".cgpa-sem-row").forEach((row) => {
            const sgpa = parseFloat(row.querySelector(".sem-sgpa-in").value);
            const cred = parseFloat(row.querySelector(".sem-cred-in").value);
            if (!isNaN(sgpa) && sgpa > 0 && !isNaN(cred) && cred > 0) {
                sumCred += cred;
                sumWeighted += sgpa * cred;
            }
        });
        const cgpa = sumCred > 0 ? sumWeighted / sumCred : 0;
        const pct = cgpa > 0 ? Math.max(0, (cgpa - 0.5) * 10) : 0;
        cgpaTotalCredEl.textContent = sumCred % 1 === 0 ? sumCred : sumCred.toFixed(1);
        cgpaValEl.textContent = cgpa.toFixed(2);
        cgpaPctEl.textContent = pct.toFixed(1) + "%";
    }

    openBtn.addEventListener("click", () => {
        const drawer = document.getElementById("menu-drawer");
        if (drawer) drawer.classList.add("hidden");
        modal.classList.remove("hidden");
        buildCgpaRows();
        if (!rowsEl.children.length) loadSemesterPreset();
    });

    closeBtn.addEventListener("click", () => modal.classList.add("hidden"));
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.classList.add("hidden"); });

    tabSgpaBtn.addEventListener("click", () => switchTab("sgpa"));
    tabCgpaBtn.addEventListener("click", () => switchTab("cgpa"));

    loadBtn.addEventListener("click", loadSemesterPreset);
    semSel.addEventListener("change", loadSemesterPreset);
    branchSel.addEventListener("change", loadSemesterPreset);

    addRowBtn.addEventListener("click", () => addSubjectRow("", 3, 9));
    resetBtn.addEventListener("click", () => {
        rowsEl.innerHTML = "";
        addSubjectRow("Subject 1", 4, 9);
    });

    pushCgpaBtn.addEventListener("click", () => {
        buildCgpaRows();
        const { sgpa, totalCredits } = recalcSGPA();
        const sem = semSel.value;
        const sgpaInput = cgpaSemRowsEl.querySelector(`.sem-sgpa-in[data-sem="${sem}"]`);
        const credInput = cgpaSemRowsEl.querySelector(`.sem-cred-in[data-sem="${sem}"]`);
        if (sgpaInput && totalCredits > 0) {
            sgpaInput.value = sgpa.toFixed(2);
            if (credInput) credInput.value = totalCredits;
            recalcCGPA();
            switchTab("cgpa");
        }
    });
})();

// 3. LIVE WEBSITE SYNC BUTTON (kkmmptc.com)
// ============================================================================
(function () {
    const syncBtn = document.getElementById("sync-site-btn");
    const chatBox = document.getElementById("chat-box");
    if (!syncBtn || !chatBox) return;

    syncBtn.addEventListener("click", async () => {
        const drawer = document.getElementById("menu-drawer");
        if (drawer) drawer.classList.add("hidden");

        const origText = syncBtn.textContent;
        syncBtn.textContent = "⏳ Syncing...";
        syncBtn.disabled = true;

        try {
            const res = await fetch("/sync", { method: "POST" });
            const data = await res.json();
            const msg = document.createElement("div");
            msg.className = "message bot-message";
            msg.innerHTML = `<div class="bubble"><strong>🔄 Website Sync Status</strong><br>${data.message}<br><br>${data.notices.replace(/\n/g, "<br>")}</div>`;
            chatBox.appendChild(msg);
            chatBox.scrollTop = chatBox.scrollHeight;
        } catch (err) {
            const msg = document.createElement("div");
            msg.className = "message bot-message";
            msg.innerHTML = `<div class="bubble">⚠️ Could not reach kkmmptc.com right now — using cached 2026 campus data.</div>`;
            chatBox.appendChild(msg);
        } finally {
            syncBtn.textContent = origText;
            syncBtn.disabled = false;
        }
    });
})();


// ============================================================================
// 4. AURA ARENA: POLY KOMBAT (CAPCOM CPS-3 JOJO-STYLE STAND FIGHTER)
// ============================================================================
(function () {
    const openBtn = document.getElementById("open-kombat-btn");
    const closeBtn = document.getElementById("close-kombat-btn");
    const modal = document.getElementById("kombat-modal");
    const selectScreen = document.getElementById("kombat-select-screen");
    const arenaScreen = document.getElementById("kombat-arena-screen");
    const rosterGrid = document.getElementById("kombat-roster-grid");
    const prevName = document.getElementById("kombat-prev-name");
    const prevStand = document.getElementById("kombat-prev-stand");
    const prevDesc = document.getElementById("kombat-prev-desc");
    const cpuSelect = document.getElementById("kombat-cpu-select");
    const startBtn = document.getElementById("kombat-start-btn");
    const backBtn = document.getElementById("kombat-back-btn");
    const canvas = document.getElementById("kombat-canvas");
    if (!openBtn || !modal || !canvas) return;
    const ctx = canvas.getContext("2d");

    // Preload Extracted CPS-3 Sprite Sheets (Portraits & Hit Sparks)
    const KK_SPRITES = {};
    ["kao_00", "kao_01", "kao_02", "kao_03", "kao_0a", "kao_10", "hitmark_0", "cyui"].forEach((key) => {
        const im = new Image();
        im.src = `/static/kk_assets/${key}.png`;
        im.onload = () => { KK_SPRITES[key] = im; };
    });
    const FIGHTER_KAO_MAP = {
        CYBER: "kao_00",
        VOLT: "kao_0a",
        ROBO: "kao_03",
        WAVE: "kao_01",
        BIO: "kao_02",
        AURA: "kao_10"
    };

    const FIGHTERS = {
        CYBER: {
            id: "CYBER", name: "CYBER-BYTE", dept: "CT", stand: "BINARY STAR",
            desc: "Balanced rushdown & rapid-fire logic barrages.",
            userColor: "#0ea5e9", coatColor: "#0f172a", standColor: "#38bdf8", projColor: "#7dd3fc",
            speed: 4.3, power: 1.0, cry: "OVERCLOCK ORA-ORA-ORA!"
        },
        VOLT: {
            id: "VOLT", name: "VOLT-SPARK", dept: "EEE", stand: "TESLA COIL",
            desc: "High-voltage heavy striker with wide thunder hitboxes.",
            userColor: "#f59e0b", coatColor: "#1e293b", standColor: "#fde047", projColor: "#fef08a",
            speed: 3.8, power: 1.18, cry: "MEGAWATT MUDA-MUDA-MUDA!"
        },
        ROBO: {
            id: "ROBO", name: "ROBO-MECH", dept: "RPA", stand: "SERVO TITAN",
            desc: "Armored automaton brawler with long pneumatic reach.",
            userColor: "#94a3b8", coatColor: "#334155", standColor: "#60a5fa", projColor: "#93c5fd",
            speed: 3.5, power: 1.22, cry: "SERVO CRUSHER BARRAGE!"
        },
        WAVE: {
            id: "WAVE", name: "WAVE-FREQ", dept: "EL", stand: "OSCILLOSCOPE",
            desc: "Fast frequency zoner with piercing sine-wave beams.",
            userColor: "#10b981", coatColor: "#064e3b", standColor: "#34d399", projColor: "#6ee7b7",
            speed: 4.6, power: 0.96, cry: "RESONANCE SINE-BARRAGE!"
        },
        BIO: {
            id: "BIO", name: "BIO-PULSE", dept: "BM", stand: "DEFIBRILLATOR",
            desc: "Tactical counter-fighter; Stand hits restore slight HP.",
            userColor: "#ef4444", coatColor: "#f8fafc", standColor: "#fb7185", projColor: "#fda4af",
            speed: 4.1, power: 1.05, healOnStand: true, cry: "360-JOULE SHOCK RUSH!"
        },
        AURA: {
            id: "AURA", name: "AURA CORE", dept: "BOSS", stand: "TRI-REACTOR OVERLORD",
            desc: "Autonomous AI Boss with triangular arc-reactor plasma.",
            userColor: "#38bdf8", coatColor: "#e2e8f0", standColor: "#818cf8", projColor: "#c7d2fe",
            speed: 4.5, power: 1.2, cry: "SINGULARITY JUDGMENT!"
        }
    };

    let selectedId = "CYBER";
    let rafId = null;
    let game = null;
    const keys = {};

    function renderRoster() {
        rosterGrid.innerHTML = "";
        Object.values(FIGHTERS).forEach((f) => {
            const card = document.createElement("button");
            card.type = "button";
            const active = f.id === selectedId;
            card.style.cssText = `background:${active ? "linear-gradient(135deg,rgba(245,158,11,0.28),rgba(56,189,248,0.25))" : "rgba(30,41,59,0.75)"};border:2px solid ${active ? "#fbbf24" : "rgba(255,255,255,0.14)"};border-radius:10px;padding:8px;text-align:left;cursor:pointer;color:#f8fafc;`;
            card.innerHTML = `
                <div style="display:flex;align-items:center;gap:6px;">
                    <span style="width:12px;height:12px;border-radius:3px;background:${f.standColor};box-shadow:0 0 8px ${f.standColor};display:inline-block;"></span>
                    <strong style="font-size:12px;color:${active ? "#fde68a" : "#f8fafc"};">${f.name}</strong>
                </div>
                <div style="font-size:10px;color:#38bdf8;font-weight:700;margin-top:2px;">[${f.dept}] ${f.stand}</div>
            `;
            card.addEventListener("click", () => {
                selectedId = f.id;
                prevName.textContent = `${f.name} (${f.dept})`;
                prevStand.textContent = `STAND: ${f.stand}`;
                prevDesc.textContent = f.desc;
                renderRoster();
            });
            rosterGrid.appendChild(card);
        });
    }

    function createPlayer(fighter, x, facing) {
        return {
            f: fighter, x, y: 265, vx: 0, vy: 0, facing,
            standX: x - facing * 30, standY: 248,
            hp: 100, maxHp: 100,
            standGauge: 100, standOn: true,
            superMeter: 50,
            state: "idle", stateTimer: 0,
            dashTimer: 0, lastTapDir: 0, lastTapTime: 0,
            crouching: false, grounded: true,
            attackBox: null, hitApplied: false,
            combo: 0, flash: 0,
            afterimages: []
        };
    }

    function startMatch() {
        const p1F = FIGHTERS[selectedId] || FIGHTERS.CYBER;
        const p2F = FIGHTERS[cpuSelect.value] || FIGHTERS.AURA;
        game = {
            p1: createPlayer(p1F, 150, 1),
            p2: createPlayer(p2F, 530, -1),
            projectiles: [],
            particles: [],
            cutin: null,
            hitStop: 0,
            shake: 0,
            camX: 0,
            timer: 99,
            tick: 0,
            over: false,
            winnerText: ""
        };
        selectScreen.classList.add("hidden");
        arenaScreen.classList.remove("hidden");
        if (rafId) cancelAnimationFrame(rafId);
        loop();
    }

    function spawnMenacing(x, y, color) {
        game.particles.push({
            x: x + (Math.random() - 0.5) * 38,
            y: y - 20 - Math.random() * 40,
            vx: (Math.random() - 0.5) * 0.6,
            vy: -1.1 - Math.random() * 0.7,
            life: 36,
            text: "ゴ",
            color: color || "#c084fc"
        });
    }

    function spawnDust(x, y, dir, count = 5) {
        for (let i = 0; i < count; i++) {
            game.particles.push({
                x: x + (Math.random() - 0.5) * 14,
                y: y - Math.random() * 8,
                vx: -dir * (1.5 + Math.random() * 3.2),
                vy: -0.4 - Math.random() * 1.4,
                life: 16 + Math.random() * 8,
                size: 5 + Math.random() * 4,
                color: "rgba(254, 240, 138, 0.7)"
            });
        }
    }

    function triggerDash(p, dir) {
        if (!game || game.over || p.dashTimer > 0 || p.state === "hurt") return;
        const dashDir = dir || p.facing;
        p.dashTimer = 12;
        p.vx = dashDir * (p.f.speed * 2.55);
        if (p.grounded) p.vy = -2.2; // Snappy hop-dash momentum
        spawnDust(p.x, 266, dashDir, 6);
    }

    function triggerMove(p, move) {
        if (!game || game.over || p.state === "hurt") return;
        if (move === "dash") {
            triggerDash(p, p.facing);
            return;
        }
        if (move === "stand") {
            if (p.standGauge > 15) {
                p.standOn = !p.standOn;
                spawnMenacing(p.x, p.y - 30, p.f.standColor);
                spawnDust(p.x, 266, p.facing, 4);
            }
            return;
        }
        if (p.state !== "idle" && p.state !== "walk") return;

        // Cancel dash directly into a momentum-boosted attack!
        const dashBoost = p.dashTimer > 0 ? 1.45 : 1.0;
        p.dashTimer = 0;

        if (move === "light") {
            p.state = "light";
            p.stateTimer = 13;
            p.hitApplied = false;
            p.vx += p.facing * 3.4 * dashBoost; // Forward step-in lunge
            const reach = p.standOn ? 84 : 52;
            p.attackBox = { w: reach, h: 38, dmg: (p.standOn ? 8 : 5) * p.f.power, stun: 11, standHit: p.standOn, launch: -2.2 };
        } else if (move === "heavy") {
            p.state = "heavy";
            p.stateTimer = 23;
            p.hitApplied = false;
            p.vx += p.facing * 5.8 * dashBoost; // Heavy lunging momentum
            const reach = p.standOn ? 112 : 66;
            p.attackBox = { w: reach, h: 50, dmg: (p.standOn ? 14 : 9) * p.f.power, stun: 20, standHit: p.standOn, launch: -6.4 };
            spawnDust(p.x, 266, p.facing, 5);
            if (p.standOn) spawnMenacing(p.x + p.facing * 45, p.y - 35, p.f.standColor);
        } else if (move === "special") {
            p.state = "special";
            p.stateTimer = 20;
            p.vx -= p.facing * 2.4; // Recoil kickback
            p.superMeter = Math.min(100, p.superMeter + 12);
            game.projectiles.push({
                owner: p,
                x: p.x + p.facing * 44,
                y: p.y - 38,
                vx: p.facing * 8.6,
                r: p.standOn ? 15 : 11,
                dmg: (p.standOn ? 11 : 8) * p.f.power,
                color: p.f.projColor
            });
        } else if (move === "super") {
            if (p.superMeter < 100) return;
            p.superMeter = 0;
            p.standOn = true;
            p.standGauge = 100;
            p.state = "super";
            p.stateTimer = 36;
            p.hitApplied = false;
            p.vx = p.facing * 11.5; // High-speed Stand rush dash
            p.attackBox = { w: 145, h: 66, dmg: 26 * p.f.power, stun: 30, standHit: true, isSuper: true, launch: -8.5 };
            game.cutin = { name: p.f.name, cry: p.f.cry, color: p.f.standColor, timer: 34 };
            game.hitStop = 9;
            spawnDust(p.x, 266, p.facing, 10);
            for (let i = 0; i < 6; i++) spawnMenacing(p.x, p.y - 20, p.f.standColor);
        }
    }

    function applyHit(attacker, defender, dmg, stun, standHit, isSuper, launchVy = -3.0) {
        const guarding = defender.crouching || (defender === game.p1 && ((defender.facing === 1 && keys["KeyA"]) || (defender.facing === -1 && keys["KeyD"])));
        const finalDmg = guarding ? Math.max(1, Math.round(dmg * 0.25)) : Math.round(dmg);
        defender.hp = Math.max(0, defender.hp - finalDmg);
        defender.flash = 8;
        defender.vx = attacker.facing * (isSuper ? 11.5 : (guarding ? 3.5 : 6.2));

        if (!guarding) {
            defender.state = "hurt";
            defender.stateTimer = stun;
            defender.vy = launchVy;
            defender.grounded = false;
            attacker.combo += 1;
            if (defender.standOn) {
                defender.standGauge = Math.max(0, defender.standGauge - finalDmg * 1.4);
                if (defender.standGauge === 0) {
                    defender.standOn = false;
                    defender.stateTimer = 34;
                }
            }
            if (standHit && attacker.f.healOnStand) {
                attacker.hp = Math.min(attacker.maxHp, attacker.hp + 3);
            }
        }
        attacker.superMeter = Math.min(100, attacker.superMeter + (guarding ? 6 : 16));
        defender.superMeter = Math.min(100, defender.superMeter + 8);
        game.hitStop = isSuper ? 9 : 4;
        game.shake = isSuper ? 12 : 5;

        for (let i = 0; i < (isSuper ? 16 : 8); i++) {
            game.particles.push({
                x: defender.x,
                y: defender.y - 36,
                vx: (Math.random() - 0.5) * 11,
                vy: (Math.random() - 0.5) * 10 - 1.5,
                life: 20,
                size: isSuper ? 7 : 5,
                color: guarding ? "#38bdf8" : "#facc15"
            });
        }
    }

    function updatePlayer(p, opp, isHuman) {
        p.facing = opp.x >= p.x ? 1 : -1;
        if (p.flash > 0) p.flash--;

        // Record kinetic motion afterimages during dashes, jumps, or Supers
        if (p.dashTimer > 0 || p.state === "super" || Math.abs(p.vx) > 5.5) {
            if (game.tick % 2 === 0) {
                p.afterimages.push({ x: p.x, y: p.y, facing: p.facing, alpha: 0.48 });
            }
        }
        p.afterimages.forEach((a) => { a.alpha -= 0.08; });
        p.afterimages = p.afterimages.filter((a) => a.alpha > 0);

        // Stand gauge drain / recharge
        if (p.standOn) {
            p.standGauge = Math.max(0, p.standGauge - 0.04);
            if (p.standGauge === 0) p.standOn = false;
        } else {
            p.standGauge = Math.min(100, p.standGauge + 0.18);
        }

        if (p.dashTimer > 0) {
            p.dashTimer--;
            p.vx *= 0.92;
        }

        if (p.stateTimer > 0) {
            p.stateTimer--;
            if (p.attackBox && !p.hitApplied && p.stateTimer <= 13) {
                const dist = Math.abs(opp.x - p.x);
                if (dist <= p.attackBox.w + 26 && Math.abs(opp.y - p.y) < 60) {
                    p.hitApplied = true;
                    applyHit(p, opp, p.attackBox.dmg, p.attackBox.stun, p.attackBox.standHit, p.attackBox.isSuper, p.attackBox.launch);
                }
            }
            if (p.stateTimer === 0) {
                p.state = "idle";
                p.attackBox = null;
                opp.combo = 0;
            }
        }

        if (isHuman && (p.state === "idle" || p.state === "walk")) {
            p.crouching = !!(keys["KeyS"] || keys["ArrowDown"]) && p.grounded;
            let moveDir = 0;
            if (keys["KeyA"] || keys["ArrowLeft"]) moveDir -= 1;
            if (keys["KeyD"] || keys["ArrowRight"]) moveDir += 1;

            if (p.dashTimer === 0) {
                if (!p.crouching && moveDir !== 0) {
                    // Smooth acceleration with inertia
                    p.vx += (moveDir * p.f.speed - p.vx) * 0.35;
                    p.state = "walk";
                } else {
                    p.vx *= 0.72;
                    if (p.state === "walk" && Math.abs(p.vx) < 0.4) p.state = "idle";
                }
            }

            if ((keys["KeyW"] || keys["ArrowUp"]) && p.grounded) {
                p.vy = -12.4;
                p.vx += moveDir * 2.2; // Momentum jump arc
                p.grounded = false;
                spawnDust(p.x, 266, moveDir || p.facing, 5);
            }
        } else if (!isHuman && (p.state === "idle" || p.state === "walk")) {
            const dist = Math.abs(opp.x - p.x);
            p.crouching = false;
            if (p.superMeter >= 100 && dist < 170 && Math.random() < 0.09) {
                triggerMove(p, "super");
            } else if (!p.standOn && p.standGauge > 60 && Math.random() < 0.03) {
                triggerMove(p, "stand");
            } else if (dist > 220 && Math.random() < 0.04) {
                triggerDash(p, p.facing);
            } else if (dist > 175) {
                p.vx += (p.facing * (p.f.speed * 0.9) - p.vx) * 0.25;
                if (Math.random() < 0.03) triggerMove(p, "special");
            } else if (dist > 85) {
                p.vx += (p.facing * (p.f.speed * 0.72) - p.vx) * 0.25;
                if (Math.random() < 0.045) triggerMove(p, "heavy");
            } else {
                p.vx *= 0.65;
                const r = Math.random();
                if (r < 0.05) triggerMove(p, "light");
                else if (r < 0.08) triggerMove(p, "heavy");
                else if (r < 0.105) triggerDash(p, -p.facing); // AI Backdash!
            }
        } else {
            p.vx *= 0.86;
        }

        // Apply horizontal velocity + arena wall bounce if knocked back hard
        p.x += p.vx;
        if (p.x < 46) {
            p.x = 46;
            if (p.state === "hurt") p.vx = Math.abs(p.vx) * 0.5;
        } else if (p.x > canvas.width - 46) {
            p.x = canvas.width - 46;
            if (p.state === "hurt") p.vx = -Math.abs(p.vx) * 0.5;
        }

        // Gravity & Landing Impact Dust
        if (!p.grounded) {
            p.y += p.vy;
            p.vy += 0.64;
            if (p.y >= 265) {
                p.y = 265;
                if (p.vy > 4) spawnDust(p.x, 266, 0, 4);
                p.vy = 0;
                p.grounded = true;
            }
        }

        // Spring-physics tracking for the Stand so it trails behind movement and snaps forward on attack
        const attacking = (p.state === "light" || p.state === "heavy" || p.state === "super");
        const targetStandX = p.x + (attacking ? p.facing * 56 : -p.facing * 32);
        const targetStandY = p.y - 16 + Math.round(Math.cos(game.tick * 0.16)) * 3;
        p.standX += (targetStandX - p.standX) * (attacking ? 0.42 : 0.22);
        p.standY += (targetStandY - p.standY) * 0.28;
    }

    // ========================================================================
    // AUTHENTIC CAPCOM CPS-3 ARCADE RENDERER (GOLDEN WINGED HUD + INKED SPRITES)
    // ========================================================================

    const PORTRAIT_MATRIX = [
        "..OOOOOOOOOO..",
        ".OHHHHHHHHHHO.",
        "OHHHHHHHHHHHHO",
        "OHHSSSSSSSSSHO",
        "OHSVVVVVVVVVSO",
        "OHSVVVVVVVVVSO",
        "OHSDSSSSSSDSHO",
        ".OSSSSSSSSSSO.",
        ".OSSDSSSSSSOO.",
        "..OSSSSSSSO...",
        "..OOSSSSSOO...",
        ".OCCOOOOOCCO..",
        "OCCCCCOCCCCCO.",
        "OCCCCCCCCCCCO."
    ];

    const CPS3_FIGHTER_IDLE = [
        ".......OOOOOOOO.........",
        "......OHHHHHHHHO........",
        ".....OHHHHHHHHHHO.......",
        ".....OHSSSSSSSSHO.......",
        ".....OHSVVVVVVVSO.......",
        ".....OHSDSSSSSSHO.......",
        "......OSSSSSSSO.........",
        ".......OOOOOOO..........",
        ".....OOCCCCCCCOO........",
        "....OCLCCCCCCCLCO.......",
        "...OOCLCTTTTTCLCOO......",
        "..OOC.CCTTTTTCC.COO.....",
        "..OSC.CCTTTTTCC.CSO.....",
        "..OFF.CCTTTTTCC.FFO.....",
        "...OO.CCTTTTTCC.OO......",
        "......CCTTTTTCC.........",
        "......OOTTTTTTO.........",
        "......OPPPPPPPO.........",
        ".....OPPRPPPPRPO........",
        ".....OPPPO.OPPPO........",
        "....OPPRO...OPPRO.......",
        "....OPPPO...OPPPO.......",
        "....OPPPO...OPPPO.......",
        "...OBBBBO...OBBBBO......",
        "..OBBBBBO...OBBBBBO.....",
        "..OOOOOOO...OOOOOOO....."
    ];

    const CPS3_FIGHTER_WALK = [
        ".......OOOOOOOO.........",
        "......OHHHHHHHHO........",
        ".....OHHHHHHHHHHO.......",
        ".....OHSSSSSSSSHO.......",
        ".....OHSVVVVVVVSO.......",
        ".....OHSDSSSSSSHO.......",
        "......OSSSSSSSO.........",
        ".......OOOOOOO..........",
        ".....OOCCCCCCCOO........",
        "....OCLCCCCCCCLCO.......",
        "...OOCLCTTTTTCLCOO......",
        "..OOC.CCTTTTTCC.COO.....",
        "..OFF.CCTTTTTCC.FFO.....",
        "......CCTTTTTCC.........",
        "......OOTTTTTTO.........",
        ".....OPPPPPPPPPO........",
        "....OPPRPO..OPPRPO......",
        "...OPPPO......OPPPO.....",
        "..OPPRO........OPPRO....",
        "..OPPPO........OPPPO....",
        ".OBBBBO........OBBBBO...",
        ".OOOOOO........OOOOOO..."
    ];

    const CPS3_FIGHTER_JUMP = [
        ".......OOOOOOOO.........",
        "......OHHHHHHHHO........",
        ".....OHHHHHHHHHHO.......",
        ".....OHSSSSSSSSHO.......",
        ".....OHSVVVVVVVSO.......",
        ".....OHSDSSSSSSHO.......",
        "......OSSSSSSSO.........",
        ".......OOOOOOO..........",
        "....OOOCCCCCCCOOO.......",
        "...OCLCCCCCCCCCLCO......",
        "..OFF.CCTTTTTCC.FFO.....",
        "......CCTTTTTCC.........",
        "......OOTTTTTTO.........",
        "....OOPPPPPPPPPOO.......",
        "...OPPRPO...OPPRPO......",
        "..OBBBBO.....OBBBBO.....",
        "..OOOOOO.....OOOOOO....."
    ];

    const CPS3_FIGHTER_PUNCH = [
        ".......OOOOOOOO.........",
        "......OHHHHHHHHO........",
        ".....OHHHHHHHHHHO.......",
        ".....OHSSSSSSSSHO.......",
        ".....OHSVVVVVVVSO.......",
        ".....OHSDSSSSSSHO.......",
        "......OSSSSSSSO.........",
        ".......OOOOOOO..........",
        ".....OOCCCCCCCCOOOOOOO..",
        "....OCLCCCCCCCCLLLLFFFO.",
        "...OOCLCTTTTTCCCCCCCCOO.",
        "..OOC.CCTTTTTCC.OOOOOO..",
        "..OFF.CCTTTTTCC.........",
        "...OO.CCTTTTTCC.........",
        "......OOTTTTTTO.........",
        "......OPPPPPPPO.........",
        ".....OPPRPPPPRPO........",
        "....OPPPO...OPPPO.......",
        "...OPPRO.....OPPRO......",
        "...OPPPO.....OPPPO......",
        "..OBBBBO.....OBBBBO.....",
        ".OBBBBBO.....OBBBBBO....",
        ".OOOOOOO.....OOOOOOO...."
    ];

    const CPS3_FIGHTER_CROUCH = [
        "........................",
        "........................",
        "........................",
        ".......OOOOOOOO.........",
        "......OHHHHHHHHO........",
        ".....OHHHHHHHHHHO.......",
        ".....OHSSSSSSSSHO.......",
        ".....OHSVVVVVVVSO.......",
        ".....OHSDSSSSSSHO.......",
        "......OSSSSSSSO.........",
        "....OOCCCCCCCCCOO.......",
        "...OOCLCTTTTTCLCOO......",
        "..OFF.CCTTTTTCC.FFO.....",
        "......OOTTTTTTO.........",
        "....OOPPPPPPPPPOO.......",
        "...OPPRPO...OPPRPO......",
        "..OBBBBO.....OBBBBO.....",
        ".OBBBBBO.....OBBBBBO....",
        ".OOOOOOO.....OOOOOOO...."
    ];

    const CPS3_STAND_IDLE = [
        "........OOOOOOOO..........",
        ".......OAAAAAAAOO.........",
        "......OALAAAAAAALO........",
        "......OAEEAAAAEEAO........",
        "......OAAAAAAAAAAO........",
        ".......OAAAAAAAAO.........",
        "....OOOOAAAAAAAAOOOO......",
        "...OALAAAAAAAAAAAAALO.....",
        "..OAL.AAAAAGGGAAAAA.LO....",
        "..OAL.AAAAAGGGAAAAA.LO....",
        ".OWWO.AAAAAAAAAAAAA.OWWO..",
        ".OWWO..OAAAAAAAAAO..OWWO..",
        "..OO....OAAAAAAAO....OO...",
        "........OAAAAAAAO.........",
        ".........OAAAAAO..........",
        "........OAAAAAAAO.........",
        ".......OAAAO.OAAAO........",
        "......OAAAO...OAAAO.......",
        "......OAAO.....OAAO.......",
        ".......OO.......OO........"
    ];

    const CPS3_STAND_RUSH = [
        "........OOOOOOOO..........",
        ".......OAAAAAAAOO.........",
        "......OALAAAAAAALO........",
        "......OAEEAAAAEEAO........",
        "......OAAAAAAAAAAO........",
        ".......OAAAAAAAAO.........",
        "....OOOOAAAAAAAAOOOOOOO...",
        "...OALAAAAAAAAAAAAAWWWWO..",
        "..OAL.AAAAAGGGAAAAAAAAOO..",
        "..OAL.AAAAAGGGAAAAAWWWWO..",
        ".OWWO.AAAAAAAAAAAAAAAAOO..",
        "..OO...OAAAAAAAAAAAWWWWO..",
        "........OAAAAAAAO..OOOO...",
        ".........OAAAAAO..........",
        "........OAAAAAAAO.........",
        ".......OAAAO.OAAAO........",
        "......OAAAO...OAAAO.......",
        "......OAAO.....OAAO.......",
        ".......OO.......OO........"
    ];

    function drawMatrix(matrix, cx, bottomY, facing, palette, scale) {
        const h = matrix.length;
        const w = matrix[0].length;
        const sx = Math.round(cx - (w * scale) / 2);
        const sy = Math.round(bottomY - h * scale);
        for (let r = 0; r < h; r++) {
            const row = matrix[r];
            for (let c = 0; c < w; c++) {
                const ch = row[c];
                if (!ch || ch === ".") continue;
                const col = palette[ch];
                if (!col) continue;
                const dc = facing === 1 ? c : (w - 1 - c);
                ctx.fillStyle = col;
                ctx.fillRect(sx + dc * scale, sy + r * scale, scale, scale);
            }
        }
    }

    function drawCornerPortrait(x, y, facing, f) {
        ctx.fillStyle = "#090d16";
        ctx.fillRect(x, y, 42, 42);
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, 42, 42);
        ctx.strokeStyle = "#7e22ce";
        ctx.strokeRect(x - 2, y - 2, 46, 46);

        const kaoKey = FIGHTER_KAO_MAP[f.id];
        const kaoImg = kaoKey && KK_SPRITES[kaoKey];
        if (kaoImg && kaoImg.complete && kaoImg.naturalWidth > 0) {
            ctx.save();
            if (facing === -1) {
                ctx.translate(x + 41, y + 1);
                ctx.scale(-1, 1);
                ctx.drawImage(kaoImg, 0, 0, Math.min(96, kaoImg.naturalWidth), Math.min(96, kaoImg.naturalHeight), 0, 0, 40, 40);
            } else {
                ctx.drawImage(kaoImg, 0, 0, Math.min(96, kaoImg.naturalWidth), Math.min(96, kaoImg.naturalHeight), x + 1, y + 1, 40, 40);
            }
            ctx.restore();
            return;
        }

        drawMatrix(PORTRAIT_MATRIX, x + 21, y + 40, facing, {
            O: "#090d16",
            H: "#0f172a",
            S: "#fed7aa",
            D: "#d97706",
            V: f.standColor,
            C: f.userColor
        }, 2.6);
    }

    function drawPixelFighter(p) {
        const f = p.f;
        const bob = p.state === "idle" ? Math.round(Math.sin(game.tick * 0.16)) * 2 : 0;

        // 0. Kinetic Dash / Velocity Afterimages
        p.afterimages.forEach((img) => {
            ctx.save();
            ctx.globalAlpha = img.alpha * 0.65;
            drawMatrix(CPS3_FIGHTER_WALK, img.x, img.y, img.facing, {
                O: f.standColor, H: f.standColor, S: f.standColor, D: f.standColor,
                V: "#ffffff", C: f.standColor, L: "#ffffff", T: "#ffffff",
                P: f.standColor, R: f.standColor, B: f.standColor, F: "#ffffff"
            }, 3);
            ctx.restore();
        });

        // 1. Spring-Animated Multi-Arm CPS-3 Stand Projection
        if (p.standOn) {
            const attacking = (p.state === "light" || p.state === "heavy" || p.state === "super");
            const sMatrix = attacking ? CPS3_STAND_RUSH : CPS3_STAND_IDLE;

            ctx.save();
            ctx.globalAlpha = 0.85;
            ctx.shadowColor = f.standColor;
            ctx.shadowBlur = 14;
            drawMatrix(sMatrix, p.standX, p.standY, p.facing, {
                O: "#090d16",
                A: f.standColor,
                L: "#ffffff",
                E: "#fef08a",
                G: "#ffffff",
                W: "#ffffff"
            }, 3);

            if (p.state === "heavy" || p.state === "super") {
                ctx.globalAlpha = 0.55;
                const jitterX = Math.sin(game.tick * 1.4) * 16;
                const jitterY = Math.cos(game.tick * 1.2) * 9;
                drawMatrix(CPS3_STAND_RUSH, p.standX + p.facing * 18 + jitterX, p.standY - 10 + jitterY, p.facing, {
                    O: f.standColor, A: "#ffffff", L: f.standColor, E: "#fff", G: "#fff", W: "#fff"
                }, 3);
            }
            ctx.restore();
        }

        // 2. Dynamic Ground Shadow (shrinks slightly when jumping high)
        const heightFactor = Math.max(0.45, 1 - (265 - p.y) / 220);
        ctx.fillStyle = "rgba(24, 16, 8, 0.48)";
        ctx.beginPath();
        ctx.ellipse(p.x, 268, 28 * heightFactor, 7 * heightFactor, 0, 0, Math.PI * 2);
        ctx.fill();

        // 3. Multi-Frame Inked & Shaded CPS-3 Fighter Sprite
        ctx.save();
        if (p.flash > 0 && p.flash % 2 === 0) ctx.filter = "brightness(2.5)";

        let sprite = CPS3_FIGHTER_IDLE;
        if (!p.grounded) sprite = CPS3_FIGHTER_JUMP;
        else if (p.crouching) sprite = CPS3_FIGHTER_CROUCH;
        else if (!p.standOn && (p.state === "light" || p.state === "heavy")) sprite = CPS3_FIGHTER_PUNCH;
        else if (p.state === "walk" || p.dashTimer > 0) {
            sprite = (Math.floor(game.tick / 6) % 2 === 0) ? CPS3_FIGHTER_WALK : CPS3_FIGHTER_IDLE;
        }

        drawMatrix(sprite, p.x, p.y + bob, p.facing, {
            O: "#090d16",
            H: "#0f172a",
            S: "#fed7aa",
            D: "#d97706",
            V: f.standColor,
            C: f.coatColor,
            L: f.userColor,
            T: f.userColor,
            P: "#1e293b",
            R: "#0f172a",
            B: "#020617",
            F: "#fed7aa"
        }, 3);
        ctx.restore();
    }

    function drawHUD() {
        drawCornerPortrait(10, 12, 1, game.p1.f);
        drawCornerPortrait(628, 12, -1, game.p2.f);

        ctx.font = "900 11px monospace";
        ctx.fillStyle = "#f97316";
        ctx.textAlign = "left";
        ctx.fillText("CHALLENGER", 58, 13);
        ctx.textAlign = "right";
        ctx.fillStyle = "#facc15";
        ctx.fillText("1 WIN", 622, 13);

        ctx.fillStyle = "#450a0a";
        ctx.fillRect(56, 17, 252, 14);
        ctx.fillRect(372, 17, 252, 14);

        const p1W = Math.round((game.p1.hp / game.p1.maxHp) * 250);
        const g1 = ctx.createLinearGradient(57, 0, 307, 0);
        g1.addColorStop(0, "#dc2626");
        g1.addColorStop(0.4, "#facc15");
        g1.addColorStop(1, "#4ade80");
        ctx.fillStyle = g1;
        ctx.fillRect(307 - p1W, 18, p1W, 12);

        const p2W = Math.round((game.p2.hp / game.p2.maxHp) * 250);
        const g2 = ctx.createLinearGradient(373, 0, 623, 0);
        g2.addColorStop(0, "#4ade80");
        g2.addColorStop(0.6, "#facc15");
        g2.addColorStop(1, "#dc2626");
        ctx.fillStyle = g2;
        ctx.fillRect(373, 18, p2W, 12);

        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 2;
        ctx.strokeRect(56, 17, 252, 14);
        ctx.strokeRect(372, 17, 252, 14);

        ctx.fillStyle = "#581c87";
        ctx.beginPath();
        ctx.moveTo(306, 14);
        ctx.lineTo(374, 14);
        ctx.lineTo(364, 38);
        ctx.lineTo(316, 38);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = "#facc15";
        ctx.fillRect(296, 16, 12, 5);
        ctx.fillRect(300, 23, 9, 4);
        ctx.fillRect(372, 16, 12, 5);
        ctx.fillRect(371, 23, 9, 4);

        ctx.fillStyle = "#38bdf8";
        ctx.font = "900 20px monospace";
        ctx.textAlign = "center";
        ctx.fillText(String(Math.ceil(game.timer)).padStart(2, "0"), 340, 32);

        ctx.fillStyle = "#090d16";
        ctx.fillRect(58, 34, 165, 7);
        ctx.fillRect(457, 34, 165, 7);
        ctx.fillStyle = game.p1.standOn ? "#38bdf8" : "#64748b";
        ctx.fillRect(59, 35, Math.round((game.p1.standGauge / 100) * 163), 5);
        ctx.fillStyle = game.p2.standOn ? "#38bdf8" : "#64748b";
        ctx.fillRect(621 - Math.round((game.p2.standGauge / 100) * 163), 35, Math.round((game.p2.standGauge / 100) * 163), 5);

        ctx.font = "bold 9px monospace";
        ctx.fillStyle = "#fef08a";
        ctx.textAlign = "left";
        ctx.fillText(`STAND • ${game.p1.f.name}`, 58, 50);
        ctx.textAlign = "right";
        ctx.fillText(`${game.p2.f.name} • STAND`, 622, 50);

        const p1Lv = Math.floor(game.p1.superMeter / 33);
        const p2Lv = Math.floor(game.p2.superMeter / 33);

        ctx.fillStyle = "#090d16";
        ctx.fillRect(12, 306, 30, 28);
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 2;
        ctx.strokeRect(12, 306, 30, 28);
        ctx.fillStyle = "#38bdf8";
        ctx.font = "900 18px monospace";
        ctx.textAlign = "center";
        ctx.fillText(String(p1Lv), 27, 326);

        ctx.fillStyle = "#090d16";
        ctx.fillRect(44, 320, 190, 12);
        ctx.strokeStyle = "#facc15";
        ctx.strokeRect(44, 320, 190, 12);
        ctx.fillStyle = game.p1.superMeter >= 100 ? "#f59e0b" : "#e879f9";
        ctx.fillRect(46, 322, Math.round((game.p1.superMeter / 100) * 186), 8);

        ctx.fillStyle = "#090d16";
        ctx.fillRect(638, 306, 30, 28);
        ctx.strokeStyle = "#facc15";
        ctx.strokeRect(638, 306, 30, 28);
        ctx.fillStyle = "#38bdf8";
        ctx.fillText(String(p2Lv), 653, 326);

        ctx.fillStyle = "#090d16";
        ctx.fillRect(446, 320, 190, 12);
        ctx.strokeStyle = "#facc15";
        ctx.strokeRect(446, 320, 190, 12);
        ctx.fillStyle = game.p2.superMeter >= 100 ? "#f59e0b" : "#38bdf8";
        ctx.fillRect(634 - Math.round((game.p2.superMeter / 100) * 186), 322, Math.round((game.p2.superMeter / 100) * 186), 8);

        ctx.textAlign = "left";
        if (game.p1.combo >= 2) {
            ctx.fillStyle = "#facc15";
            ctx.font = "900 18px monospace";
            ctx.fillText(`${game.p1.combo} HITS!`, 18, 86);
        }
    }

    function drawStage() {
        // Subtle Parallax Camera Shift based on midpoint between fighters
        const midX = (game.p1.x + game.p2.x) / 2;
        const targetCam = (340 - midX) * 0.14;
        game.camX += (targetCam - game.camX) * 0.15;

        const sky = ctx.createLinearGradient(0, 0, 0, 265);
        sky.addColorStop(0, "#7c3aed");
        sky.addColorStop(0.45, "#f472b6");
        sky.addColorStop(0.85, "#fdba74");
        sky.addColorStop(1, "#fef08a");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, canvas.width, 266);

        // Drifting Golden Sunset Clouds (Parallax Layer 1)
        ctx.fillStyle = "rgba(254, 240, 138, 0.25)";
        for (let i = 0; i < 4; i++) {
            const cx = ((i * 190 + game.tick * 0.25 + game.camX * 0.4) % (canvas.width + 120)) - 60;
            ctx.fillRect(cx, 62 + (i % 2) * 24, 88, 10);
            ctx.fillRect(cx + 14, 56 + (i % 2) * 24, 54, 8);
        }

        // Distant Temple Archway (Parallax Layer 2)
        const archX = 190 + game.camX * 0.6;
        ctx.fillStyle = "rgba(120, 53, 15, 0.32)";
        ctx.fillRect(archX, 75, 300, 190);
        ctx.fillStyle = sky;
        ctx.fillRect(archX + 60, 120, 180, 145);

        // Foreground & Midground Carved Sandstone Pillars (Parallax Layer 3)
        const pillars = [
            { x: 26, w: 68, color: "#b45309", shade: "#78350f", pMult: 1.1 },
            { x: 145, w: 46, color: "#d97706", shade: "#92400e", pMult: 0.8 },
            { x: 485, w: 46, color: "#d97706", shade: "#92400e", pMult: 0.8 },
            { x: 582, w: 74, color: "#b45309", shade: "#78350f", pMult: 1.1 }
        ];
        pillars.forEach((pl) => {
            const px = pl.x + game.camX * pl.pMult;
            ctx.fillStyle = pl.color;
            ctx.fillRect(px, 45, pl.w, 221);
            ctx.fillStyle = pl.shade;
            ctx.fillRect(px + pl.w - 14, 45, 14, 221);
            ctx.fillStyle = "rgba(254, 240, 138, 0.35)";
            for (let y = 70; y < 240; y += 34) {
                ctx.fillRect(px + 8, y, pl.w - 24, 3);
                ctx.fillRect(px + 12, y + 8, pl.w - 32, 2);
            }
        });

        // Floating Golden Ambient Sparks in the Arena
        ctx.fillStyle = "rgba(254, 240, 138, 0.5)";
        for (let i = 0; i < 10; i++) {
            const mx = (i * 71 + game.tick * 0.4 + game.camX) % canvas.width;
            const my = 120 + ((i * 43 + Math.sin(game.tick * 0.04 + i) * 20) % 130);
            ctx.fillRect(mx, my, 2, 2);
        }

        // Warm Sandstone Courtyard Arena Floor
        const floorGrad = ctx.createLinearGradient(0, 266, 0, 340);
        floorGrad.addColorStop(0, "#d97706");
        floorGrad.addColorStop(1, "#78350f");
        ctx.fillStyle = floorGrad;
        ctx.fillRect(0, 266, canvas.width, 74);

        ctx.strokeStyle = "rgba(69, 26, 3, 0.55)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 266);
        ctx.lineTo(canvas.width, 266);
        ctx.moveTo(0, 294);
        ctx.lineTo(canvas.width, 294);
        for (let i = -2; i <= 9; i++) {
            ctx.moveTo(i * 95 + 40 + game.camX, 266);
            ctx.lineTo(i * 135 - 20 + game.camX * 1.4, 340);
        }
        ctx.stroke();
    }

    function drawScanlines() {
        ctx.fillStyle = "rgba(0, 0, 0, 0.14)";
        for (let y = 0; y < canvas.height; y += 4) {
            ctx.fillRect(0, y, canvas.width, 1);
        }
    }

    function loop() {
        if (!game) return;
        rafId = requestAnimationFrame(loop);

        if (game.hitStop > 0) {
            game.hitStop--;
            return;
        }

        game.tick++;
        if (!game.over) {
            game.timer = Math.max(0, game.timer - 1 / 60);
            updatePlayer(game.p1, game.p2, true);
            updatePlayer(game.p2, game.p1, false);

            game.projectiles = game.projectiles.filter((pr) => {
                pr.x += pr.vx;
                const target = pr.owner === game.p1 ? game.p2 : game.p1;
                if (Math.abs(pr.x - target.x) < 26 && Math.abs(pr.y - (target.y - 36)) < 36) {
                    applyHit(pr.owner, target, pr.dmg, 12, false, false, -2.5);
                    return false;
                }
                return pr.x > 0 && pr.x < canvas.width;
            });

            if (game.p1.hp <= 0 || game.p2.hp <= 0 || game.timer <= 0) {
                game.over = true;
                if (game.p1.hp > game.p2.hp) game.winnerText = `${game.p1.f.name} WINS! (K.O.)`;
                else if (game.p2.hp > game.p1.hp) game.winnerText = `${game.p2.f.name} WINS!`;
                else game.winnerText = "DOUBLE K.O. / DRAW!";
            }
        }

        ctx.save();
        if (game.shake > 0) {
            ctx.translate(Math.round((Math.random() - 0.5) * game.shake), Math.round((Math.random() - 0.5) * game.shake));
            game.shake *= 0.8;
        }

        drawStage();
        drawPixelFighter(game.p1);
        drawPixelFighter(game.p2);

        game.projectiles.forEach((pr) => {
            const px = Math.round(pr.x);
            const py = Math.round(pr.y);
            ctx.fillStyle = pr.color;
            ctx.shadowColor = pr.color;
            ctx.shadowBlur = 10;
            ctx.fillRect(px - pr.r, py - pr.r + 3, pr.r * 2, pr.r * 2 - 6);
            ctx.fillRect(px - pr.r + 3, py - pr.r, pr.r * 2 - 6, pr.r * 2);
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(px - 3, py - 3, 6, 6);
            ctx.shadowBlur = 0;
        });

        game.particles = game.particles.filter((pt) => {
            pt.life--;
            if (pt.text) {
                pt.x += pt.vx || 0;
                pt.y += pt.vy;
                ctx.fillStyle = "#7e22ce";
                ctx.font = "900 18px sans-serif";
                ctx.fillText(pt.text, Math.round(pt.x) + 1, Math.round(pt.y) + 1);
                ctx.fillStyle = pt.color;
                ctx.fillText(pt.text, Math.round(pt.x), Math.round(pt.y));
            } else {
                pt.x += pt.vx;
                pt.y += pt.vy;
                const sz = pt.size || 6;
                ctx.fillStyle = pt.color;
                ctx.fillRect(Math.round(pt.x), Math.round(pt.y), sz, sz);
            }
            return pt.life > 0;
        });

        drawHUD();

        if (game.cutin && game.cutin.timer > 0) {
            game.cutin.timer--;
            const rad = ctx.createRadialGradient(340, 170, 20, 340, 170, 340);
            rad.addColorStop(0, "rgba(56, 189, 248, 0.85)");
            rad.addColorStop(0.5, "rgba(30, 58, 138, 0.88)");
            rad.addColorStop(1, "rgba(9, 13, 22, 0.94)");
            ctx.fillStyle = rad;
            ctx.fillRect(0, 56, canvas.width, 244);

            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 2;
            for (let i = 0; i < 16; i++) {
                const ang = (i / 16) * Math.PI * 2 + game.tick * 0.08;
                ctx.beginPath();
                ctx.moveTo(340 + Math.cos(ang) * 60, 170 + Math.sin(ang) * 40);
                ctx.lineTo(340 + Math.cos(ang) * 340, 170 + Math.sin(ang) * 220);
                ctx.stroke();
            }

            ctx.fillStyle = "#facc15";
            ctx.font = "900 22px monospace";
            ctx.textAlign = "center";
            ctx.fillText(`★ ${game.cutin.name}: ${game.cutin.cry} ★`, 340, 178);
            ctx.textAlign = "left";
        }

        if (game.over) {
            ctx.fillStyle = "rgba(9,11,22,0.9)";
            ctx.fillRect(110, 125, 460, 84);
            ctx.strokeStyle = "#facc15";
            ctx.lineWidth = 3;
            ctx.strokeRect(110, 125, 460, 84);
            ctx.fillStyle = "#facc15";
            ctx.font = "900 21px monospace";
            ctx.textAlign = "center";
            ctx.fillText(game.winnerText, 340, 164);
            ctx.fillStyle = "#38bdf8";
            ctx.font = "bold 12px monospace";
            ctx.fillText("Click 'Roster' to pick another Stand User", 340, 190);
            ctx.textAlign = "left";
        }

        drawScanlines();
        ctx.restore();
    }

    // Keyboard & On-Screen Arcade Controls
    window.addEventListener("keydown", (e) => {
        if (!modal.classList.contains("hidden") && game && !game.over && !e.repeat) {
            if (e.code === "ShiftLeft" || e.code === "ShiftRight") triggerDash(game.p1, game.p1.facing);
            if (e.code === "KeyA" || e.code === "ArrowLeft") {
                const now = performance.now();
                if (game.p1.lastTapDir === -1 && now - game.p1.lastTapTime < 260) triggerDash(game.p1, -1);
                game.p1.lastTapDir = -1;
                game.p1.lastTapTime = now;
            }
            if (e.code === "KeyD" || e.code === "ArrowRight") {
                const now = performance.now();
                if (game.p1.lastTapDir === 1 && now - game.p1.lastTapTime < 260) triggerDash(game.p1, 1);
                game.p1.lastTapDir = 1;
                game.p1.lastTapTime = now;
            }
        }
        if (modal.classList.contains("hidden")) return;
        keys[e.code] = true;
        if (!game || game.over) return;
        if (e.code === "KeyJ") triggerMove(game.p1, "light");
        if (e.code === "KeyK") triggerMove(game.p1, "heavy");
        if (e.code === "KeyL") triggerMove(game.p1, "special");
        if (e.code === "KeyU") triggerMove(game.p1, "stand");
        if (e.code === "KeyI") triggerMove(game.p1, "super");
    });
    window.addEventListener("keyup", (e) => { keys[e.code] = false; });

    modal.querySelectorAll(".kb-btn").forEach((btn) => {
        btn.addEventListener("click", () => { if (game) triggerMove(game.p1, btn.dataset.move); });
    });
    modal.querySelectorAll(".kb-pad").forEach((btn) => {
        const map = { left: "KeyA", right: "KeyD", jump: "KeyW", down: "KeyS" };
        const code = map[btn.dataset.act];
        btn.addEventListener("mousedown", () => { keys[code] = true; });
        btn.addEventListener("mouseup", () => { keys[code] = false; });
        btn.addEventListener("touchstart", (e) => { e.preventDefault(); keys[code] = true; });
        btn.addEventListener("touchend", () => { keys[code] = false; });
    });

    openBtn.addEventListener("click", () => {
        const drawer = document.getElementById("menu-drawer");
        if (drawer) drawer.classList.add("hidden");
        modal.classList.remove("hidden");
        selectScreen.classList.remove("hidden");
        arenaScreen.classList.add("hidden");
        renderRoster();
    });

    closeBtn.addEventListener("click", () => {
        modal.classList.add("hidden");
        if (rafId) cancelAnimationFrame(rafId);
    });
    startBtn.addEventListener("click", startMatch);
    backBtn.addEventListener("click", () => {
        if (rafId) cancelAnimationFrame(rafId);
        arenaScreen.classList.add("hidden");
        selectScreen.classList.remove("hidden");
    });
})();


// ============================================================================
// KK SHOWDOWN (CAPCOM CPS-3 ARCADE STAND FIGHTER)
// ============================================================================
(function () {
    const openBtn = document.getElementById("open-jojo-btn");
    const closeBtn = document.getElementById("close-jojo-btn");
    const modal = document.getElementById("jojo-modal");
    const selectScreen = document.getElementById("jojo-select-screen");
    const arenaScreen = document.getElementById("jojo-arena-screen");
    const rosterGrid = document.getElementById("jojo-roster-grid");
    const prevName = document.getElementById("jojo-prev-name");
    const prevStand = document.getElementById("jojo-prev-stand");
    const prevDesc = document.getElementById("jojo-prev-desc");
    const cpuSelect = document.getElementById("jojo-cpu-select");
    const startBtn = document.getElementById("jojo-start-btn");
    const backBtn = document.getElementById("jojo-back-btn");
    const canvas = document.getElementById("jojo-canvas");
    if (!openBtn || !modal || !canvas) return;
    const ctx = canvas.getContext("2d");

    const FIGHTERS = {
        CYBER: {
            id: "CYBER", name: "CYBER-BYTE", dept: "CT", stand: "BINARY STAR",
            desc: "Balanced rushdown & rapid-fire ORA logic barrages.",
            userColor: "#0ea5e9", coatColor: "#0f172a", standColor: "#38bdf8", projColor: "#7dd3fc",
            speed: 4.3, power: 1.0, cry: "OVERCLOCK ORA-ORA-ORA!"
        },
        VOLT: {
            id: "VOLT", name: "VOLT-SPARK", dept: "EEE", stand: "TESLA COIL",
            desc: "High-voltage heavy striker with wide thunder hitboxes.",
            userColor: "#f59e0b", coatColor: "#1e293b", standColor: "#fde047", projColor: "#fef08a",
            speed: 3.8, power: 1.18, cry: "MEGAWATT MUDA-MUDA-MUDA!"
        },
        ROBO: {
            id: "ROBO", name: "ROBO-MECH", dept: "RPA", stand: "SERVO TITAN",
            desc: "Armored automaton brawler with long pneumatic reach.",
            userColor: "#94a3b8", coatColor: "#334155", standColor: "#60a5fa", projColor: "#93c5fd",
            speed: 3.5, power: 1.22, cry: "SERVO CRUSHER BARRAGE!"
        },
        WAVE: {
            id: "WAVE", name: "WAVE-FREQ", dept: "EL", stand: "OSCILLOSCOPE",
            desc: "Fast frequency zoner with piercing sine-wave beams.",
            userColor: "#10b981", coatColor: "#064e3b", standColor: "#34d399", projColor: "#6ee7b7",
            speed: 4.6, power: 0.96, cry: "RESONANCE SINE-BARRAGE!"
        },
        BIO: {
            id: "BIO", name: "BIO-PULSE", dept: "BM", stand: "DEFIBRILLATOR",
            desc: "Tactical counter-fighter; Stand hits restore slight HP.",
            userColor: "#ef4444", coatColor: "#f8fafc", standColor: "#fb7185", projColor: "#fda4af",
            speed: 4.1, power: 1.05, healOnStand: true, cry: "360-JOULE SHOCK RUSH!"
        },
        AURA: {
            id: "AURA", name: "AURA CORE", dept: "BOSS", stand: "TRI-REACTOR OVERLORD",
            desc: "Autonomous AI Boss with triangular arc-reactor plasma.",
            userColor: "#38bdf8", coatColor: "#e2e8f0", standColor: "#c084fc", projColor: "#e9d5ff",
            speed: 4.5, power: 1.2, cry: "SINGULARITY JUDGMENT!"
        }
    };

    let selectedId = "CYBER";
    let rafId = null;
    let game = null;
    const keys = {};

    function renderRoster() {
        rosterGrid.innerHTML = "";
        Object.values(FIGHTERS).forEach((f) => {
            const card = document.createElement("button");
            card.type = "button";
            const active = f.id === selectedId;
            card.style.cssText = `background:${active ? "linear-gradient(135deg,rgba(192,132,252,0.3),rgba(250,204,21,0.22))" : "rgba(30,41,59,0.75)"};border:2px solid ${active ? "#facc15" : "rgba(255,255,255,0.14)"};border-radius:10px;padding:8px;text-align:left;cursor:pointer;color:#f8fafc;`;
            card.innerHTML = `
                <div style="display:flex;align-items:center;gap:6px;">
                    <span style="width:12px;height:12px;border-radius:3px;background:${f.standColor};box-shadow:0 0 8px ${f.standColor};display:inline-block;"></span>
                    <strong style="font-size:12px;color:${active ? "#fef08a" : "#f8fafc"};">${f.name}</strong>
                </div>
                <div style="font-size:10px;color:#c084fc;font-weight:700;margin-top:2px;">[${f.dept}] ${f.stand}</div>
            `;
            card.addEventListener("click", () => {
                selectedId = f.id;
                prevName.textContent = `${f.name} (${f.dept})`;
                prevStand.textContent = `STAND: ${f.stand}`;
                prevDesc.textContent = f.desc;
                renderRoster();
            });
            rosterGrid.appendChild(card);
        });
    }

    function createPlayer(fighter, x, facing) {
        return {
            f: fighter, x, y: 265, vx: 0, vy: 0, facing,
            hp: 100, maxHp: 100,
            standGauge: 100, standOn: true,
            superMeter: 50,
            state: "idle", stateTimer: 0,
            crouching: false, grounded: true,
            attackBox: null, hitApplied: false,
            combo: 0, flash: 0
        };
    }

    function startMatch() {
        const p1F = FIGHTERS[selectedId] || FIGHTERS.CYBER;
        const p2F = FIGHTERS[cpuSelect.value] || FIGHTERS.AURA;
        game = {
            p1: createPlayer(p1F, 140, 1),
            p2: createPlayer(p2F, 540, -1),
            projectiles: [],
            particles: [],
            cutin: null,
            hitStop: 0,
            shake: 0,
            timer: 99,
            tick: 0,
            over: false,
            winnerText: ""
        };
        selectScreen.classList.add("hidden");
        arenaScreen.classList.remove("hidden");
        if (rafId) cancelAnimationFrame(rafId);
        loop();
    }

    function spawnMenacing(x, y, color) {
        game.particles.push({
            x: x + (Math.random() - 0.5) * 36,
            y: y - 20 - Math.random() * 40,
            vy: -0.9 - Math.random() * 0.7,
            life: 36,
            text: "ゴ",
            color: color || "#c084fc"
        });
    }

    function triggerMove(p, move) {
        if (!game || game.over || p.state === "hurt") return;
        if (move === "stand") {
            if (p.standGauge > 15) {
                p.standOn = !p.standOn;
                spawnMenacing(p.x, p.y - 30, p.f.standColor);
            }
            return;
        }
        if (p.state !== "idle" && p.state !== "walk") return;

        if (move === "light") {
            p.state = "light";
            p.stateTimer = 14;
            p.hitApplied = false;
            const reach = p.standOn ? 78 : 48;
            p.attackBox = { w: reach, h: 36, dmg: (p.standOn ? 8 : 5) * p.f.power, stun: 10, standHit: p.standOn };
        } else if (move === "heavy") {
            p.state = "heavy";
            p.stateTimer = 24;
            p.hitApplied = false;
            const reach = p.standOn ? 105 : 62;
            p.attackBox = { w: reach, h: 48, dmg: (p.standOn ? 14 : 9) * p.f.power, stun: 18, standHit: p.standOn };
            if (p.standOn) spawnMenacing(p.x + p.facing * 45, p.y - 35, p.f.standColor);
        } else if (move === "special") {
            p.state = "special";
            p.stateTimer = 22;
            p.superMeter = Math.min(100, p.superMeter + 12);
            game.projectiles.push({
                owner: p,
                x: p.x + p.facing * 42,
                y: p.y - 38,
                vx: p.facing * 7.2,
                r: p.standOn ? 14 : 10,
                dmg: (p.standOn ? 11 : 8) * p.f.power,
                color: p.f.projColor
            });
        } else if (move === "super") {
            if (p.superMeter < 100) return;
            p.superMeter = 0;
            p.standOn = true;
            p.standGauge = 100;
            p.state = "super";
            p.stateTimer = 36;
            p.hitApplied = false;
            p.vx = p.facing * 6.5;
            p.attackBox = { w: 135, h: 64, dmg: 26 * p.f.power, stun: 28, standHit: true, isSuper: true };
            game.cutin = { name: p.f.name, cry: p.f.cry, color: p.f.standColor, timer: 38 };
            game.hitStop = 10;
            for (let i = 0; i < 6; i++) spawnMenacing(p.x, p.y - 20, p.f.standColor);
        }
    }

    function applyHit(attacker, defender, dmg, stun, standHit, isSuper) {
        const guarding = defender.crouching || (defender === game.p1 && ((defender.facing === 1 && keys["KeyA"]) || (defender.facing === -1 && keys["KeyD"])));
        const finalDmg = guarding ? Math.max(1, Math.round(dmg * 0.25)) : Math.round(dmg);
        defender.hp = Math.max(0, defender.hp - finalDmg);
        defender.flash = 8;
        defender.vx = attacker.facing * (isSuper ? 8 : 4.2);

        if (!guarding) {
            defender.state = "hurt";
            defender.stateTimer = stun;
            attacker.combo += 1;
            if (defender.standOn) {
                defender.standGauge = Math.max(0, defender.standGauge - finalDmg * 1.4);
                if (defender.standGauge === 0) {
                    defender.standOn = false;
                    defender.stateTimer = 34;
                }
            }
            if (standHit && attacker.f.healOnStand) {
                attacker.hp = Math.min(attacker.maxHp, attacker.hp + 3);
            }
        }
        attacker.superMeter = Math.min(100, attacker.superMeter + (guarding ? 6 : 16));
        defender.superMeter = Math.min(100, defender.superMeter + 8);
        game.hitStop = isSuper ? 8 : 4;
        game.shake = isSuper ? 10 : 4;

        for (let i = 0; i < (isSuper ? 12 : 6); i++) {
            game.particles.push({
                x: defender.x,
                y: defender.y - 36,
                vx: (Math.random() - 0.5) * 8,
                vy: (Math.random() - 0.5) * 8,
                life: 18,
                color: guarding ? "#38bdf8" : "#facc15"
            });
        }
    }

    function updatePlayer(p, opp, isHuman) {
        p.facing = opp.x >= p.x ? 1 : -1;
        if (p.flash > 0) p.flash--;

        if (p.standOn) {
            p.standGauge = Math.max(0, p.standGauge - 0.04);
            if (p.standGauge === 0) p.standOn = false;
        } else {
            p.standGauge = Math.min(100, p.standGauge + 0.18);
        }

        if (p.stateTimer > 0) {
            p.stateTimer--;
            if (p.attackBox && !p.hitApplied && p.stateTimer <= 12) {
                const dist = Math.abs(opp.x - p.x);
                if (dist <= p.attackBox.w + 24 && Math.abs(opp.y - p.y) < 55) {
                    p.hitApplied = true;
                    applyHit(p, opp, p.attackBox.dmg, p.attackBox.stun, p.attackBox.standHit, p.attackBox.isSuper);
                }
            }
            if (p.stateTimer === 0) {
                p.state = "idle";
                p.attackBox = null;
                opp.combo = 0;
            }
        }

        if (isHuman && (p.state === "idle" || p.state === "walk")) {
            p.crouching = !!(keys["KeyS"] || keys["ArrowDown"]);
            let moveDir = 0;
            if (keys["KeyA"] || keys["ArrowLeft"]) moveDir -= 1;
            if (keys["KeyD"] || keys["ArrowRight"]) moveDir += 1;
            if (!p.crouching && moveDir !== 0) {
                p.vx = moveDir * p.f.speed;
                p.state = "walk";
            } else {
                p.vx *= 0.7;
                if (p.state === "walk") p.state = "idle";
            }
            if ((keys["KeyW"] || keys["ArrowUp"]) && p.grounded) {
                p.vy = -11.5;
                p.grounded = false;
            }
        } else if (!isHuman && (p.state === "idle" || p.state === "walk")) {
            const dist = Math.abs(opp.x - p.x);
            p.crouching = false;
            if (p.superMeter >= 100 && dist < 150 && Math.random() < 0.08) {
                triggerMove(p, "super");
            } else if (!p.standOn && p.standGauge > 60 && Math.random() < 0.03) {
                triggerMove(p, "stand");
            } else if (dist > 180) {
                p.vx = p.facing * (p.f.speed * 0.85);
                if (Math.random() < 0.025) triggerMove(p, "special");
            } else if (dist > 85) {
                p.vx = p.facing * (p.f.speed * 0.65);
                if (Math.random() < 0.04) triggerMove(p, "heavy");
            } else {
                p.vx *= 0.6;
                const r = Math.random();
                if (r < 0.045) triggerMove(p, "light");
                else if (r < 0.075) triggerMove(p, "heavy");
                else if (r < 0.095) p.crouching = true;
            }
        } else {
            p.vx *= 0.85;
        }

        p.x = Math.max(46, Math.min(canvas.width - 46, p.x + p.vx));
        if (!p.grounded) {
            p.y += p.vy;
            p.vy += 0.62;
            if (p.y >= 265) {
                p.y = 265;
                p.vy = 0;
                p.grounded = true;
            }
        }
    }

    function drawPixelFighter(p) {
        const f = p.f;
        const bob = p.state === "idle" ? Math.sin(game.tick * 0.12) * 2 : 0;
        const crouchOffset = p.crouching ? 16 : 0;

        if (p.standOn) {
            const attackExtend = (p.state === "light" || p.state === "heavy" || p.state === "super") ? p.facing * 46 : -p.facing * 26;
            const sx = p.x + attackExtend;
            const sy = p.y - 18 + Math.cos(game.tick * 0.14) * 4;

            ctx.save();
            ctx.globalAlpha = 0.85;
            ctx.shadowColor = f.standColor;
            ctx.shadowBlur = 14;
            ctx.fillStyle = f.standColor;
            ctx.fillRect(sx - 14, sy - 64, 28, 34);
            ctx.fillRect(sx - 20, sy - 64, 8, 12);
            ctx.fillRect(sx + 12, sy - 64, 8, 12);
            ctx.fillRect(sx - 9, sy - 80, 18, 15);
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(sx + (p.facing === 1 ? 1 : -6), sy - 75, 5, 3);
            ctx.fillStyle = f.standColor;
            const punchX = (p.state === "heavy" || p.state === "super") ? p.facing * (24 + Math.sin(game.tick * 0.9) * 12) : p.facing * 14;
            ctx.fillRect(sx + punchX - 6, sy - 54, 12, 10);
            if (p.state === "super" || p.state === "heavy") {
                ctx.fillRect(sx + punchX + p.facing * 10 - 6, sy - 42, 12, 10);
            }
            ctx.restore();
        }

        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.beginPath();
        ctx.ellipse(p.x, 268, 22, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        if (p.flash > 0 && p.flash % 2 === 0) ctx.filter = "brightness(2.5)";
        const by = p.y + bob + crouchOffset;

        ctx.fillStyle = "#1e293b";
        ctx.fillRect(p.x - 11, by - 26 + crouchOffset * 0.3, 9, 26 - crouchOffset * 0.3);
        ctx.fillRect(p.x + 2, by - 26 + crouchOffset * 0.3, 9, 26 - crouchOffset * 0.3);

        ctx.fillStyle = f.coatColor;
        ctx.fillRect(p.x - 13, by - 56, 26, 30);
        ctx.fillStyle = f.userColor;
        ctx.fillRect(p.x - 3, by - 54, 6, 26);

        ctx.fillStyle = "#fed7aa";
        ctx.fillRect(p.x - 9, by - 72, 18, 15);
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(p.x - 10, by - 76, 20, 6);
        ctx.fillStyle = f.standColor;
        ctx.fillRect(p.x + (p.facing === 1 ? -2 : -9), by - 68, 11, 4);

        ctx.fillStyle = f.userColor;
        const fistOffset = (!p.standOn && (p.state === "light" || p.state === "heavy")) ? p.facing * 26 : p.facing * 12;
        ctx.fillRect(p.x + fistOffset - 5, by - 48, 10, 9);
        ctx.restore();
    }

    function drawHUD() {
        ctx.fillStyle = "rgba(15,23,42,0.88)";
        ctx.fillRect(16, 12, 270, 18);
        ctx.fillRect(394, 12, 270, 18);

        const p1W = (game.p1.hp / game.p1.maxHp) * 266;
        const hpGrad1 = ctx.createLinearGradient(18, 0, 284, 0);
        hpGrad1.addColorStop(0, "#ef4444");
        hpGrad1.addColorStop(1, "#facc15");
        ctx.fillStyle = hpGrad1;
        ctx.fillRect(284 - p1W, 14, p1W, 14);

        const p2W = (game.p2.hp / game.p2.maxHp) * 266;
        const hpGrad2 = ctx.createLinearGradient(396, 0, 662, 0);
        hpGrad2.addColorStop(0, "#facc15");
        hpGrad2.addColorStop(1, "#ef4444");
        ctx.fillStyle = hpGrad2;
        ctx.fillRect(396, 14, p2W, 14);

        ctx.fillStyle = "#1e293b";
        ctx.fillRect(16, 33, 180, 7);
        ctx.fillRect(484, 33, 180, 7);
        ctx.fillStyle = game.p1.standOn ? "#c084fc" : "#64748b";
        ctx.fillRect(16, 33, (game.p1.standGauge / 100) * 180, 7);
        ctx.fillStyle = game.p2.standOn ? "#c084fc" : "#64748b";
        ctx.fillRect(664 - (game.p2.standGauge / 100) * 180, 33, (game.p2.standGauge / 100) * 180, 7);

        ctx.fillStyle = "#f8fafc";
        ctx.font = "bold 11px monospace";
        ctx.fillText(`P1: ${game.p1.f.name} [${game.p1.standOn ? "STAND ON" : "STAND OFF"}]`, 16, 52);
        ctx.textAlign = "right";
        ctx.fillText(`CPU: ${game.p2.f.name} [${game.p2.standOn ? "STAND ON" : "STAND OFF"}]`, 664, 52);
        ctx.textAlign = "center";
        ctx.fillStyle = "#facc15";
        ctx.font = "900 22px monospace";
        ctx.fillText(String(Math.ceil(game.timer)).padStart(2, "0"), 340, 32);

        ctx.fillStyle = "rgba(15,23,42,0.9)";
        ctx.fillRect(16, 314, 220, 14);
        ctx.fillRect(444, 314, 220, 14);
        ctx.fillStyle = game.p1.superMeter >= 100 ? "#f59e0b" : "#c084fc";
        ctx.fillRect(18, 316, (game.p1.superMeter / 100) * 216, 10);
        ctx.fillStyle = game.p2.superMeter >= 100 ? "#f59e0b" : "#c084fc";
        ctx.fillRect(662 - (game.p2.superMeter / 100) * 216, 316, (game.p2.superMeter / 100) * 216, 10);

        ctx.fillStyle = "#fef08a";
        ctx.font = "bold 10px monospace";
        ctx.textAlign = "left";
        ctx.fillText(game.p1.superMeter >= 100 ? "TANDEM SUPER READY! [I]" : `STAND POWER ${Math.floor(game.p1.superMeter)}%`, 20, 310);
        ctx.textAlign = "right";
        ctx.fillText(game.p2.superMeter >= 100 ? "SUPER READY!" : `STAND POWER ${Math.floor(game.p2.superMeter)}%`, 660, 310);
        ctx.textAlign = "left";

        if (game.p1.combo >= 2) {
            ctx.fillStyle = "#facc15";
            ctx.font = "900 18px monospace";
            ctx.fillText(`${game.p1.combo} HITS!`, 24, 92);
        }
    }

    function drawStage() {
        const sky = ctx.createLinearGradient(0, 0, 0, 270);
        sky.addColorStop(0, "#090b16");
        sky.addColorStop(1, "#2e1065");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = "#0f172a";
        ctx.fillRect(80, 95, 520, 170);
        ctx.strokeStyle = "rgba(192,132,252,0.35)";
        ctx.strokeRect(80, 95, 520, 170);
        ctx.fillStyle = "#c084fc";
        ctx.font = "bold 11px monospace";
        ctx.textAlign = "center";
        ctx.fillText("ゴゴゴ KKMMPTC STAND ARENA • HERITAGE STAGE ゴゴゴ", 340, 114);
        ctx.textAlign = "left";

        for (let row = 0; row < 3; row++) {
            for (let col = 0; col < 10; col++) {
                ctx.fillStyle = (row + col) % 3 === 0 ? "rgba(192,132,252,0.35)" : "rgba(250,204,21,0.18)";
                ctx.fillRect(110 + col * 48, 128 + row * 38, 28, 20);
            }
        }

        ctx.fillStyle = "#1e1b4b";
        ctx.fillRect(0, 265, canvas.width, 75);
        ctx.strokeStyle = "#c084fc";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 265);
        ctx.lineTo(canvas.width, 265);
        ctx.stroke();
    }

    function loop() {
        if (!game) return;
        rafId = requestAnimationFrame(loop);

        if (game.hitStop > 0) {
            game.hitStop--;
            return;
        }

        game.tick++;
        if (!game.over) {
            game.timer = Math.max(0, game.timer - 1 / 60);
            updatePlayer(game.p1, game.p2, true);
            updatePlayer(game.p2, game.p1, false);

            game.projectiles = game.projectiles.filter((pr) => {
                pr.x += pr.vx;
                const target = pr.owner === game.p1 ? game.p2 : game.p1;
                if (Math.abs(pr.x - target.x) < 26 && Math.abs(pr.y - (target.y - 36)) < 36) {
                    applyHit(pr.owner, target, pr.dmg, 12, false, false);
                    return false;
                }
                return pr.x > 0 && pr.x < canvas.width;
            });

            if (game.p1.hp <= 0 || game.p2.hp <= 0 || game.timer <= 0) {
                game.over = true;
                if (game.p1.hp > game.p2.hp) game.winnerText = `${game.p1.f.name} RETIRED THE FOE!`;
                else if (game.p2.hp > game.p1.hp) game.winnerText = `${game.p2.f.name} WINS!`;
                else game.winnerText = "DOUBLE RETIRE / DRAW!";
            }
        }

        ctx.save();
        if (game.shake > 0) {
            ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
            game.shake *= 0.8;
        }

        drawStage();
        drawPixelFighter(game.p1);
        drawPixelFighter(game.p2);

        game.projectiles.forEach((pr) => {
            ctx.fillStyle = pr.color;
            ctx.shadowColor = pr.color;
            ctx.shadowBlur = 12;
            ctx.beginPath();
            ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
        });

        game.particles = game.particles.filter((pt) => {
            pt.life--;
            if (pt.text) {
                pt.y += pt.vy;
                ctx.fillStyle = pt.color;
                ctx.font = "900 16px sans-serif";
                ctx.fillText(pt.text, pt.x, pt.y);
            } else {
                pt.x += pt.vx;
                pt.y += pt.vy;
                ctx.fillStyle = pt.color;
                ctx.fillRect(pt.x, pt.y, 4, 4);
            }
            return pt.life > 0;
        });

        drawHUD();

        if (game.cutin && game.cutin.timer > 0) {
            game.cutin.timer--;
            ctx.fillStyle = "rgba(9,11,22,0.85)";
            ctx.fillRect(0, 115, canvas.width, 72);
            ctx.strokeStyle = game.cutin.color;
            ctx.strokeRect(0, 115, canvas.width, 72);
            ctx.fillStyle = game.cutin.color;
            ctx.font = "900 20px monospace";
            ctx.textAlign = "center";
            ctx.fillText(`ゴゴ ${game.cutin.name}: ${game.cutin.cry} ゴゴ`, 340, 158);
            ctx.textAlign = "left";
        }

        if (game.over) {
            ctx.fillStyle = "rgba(9,11,22,0.88)";
            ctx.fillRect(110, 125, 460, 84);
            ctx.strokeStyle = "#facc15";
            ctx.lineWidth = 2;
            ctx.strokeRect(110, 125, 460, 84);
            ctx.fillStyle = "#facc15";
            ctx.font = "900 21px monospace";
            ctx.textAlign = "center";
            ctx.fillText(game.winnerText, 340, 164);
            ctx.fillStyle = "#c084fc";
            ctx.font = "bold 12px monospace";
            ctx.fillText("Click 'Roster' to pick another Stand User", 340, 190);
            ctx.textAlign = "left";
        }

        ctx.restore();
    }

    window.addEventListener("keydown", (e) => {
        if (modal.classList.contains("hidden")) return;
        keys[e.code] = true;
        if (!game || game.over) return;
        if (e.code === "KeyJ") triggerMove(game.p1, "light");
        if (e.code === "KeyK") triggerMove(game.p1, "heavy");
        if (e.code === "KeyL") triggerMove(game.p1, "special");
        if (e.code === "KeyU") triggerMove(game.p1, "stand");
        if (e.code === "KeyI") triggerMove(game.p1, "super");
    });
    window.addEventListener("keyup", (e) => { keys[e.code] = false; });

    modal.querySelectorAll(".jj-btn").forEach((btn) => {
        btn.addEventListener("click", () => { if (game) triggerMove(game.p1, btn.dataset.move); });
    });
    modal.querySelectorAll(".jj-pad").forEach((btn) => {
        const map = { left: "KeyA", right: "KeyD", jump: "KeyW", down: "KeyS" };
        const code = map[btn.dataset.act];
        btn.addEventListener("mousedown", () => { keys[code] = true; });
        btn.addEventListener("mouseup", () => { keys[code] = false; });
        btn.addEventListener("touchstart", (e) => { e.preventDefault(); keys[code] = true; });
        btn.addEventListener("touchend", () => { keys[code] = false; });
    });

    openBtn.addEventListener("click", () => {
        const drawer = document.getElementById("menu-drawer");
        if (drawer) drawer.classList.add("hidden");
        modal.classList.remove("hidden");
        selectScreen.classList.remove("hidden");
        arenaScreen.classList.add("hidden");
        renderRoster();
    });

    closeBtn.addEventListener("click", () => {
        modal.classList.add("hidden");
        if (rafId) cancelAnimationFrame(rafId);
    });
    startBtn.addEventListener("click", startMatch);
    backBtn.addEventListener("click", () => {
        if (rafId) cancelAnimationFrame(rafId);
        arenaScreen.classList.add("hidden");
        selectScreen.classList.remove("hidden");
    });
})();


// AURA Arena Games Hub Controller
(function () {
    const openHubBtn = document.getElementById("open-games-btn");
    const closeHubBtn = document.getElementById("close-games-hub-btn");
    const hubModal = document.getElementById("games-hub-modal");
    if (!openHubBtn || !hubModal) return;

    openHubBtn.addEventListener("click", () => {
        const drawer = document.getElementById("menu-drawer");
        if (drawer) drawer.classList.add("hidden");
        hubModal.classList.remove("hidden");
    });

    if (closeHubBtn) {
        closeHubBtn.addEventListener("click", () => hubModal.classList.add("hidden"));
    }
    hubModal.addEventListener("click", (e) => {
        if (e.target === hubModal) hubModal.classList.add("hidden");
    });

    // Close the Games Hub modal automatically when launching Chess, Ludo, or JoJo Kombat
    ["open-chess-btn", "open-ludo-btn", "open-jojo-btn"].forEach((id) => {
        const btn = document.getElementById(id);
        if (btn) {
            btn.addEventListener("click", () => hubModal.classList.add("hidden"), true);
        }
    });
})();

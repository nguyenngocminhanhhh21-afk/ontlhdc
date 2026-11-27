/* ==========================================================================
   TÂM LÝ HỌC ĐẠI CƯƠNG — ENGINE TƯƠNG TÁC, BLINK BLINK & GITHUB SYNC
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEYS = {
    theme: "tlh_theme_v2",
    sparkles: "tlh_sparkles_v2",
    mastered: "tlh_mastered_v2",
    drafts: "tlh_drafts_v2",
    customSets: "tlh_custom_sets_v2",
    ghConfig: "tlh_gh_config_v2"
  };

  // ---------- STATE ----------
  let customSets = loadJSON(STORAGE_KEYS.customSets, []);
  let masteredMap = loadJSON(STORAGE_KEYS.mastered, {});
  let draftsMap = loadJSON(STORAGE_KEYS.drafts, {});
  let sparklesEnabled = localStorage.getItem(STORAGE_KEYS.sparkles) !== "off";

  let activeSetFilter = "all";
  let activeTopicFilter = "all";
  let studySearchQuery = "";
  let allAnswersOpen = false;

  // Flashcard state
  let activeDeckName = "caDao";
  let currentDeck = [];
  let fcIndex = 0;

  // Timer state
  let timerTotalSeconds = 90 * 60;
  let timerRemaining = timerTotalSeconds;
  let timerInterval = null;

  // ---------- HELPERS ----------
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.warn("LocalStorage full or blocked:", e);
    }
  }

  function getAllSets() {
    const builtIn = Array.isArray(window.BUILT_IN_SETS) ? window.BUILT_IN_SETS : [];
    return [...builtIn, ...customSets];
  }

  function formatBold(str) {
    if (!str) return "";
    const escaped = String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    return escaped
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>");
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function setStatus(id, msg, type = "info") {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = msg;
    el.className = "status-banner show " + type;
  }

  // ---------- SPARKLE SVG GENERATOR ----------
  function createFourPointStarSVG(size, color) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 1C13.2 7.2 16.8 10.8 23 12C16.8 13.2 13.2 16.8 12 23C10.8 16.8 7.2 13.2 1 12C7.2 10.8 10.8 7.2 12 1Z"/>
    </svg>`;
  }

  function getThemeSparkleColors() {
    const style = getComputedStyle(document.documentElement);
    return [
      style.getPropertyValue("--sparkle-1").trim() || "#FA855A",
      style.getPropertyValue("--sparkle-2").trim() || "#62C4DA",
      style.getPropertyValue("--sparkle-3").trim() || "#FFDE96",
      style.getPropertyValue("--sparkle-4").trim() || "#C93638"
    ];
  }

  // ---------- AMBIENT BLINK BLINK ----------
  function buildAmbientSparkles() {
    const container = document.getElementById("ambientSparkles");
    if (!container) return;
    container.innerHTML = "";
    if (!sparklesEnabled) return;

    const colors = getThemeSparkleColors();
    const count = window.innerWidth < 680 ? 18 : 28;
    for (let i = 0; i < count; i++) {
      const star = document.createElement("div");
      star.className = "ambient-star";
      const size = 10 + Math.random() * 14;
      const color = colors[i % colors.length];
      star.innerHTML = createFourPointStarSVG(size, color);
      star.style.left = (Math.random() * 96 + 2) + "%";
      star.style.top = (Math.random() * 94 + 3) + "%";
      star.style.color = color;
      star.style.setProperty("--dur", (2.6 + Math.random() * 3.4).toFixed(2) + "s");
      star.style.setProperty("--delay", (Math.random() * 4).toFixed(2) + "s");
      container.appendChild(star);
    }
  }

  // ---------- CLICK BLINK BLINK EVERYWHERE ----------
  function spawnClickBlink(x, y) {
    const colors = getThemeSparkleColors();

    // Expanding soft ring
    const ring = document.createElement("div");
    ring.className = "click-ring";
    ring.style.left = x + "px";
    ring.style.top = y + "px";
    ring.style.borderColor = colors[0];
    document.body.appendChild(ring);
    setTimeout(() => ring.remove(), 580);

    // 9 radiating 4-point blink stars
    const particles = 9;
    for (let i = 0; i < particles; i++) {
      const p = document.createElement("div");
      p.className = "click-sparkle-particle";
      const angle = (Math.PI * 2 * i) / particles + (Math.random() - 0.5) * 0.45;
      const dist = 28 + Math.random() * 44;
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist;
      const size = 9 + Math.random() * 12;
      const color = colors[i % colors.length];

      p.innerHTML = createFourPointStarSVG(size, color);
      p.style.left = x + "px";
      p.style.top = y + "px";
      p.style.color = color;
      p.style.setProperty("--dx", dx.toFixed(1) + "px");
      p.style.setProperty("--dy", dy.toFixed(1) + "px");
      p.style.setProperty("--rot", (Math.random() > 0.5 ? 1 : -1) * (45 + Math.random() * 90) + "deg");
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 760);
    }
  }

  document.addEventListener("pointerdown", (e) => {
    spawnClickBlink(e.clientX, e.clientY);
  });

  // ---------- THEME SWITCHING ----------
  function applyTheme(themeName) {
    document.documentElement.setAttribute("data-theme", themeName);
    localStorage.setItem(STORAGE_KEYS.theme, themeName);
    document.querySelectorAll(".theme-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.setTheme === themeName);
    });
    buildAmbientSparkles();
  }

  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.theme) || "guofeng";
    applyTheme(saved);

    document.querySelectorAll(".theme-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyTheme(btn.dataset.setTheme);
        showToast("✦ Đã chuyển giao diện: " + btn.textContent.trim());
      });
    });

    const toggleBtn = document.getElementById("sparkleToggleBtn");
    const syncLabel = () => {
      toggleBtn.textContent = sparklesEnabled ? "✨ Blink: Bật" : "✨ Blink: Nhẹ";
    };
    syncLabel();
    toggleBtn.addEventListener("click", () => {
      sparklesEnabled = !sparklesEnabled;
      localStorage.setItem(STORAGE_KEYS.sparkles, sparklesEnabled ? "on" : "off");
      syncLabel();
      buildAmbientSparkles();
    });
  }

  // ---------- TABS ----------
  function switchTab(tabName) {
    document.querySelectorAll(".nav-tab").forEach((t) => {
      t.classList.toggle("active", t.dataset.tab === tabName);
    });
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("active", p.id === "panel-" + tabName);
    });
  }

  function initTabs() {
    document.querySelectorAll(".nav-tab").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });
  }

  // ---------- STATS ----------
  function updateStats() {
    const sets = getAllSets();
    let totalQ = 0;
    let masteredCount = 0;

    sets.forEach((s) => {
      (s.questions || []).forEach((q) => {
        totalQ++;
        const key = `${s.id}__q${q.num}`;
        if (masteredMap[key]) masteredCount++;
      });
    });

    const pct = totalQ ? Math.round((masteredCount / totalQ) * 100) : 0;
    document.getElementById("statSets").textContent = `${sets.length} Tập`;
    document.getElementById("statQuestions").textContent = `${totalQ} Câu`;
    document.getElementById("statMastered").textContent = `${masteredCount} / ${totalQ} (${pct}%)`;
    document.getElementById("masteryBar").style.width = pct + "%";

    const fc = window.BUILT_IN_FLASHCARDS || { caDao: [], traps: [] };
    document.getElementById("statCards").textContent = `${fc.caDao.length + fc.traps.length} Thẻ`;
  }

  // ---------- STUDY VIEW ----------
  function renderSetChips() {
    const group = document.getElementById("setFilterGroup");
    const sets = getAllSets();
    group.innerHTML = "";

    const allBtn = document.createElement("button");
    allBtn.className = "chip" + (activeSetFilter === "all" ? " active" : "");
    allBtn.textContent = `Tất cả (${sets.length} tập)`;
    allBtn.addEventListener("click", () => {
      activeSetFilter = "all";
      renderSetChips();
      renderStudyList();
    });
    group.appendChild(allBtn);

    sets.forEach((s) => {
      const btn = document.createElement("button");
      btn.className = "chip" + (activeSetFilter === s.id ? " active" : "");
      btn.textContent = s.isCustom ? `☁️ ${s.code}` : s.code;
      btn.addEventListener("click", () => {
        activeSetFilter = s.id;
        renderSetChips();
        renderStudyList();
      });
      group.appendChild(btn);
    });
  }

  function renderTableHTML(tbl) {
    if (!tbl || !tbl.headers || !tbl.rows) return "";
    const ths = tbl.headers.map((h) => `<th>${formatBold(h)}</th>`).join("");
    const trs = tbl.rows
      .map((row) => `<tr>${row.map((cell) => `<td>${formatBold(cell)}</td>`).join("")}</tr>`)
      .join("");
    return `<div class="table-wrap"><table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table></div>`;
  }

  function renderStudyList() {
    const sets = getAllSets();
    const introBox = document.getElementById("setIntroContainer");
    const list = document.getElementById("questionList");
    const q = studySearchQuery.trim().toLowerCase();

    // Show set intro + strategy if a single set is selected
    introBox.innerHTML = "";
    if (activeSetFilter !== "all") {
      const found = sets.find((s) => s.id === activeSetFilter);
      if (found) {
        let stratHTML = "";
        if (found.strategy && found.strategy.points) {
          stratHTML = `
            <div class="strategy-box">
              <h4>✦ ${formatBold(found.strategy.title)}</h4>
              <ul>${found.strategy.points.map((p) => `<li>${formatBold(p)}</li>`).join("")}</ul>
            </div>`;
        }
        introBox.innerHTML = `
          <div class="set-banner">
            <h2>${formatBold(found.title)}</h2>
            <p>${formatBold(found.intro || found.subtitle || "")}</p>
            ${stratHTML}
          </div>`;
      }
    }

    const items = [];
    sets.forEach((s) => {
      if (activeSetFilter !== "all" && s.id !== activeSetFilter) return;
      (s.questions || []).forEach((item) => {
        if (activeTopicFilter !== "all") {
          if (activeTopicFilter === "custom") {
            if (!s.isCustom && item.topic !== "custom") return;
          } else if (item.topic !== activeTopicFilter) {
            return;
          }
        }
        if (q) {
          const hay = JSON.stringify(item).toLowerCase() + " " + (s.title || "").toLowerCase();
          if (!hay.includes(q)) return;
        }
        items.push({ set: s, q: item });
      });
    });

    if (!items.length) {
      list.innerHTML = `
        <div class="q-card" style="text-align:center; padding:34px 20px;">
          <div style="font-size:2rem; margin-bottom:8px;">✨</div>
          <strong>Không tìm thấy câu hỏi phù hợp.</strong>
          <p style="color:var(--text-muted); font-size:0.9rem; margin-top:4px;">Thử xóa bộ lọc hoặc tìm từ khóa khác nhé!</p>
        </div>`;
      return;
    }

    list.innerHTML = items
      .map(({ set, q: item }) => {
        const key = `${set.id}__q${item.num}`;
        const isMastered = !!masteredMap[key];
        const savedDraft = draftsMap[key] || "";

        const sectionsHTML = (item.sections || [])
          .map((sec) => {
            const bullets = sec.bullets
              ? `<ul>${sec.bullets.map((b) => `<li>${formatBold(b)}</li>`).join("")}</ul>`
              : "";
            const tbl = sec.table ? renderTableHTML(sec.table) : "";
            return `<div class="ans-section"><h4>✦ ${formatBold(sec.heading)}</h4>${bullets}${tbl}</div>`;
          })
          .join("");

        const trapsHTML =
          item.traps && item.traps.length
            ? `<div class="trap-box">
                 <h4>⚠️ Cảnh báo Bẫy thuật ngữ &amp; Tử huyệt trừ điểm</h4>
                 <ul>${item.traps.map((t) => `<li>${formatBold(t)}</li>`).join("")}</ul>
               </div>`
            : "";

        return `
          <article class="q-card ${isMastered ? "mastered" : ""}" data-qkey="${key}">
            <div class="q-card-header">
              <div class="q-badges">
                <span class="badge set-tag">${formatBold(set.code)} • Câu ${item.num}</span>
                <span class="badge topic-tag">${formatBold(item.topicName || "Tự luận")}</span>
                <span class="badge point-tag">${formatBold(item.points || "2.0 điểm")}</span>
              </div>
              <button class="chip master-btn ${isMastered ? "is-done" : ""}" data-action="toggle-master" data-key="${key}">
                ${isMastered ? "✓ Đã thuộc" : "○ Đánh dấu đã thuộc"}
              </button>
            </div>

            <h3 class="q-title">${formatBold(item.title)}</h3>
            <div class="q-prompt">${formatBold(item.prompt)}</div>

            <div class="q-actions">
              <button class="action-btn" data-action="toggle-answer" data-key="${key}">
                ${allAnswersOpen ? "🙈 Ẩn đáp án" : "👁️ Xem đáp án chuẩn"}
              </button>
              <button class="action-btn secondary" data-action="toggle-practice" data-key="${key}">
                ✍️ Luyện viết dàn ý / tự luận
              </button>
            </div>

            <div class="practice-box" id="practice-${key}">
              <textarea placeholder="Gõ dàn ý 3 phần (1. Lý luận chuẩn → 2. Phân tích tình huống/ca dao → 3. Bẫy cần tránh)... tự động lưu trên máy bạn!" data-draft-key="${key}">${savedDraft.replace(/</g, "&lt;")}</textarea>
              <div class="practice-footer">
                <span id="wc-${key}">${countWords(savedDraft)} từ • Tự động lưu</span>
                <button class="chip" data-action="clear-draft" data-key="${key}">Xóa nháp</button>
              </div>
            </div>

            <div class="answer-panel ${allAnswersOpen ? "open" : ""}" id="answer-${key}">
              ${sectionsHTML}
              ${trapsHTML}
            </div>
          </article>`;
      })
      .join("");
  }

  function countWords(text) {
    const t = (text || "").trim();
    return t ? t.split(/\s+/).length : 0;
  }

  function initStudyInteractions() {
    document.getElementById("studySearch").addEventListener("input", (e) => {
      studySearchQuery = e.target.value;
      renderStudyList();
    });

    document.querySelectorAll("#topicFilterGroup .topic-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTopicFilter = btn.dataset.topic;
        document.querySelectorAll("#topicFilterGroup .topic-chip").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderStudyList();
      });
    });

    document.getElementById("toggleAllAnsBtn").addEventListener("click", (e) => {
      allAnswersOpen = !allAnswersOpen;
      e.currentTarget.textContent = allAnswersOpen ? "🙈 Ẩn tất cả đáp án" : "👁️ Hiện tất cả đáp án";
      renderStudyList();
    });

    document.getElementById("randomQuestionBtn").addEventListener("click", () => {
      const cards = document.querySelectorAll("#questionList .q-card[data-qkey]");
      if (!cards.length) return;
      const pick = cards[Math.floor(Math.random() * cards.length)];
      pick.scrollIntoView({ behavior: "smooth", block: "center" });
      pick.style.boxShadow = "0 0 0 4px var(--primary)";
      setTimeout(() => (pick.style.boxShadow = ""), 1400);
      showToast("🎲 Đã bốc ngẫu nhiên 1 câu để bạn thử sức!");
    });

    const list = document.getElementById("questionList");
    list.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const action = btn.dataset.action;
      const key = btn.dataset.key;

      if (action === "toggle-answer") {
        const panel = document.getElementById("answer-" + key);
        const isOpen = panel.classList.toggle("open");
        btn.textContent = isOpen ? "🙈 Ẩn đáp án" : "👁️ Xem đáp án chuẩn";
      } else if (action === "toggle-practice") {
        const box = document.getElementById("practice-" + key);
        box.classList.toggle("open");
      } else if (action === "toggle-master") {
        masteredMap[key] = !masteredMap[key];
        saveJSON(STORAGE_KEYS.mastered, masteredMap);
        btn.classList.toggle("is-done", masteredMap[key]);
        btn.textContent = masteredMap[key] ? "✓ Đã thuộc" : "○ Đánh dấu đã thuộc";
        const card = btn.closest(".q-card");
        if (card) card.classList.toggle("mastered", masteredMap[key]);
        updateStats();
        showToast(masteredMap[key] ? "✦ Tuyệt vời! Đã cộng vào tiến độ thuộc bài!" : "Đã bỏ đánh dấu.");
      } else if (action === "clear-draft") {
        delete draftsMap[key];
        saveJSON(STORAGE_KEYS.drafts, draftsMap);
        const ta = document.querySelector(`textarea[data-draft-key="${key}"]`);
        if (ta) ta.value = "";
        const wc = document.getElementById("wc-" + key);
        if (wc) wc.textContent = "0 từ • Tự động lưu";
      }
    });

    list.addEventListener("input", (e) => {
      const ta = e.target.closest("textarea[data-draft-key]");
      if (!ta) return;
      const key = ta.dataset.draftKey;
      draftsMap[key] = ta.value;
      saveJSON(STORAGE_KEYS.drafts, draftsMap);
      const wc = document.getElementById("wc-" + key);
      if (wc) wc.textContent = `${countWords(ta.value)} từ • Tự động lưu`;
    });
  }

  // ---------- EXAM TIMER ----------
  function renderTimer() {
    const mins = Math.floor(timerRemaining / 60);
    const secs = timerRemaining % 60;
    document.getElementById("timerDisplay").textContent =
      String(mins).padStart(2, "0") + ":" + String(secs).padStart(2, "0");
  }

  function initTimer() {
    renderTimer();
    document.querySelectorAll("[data-timer-min]").forEach((btn) => {
      btn.addEventListener("click", () => {
        clearInterval(timerInterval);
        timerInterval = null;
        document.getElementById("timerStartBtn").textContent = "▶ Bắt đầu";
        timerTotalSeconds = parseInt(btn.dataset.timerMin, 10) * 60;
        timerRemaining = timerTotalSeconds;
        renderTimer();
        showToast(`⏱️ Đã đặt đồng hồ ${btn.dataset.timerMin} phút`);
      });
    });

    document.getElementById("timerStartBtn").addEventListener("click", (e) => {
      if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
        e.currentTarget.textContent = "▶ Tiếp tục";
      } else {
        e.currentTarget.textContent = "⏸ Tạm dừng";
        timerInterval = setInterval(() => {
          if (timerRemaining > 0) {
            timerRemaining--;
            renderTimer();
          } else {
            clearInterval(timerInterval);
            timerInterval = null;
            document.getElementById("timerStartBtn").textContent = "▶ Bắt đầu";
            showToast("🔔 Hết giờ làm bài! Đối chiếu đáp án ngay nhé!");
          }
        }, 1000);
      }
    });

    document.getElementById("timerResetBtn").addEventListener("click", () => {
      clearInterval(timerInterval);
      timerInterval = null;
      timerRemaining = timerTotalSeconds;
      document.getElementById("timerStartBtn").textContent = "▶ Bắt đầu";
      renderTimer();
    });
  }

  // ---------- FLASHCARDS ----------
  function loadDeck(deckName) {
    activeDeckName = deckName;
    const fc = window.BUILT_IN_FLASHCARDS || { caDao: [], traps: [] };

    if (deckName === "caDao") {
      currentDeck = fc.caDao.map((c) => ({ ...c, label: "CA DAO / TỤC NGỮ / THÀNH NGỮ" }));
    } else if (deckName === "traps") {
      currentDeck = fc.traps.map((c) => ({ ...c, label: "TỬ HUYỆT THUẬT NGỮ 9+" }));
    } else {
      currentDeck = [];
      getAllSets().forEach((s) => {
        (s.questions || []).forEach((q) => {
          const headings = (q.sections || []).map((sec) => "• " + sec.heading).join(" | ");
          const firstTrap = q.traps && q.traps.length ? q.traps[0] : "Giữ đúng thuật ngữ giáo trình và cấu trúc 3 phần.";
          currentDeck.push({
            label: `${s.code} • CÂU ${q.num} (${q.topicName || "Tự luận"})`,
            front: q.title,
            back: headings || q.prompt,
            trap: firstTrap
          });
        });
      });
    }
    fcIndex = 0;
    renderFlashcard();
  }

  function renderFlashcard() {
    const card = document.getElementById("flashcardCard");
    card.classList.remove("flipped");
    if (!currentDeck.length) return;
    const item = currentDeck[fcIndex];
    document.getElementById("fcFrontLabel").textContent = item.label;
    document.getElementById("fcFrontText").textContent = item.front;
    document.getElementById("fcBackMain").innerHTML = formatBold(item.back);
    document.getElementById("fcBackTrap").innerHTML = `<strong>⚠️ Bẫy cần nhớ:</strong> ${formatBold(item.trap)}`;
    document.getElementById("fcCounter").textContent = `${fcIndex + 1} / ${currentDeck.length}`;
  }

  function initFlashcards() {
    loadDeck("caDao");

    document.querySelectorAll("#fcDeckGroup .chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#fcDeckGroup .chip").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        loadDeck(btn.dataset.deck);
      });
    });

    const flip = () => document.getElementById("flashcardCard").classList.toggle("flipped");
    document.getElementById("flashcardScene").addEventListener("click", flip);
    document.getElementById("fcFlipBtn").addEventListener("click", flip);

    document.getElementById("fcPrevBtn").addEventListener("click", () => {
      fcIndex = (fcIndex - 1 + currentDeck.length) % currentDeck.length;
      renderFlashcard();
    });

    document.getElementById("fcNextBtn").addEventListener("click", () => {
      fcIndex = (fcIndex + 1) % currentDeck.length;
      renderFlashcard();
    });

    document.getElementById("fcShuffleBtn").addEventListener("click", () => {
      for (let i = currentDeck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [currentDeck[i], currentDeck[j]] = [currentDeck[j], currentDeck[i]];
      }
      fcIndex = 0;
      renderFlashcard();
      showToast("🔀 Đã trộn ngẫu nhiên bộ thẻ!");
    });
  }

  // ---------- MATRICES & FOLK DICTIONARY ----------
  function renderMatrices(query = "") {
    const container = document.getElementById("matricesContainer");
    const q = query.trim().toLowerCase();
    const sets = getAllSets();
    let html = "";

    sets.forEach((s) => {
      if (!s.extraTable) return;
      const filteredRows = s.extraTable.rows.filter((row) =>
        !q || row.join(" ").toLowerCase().includes(q)
      );
      if (!filteredRows.length) return;

      html += `
        <div class="matrix-card">
          <h3>✦ ${formatBold(s.extraTable.title)}</h3>
          ${renderTableHTML({ headers: s.extraTable.headers, rows: filteredRows })}
        </div>`;
    });

    if (!html) {
      html = `<div class="matrix-card" style="text-align:center;">Không có dòng nào khớp với từ khóa "${formatBold(query)}".</div>`;
    }
    container.innerHTML = html;
  }

  function initMatrices() {
    renderMatrices("");
    document.getElementById("matrixSearch").addEventListener("input", (e) => {
      renderMatrices(e.target.value);
    });
  }

  // ---------- UPLOAD NEW FILES (PDF / TXT / MD / JSON) + SMART PARSER ----------
  async function extractTextFromPDF(file) {
    if (!window.pdfjsLib) {
      throw new Error("Thư viện PDF.js chưa tải xong (cần kết nối mạng). Bạn có thể copy chữ hoặc dùng file TXT/MD/JSON.");
    }
    window.pdfjsLib.GlobalWorkerOptions.workerSrc =
      "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";

    const arrayBuffer = await file.arrayBuffer();
    const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = "";
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      const strings = content.items.map((it) => it.str);
      fullText += strings.join(" ") + "\n\n";
    }
    return fullText.trim();
  }

  function smartParseQuestions(rawText, topicVal, topicLabel) {
    const cleaned = rawText.replace(/\r\n/g, "\n").trim();
    if (!cleaned) return [];

    // Try splitting by "Câu 1", "Câu 2", "Bài 1", "Question 1"
    const regex = /(?:^|\n)\s*((?:Câu|Bài|Question)\s*\d+[\s.:–-]*[^\n]*)/gi;
    const matches = [...cleaned.matchAll(regex)];

    if (matches.length >= 1) {
      const questions = [];
      for (let i = 0; i < matches.length; i++) {
        const start = matches[i].index;
        const end = i + 1 < matches.length ? matches[i + 1].index : cleaned.length;
        const block = cleaned.slice(start, end).trim();
        const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
        const headingLine = lines[0] || `Câu ${i + 1}`;
        const rest = lines.slice(1).join("\n");

        // Split prompt vs answer vs trap if markers exist
        let prompt = headingLine;
        let answerLines = [];
        let trapLines = [];

        const ansSplit = rest.split(/(?:^|\n)\s*(?:Đáp án|Hướng dẫn chấm|Trả lời|Lời giải)\s*[:.-]?/i);
        if (ansSplit.length > 1) {
          prompt = (headingLine + "\n" + ansSplit[0]).trim();
          const ansPart = ansSplit.slice(1).join("\n");
          const trapSplit = ansPart.split(/(?:^|\n)\s*(?:Bẫy|Tử huyệt|Lưu ý|Cảnh báo)\s*[:.-]?/i);
          answerLines = trapSplit[0].split("\n").map((s) => s.replace(/^[-•*]\s*/, "").trim()).filter(Boolean);
          if (trapSplit.length > 1) {
            trapLines = trapSplit.slice(1).join("\n").split("\n").map((s) => s.replace(/^[-•*]\s*/, "").trim()).filter(Boolean);
          }
        } else {
          // Put first paragraph as prompt and remaining lines as study notes/answer
          const paras = block.split(/\n{2,}/);
          prompt = paras[0].trim();
          answerLines = paras.slice(1).join("\n").split("\n").map((s) => s.replace(/^[-•*]\s*/, "").trim()).filter(Boolean);
        }

        questions.push({
          num: i + 1,
          topic: topicVal,
          topicName: topicLabel,
          points: "Tự tải lên",
          title: headingLine.slice(0, 120),
          prompt,
          sections: answerLines.length
            ? [{ heading: "Nội dung ôn tập / Đáp án trích xuất", bullets: answerLines }]
            : [{ heading: "Ghi chú ôn tập", bullets: ["Bạn có thể dùng khung 'Luyện viết dàn ý' bên trên để tự làm bài cho câu này."] }],
          traps: trapLines
        });
      }
      return questions;
    }

    // Fallback: single comprehensive study card
    const bullets = cleaned.split("\n").map((s) => s.trim()).filter(Boolean);
    return [
      {
        num: 1,
        topic: topicVal,
        topicName: topicLabel,
        points: "Tự tải lên",
        title: bullets[0] ? bullets[0].slice(0, 110) : "Bài tập mới",
        prompt: bullets.slice(0, 3).join("\n"),
        sections: [
          {
            heading: "Toàn văn nội dung tệp tải lên",
            bullets: bullets.length > 3 ? bullets.slice(3) : bullets
          }
        ],
        traps: []
      }
    ];
  }

  function renderCustomSetsList() {
    const box = document.getElementById("customSetsList");
    if (!customSets.length) {
      box.innerHTML = `<div style="font-size:0.85rem; color:var(--text-muted); padding:8px 0;">Chưa có tập bài tập tự tải lên nào. Hãy kéo thả tệp ở cột bên trái nhé!</div>`;
      return;
    }

    box.innerHTML = customSets
      .map(
        (s, idx) => `
        <div class="custom-set-item">
          <div>
            <strong>${formatBold(s.code)}: ${formatBold(s.title)}</strong>
            <div style="font-size:0.78rem; color:var(--text-muted);">${(s.questions || []).length} câu hỏi</div>
          </div>
          <div style="display:flex; gap:6px;">
            <button class="chip" data-open-custom="${s.id}">📖 Học ngay</button>
            <button class="chip" data-del-custom="${idx}" style="color:#C93638;">✕</button>
          </div>
        </div>`
      )
      .join("");
  }

  // ---------- GITHUB REST API SYNC ----------
  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    bytes.forEach((b) => (binary += String.fromCharCode(b)));
    return btoa(binary);
  }

  function loadGithubConfig() {
    const cfg = loadJSON(STORAGE_KEYS.ghConfig, {});
    if (cfg.owner) document.getElementById("ghOwner").value = cfg.owner;
    if (cfg.repo) document.getElementById("ghRepo").value = cfg.repo;
    if (cfg.branch) document.getElementById("ghBranch").value = cfg.branch;
    if (cfg.token) document.getElementById("ghToken").value = cfg.token;

    // Auto-guess owner & repo if hosted on *.github.io/repo/
    if (!cfg.owner && location.hostname.endsWith(".github.io")) {
      const guessedOwner = location.hostname.replace(".github.io", "");
      const guessedRepo = location.pathname.split("/").filter(Boolean)[0] || "";
      if (guessedOwner) document.getElementById("ghOwner").value = guessedOwner;
      if (guessedRepo) document.getElementById("ghRepo").value = guessedRepo;
    }
  }

  function saveGithubConfig() {
    const cfg = {
      owner: document.getElementById("ghOwner").value.trim(),
      repo: document.getElementById("ghRepo").value.trim(),
      branch: document.getElementById("ghBranch").value.trim() || "main",
      token: document.getElementById("ghToken").value.trim()
    };
    saveJSON(STORAGE_KEYS.ghConfig, cfg);
    return cfg;
  }

  async function pushCustomSetsToGithub() {
    const cfg = saveGithubConfig();
    if (!cfg.owner || !cfg.repo || !cfg.token) {
      setStatus("ghStatus", "⚠️ Vui lòng nhập đủ Username, Tên Repo và GitHub Token trước khi đẩy lên nhé!", "err");
      return;
    }

    setStatus("ghStatus", "⏳ Đang kết nối GitHub & đẩy file extra-data.json...", "info");
    const apiBase = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/extra-data.json`;
    const headers = {
      Authorization: `Bearer ${cfg.token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json"
    };

    try {
      // 1. Get existing file SHA (if present)
      let sha = undefined;
      const checkRes = await fetch(`${apiBase}?ref=${encodeURIComponent(cfg.branch)}`, { headers });
      if (checkRes.ok) {
        const meta = await checkRes.json();
        sha = meta.sha;
      }

      // 2. PUT updated extra-data.json
      const jsonString = JSON.stringify(customSets, null, 2);
      const body = {
        message: `Cập nhật ${customSets.length} tập bài tập mới (${new Date().toLocaleString("vi-VN")})`,
        content: utf8ToBase64(jsonString),
        branch: cfg.branch
      };
      if (sha) body.sha = sha;

      const putRes = await fetch(apiBase, {
        method: "PUT",
        headers,
        body: JSON.stringify(body)
      });

      if (!putRes.ok) {
        const errData = await putRes.json().catch(() => ({}));
        throw new Error(errData.message || `HTTP ${putRes.status}`);
      }

      setStatus(
        "ghStatus",
        `✅ Đã đẩy thành công ${customSets.length} tập mới lên GitHub (${cfg.owner}/${cfg.repo})! GitHub Pages sẽ tự cập nhật sau ~30 giây.`,
        "ok"
      );
      showToast("🚀 Đã cập nhật thẳng lên GitHub thành công!");
    } catch (err) {
      setStatus("ghStatus", "❌ Lỗi đẩy lên GitHub: " + err.message + " (Kiểm tra lại tên Repo, Branch hoặc quyền Contents: Read & Write của Token).", "err");
    }
  }

  async function pullExtraDataFromHosting(silent = false) {
    try {
      const res = await fetch(`extra-data.json?t=${Date.now()}`);
      if (!res.ok) return;
      const remoteSets = await res.json();
      if (!Array.isArray(remoteSets) || !remoteSets.length) {
        if (!silent) setStatus("ghStatus", "ℹ️ File extra-data.json trên GitHub hiện chưa có tập mới nào.", "info");
        return;
      }
      // Merge by id without duplicating
      const map = new Map();
      remoteSets.forEach((s) => map.set(s.id, { ...s, isCustom: true }));
      customSets.forEach((s) => map.set(s.id, { ...s, isCustom: true }));
      customSets = Array.from(map.values());
      saveJSON(STORAGE_KEYS.customSets, customSets);
      refreshAllViews();
      if (!silent) {
        setStatus("ghStatus", `✅ Đã đồng bộ ${remoteSets.length} tập bài tập từ GitHub về máy!`, "ok");
        showToast("🔄 Đã cập nhật dữ liệu mới từ GitHub!");
      }
    } catch {
      if (!silent) setStatus("ghStatus", "ℹ️ Đang chạy cục bộ (file://) nên chưa fetch được extra-data.json. Khi up lên GitHub Pages sẽ tự đồng bộ!", "info");
    }
  }

  function downloadExtraDataJson() {
    const blob = new Blob([JSON.stringify(customSets, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "extra-data.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setStatus("ghStatus", "📥 Đã tải file extra-data.json! Chỉ cần kéo thả file này đè vào repo GitHub là xong.", "ok");
  }

  function initUploadStudio() {
    loadGithubConfig();
    renderCustomSetsList();

    const dropzone = document.getElementById("fileDropzone");
    const fileInput = document.getElementById("fileInput");

    const handleFile = async (file) => {
      if (!file) return;
      const nameNoExt = file.name.replace(/\.[^.]+$/, "");
      document.getElementById("newSetTitle").value = nameNoExt;
      if (!document.getElementById("newSetCode").value.trim()) {
        document.getElementById("newSetCode").value = "Tập " + (getAllSets().length + 1);
      }

      setStatus("parseStatus", `⏳ Đang đọc tệp "${file.name}"...`, "info");

      try {
        if (file.name.toLowerCase().endsWith(".json")) {
          const text = await file.text();
          const parsed = JSON.parse(text);
          const arr = Array.isArray(parsed) ? parsed : [parsed];
          arr.forEach((s) => {
            if (!s.id) s.id = "custom-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6);
            s.isCustom = true;
            customSets.push(s);
          });
          saveJSON(STORAGE_KEYS.customSets, customSets);
          refreshAllViews();
          setStatus("parseStatus", `✅ Đã nhập trực tiếp ${arr.length} bộ đề từ JSON vào Kho Đề!`, "ok");
          showToast("✨ Đã nhập bộ đề JSON thành công!");
          return;
        }

        let extracted = "";
        if (file.name.toLowerCase().endsWith(".pdf")) {
          extracted = await extractTextFromPDF(file);
        } else {
          extracted = await file.text();
        }

        document.getElementById("newRawContent").value = extracted;
        setStatus("parseStatus", `✅ Đọc xong "${file.name}" (${extracted.length.toLocaleString()} ký tự). Kiểm tra lại rồi bấm "Lưu & Mở Làm Bài Ngay"!`, "ok");
      } catch (err) {
        setStatus("parseStatus", "❌ Không đọc được tệp: " + err.message, "err");
      }
    };

    dropzone.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", (e) => handleFile(e.target.files[0]));

    dropzone.addEventListener("dragover", (e) => {
      e.preventDefault();
      dropzone.classList.add("dragover");
    });
    dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
    dropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      dropzone.classList.remove("dragover");
      handleFile(e.dataTransfer.files[0]);
    });

    document.getElementById("saveCustomSetBtn").addEventListener("click", () => {
      const code = document.getElementById("newSetCode").value.trim() || `Tập ${getAllSets().length + 1}`;
      const title = document.getElementById("newSetTitle").value.trim() || "Bài tập mới tải lên";
      const topicSelect = document.getElementById("newSetTopic");
      const topicVal = topicSelect.value;
      const topicLabel = topicSelect.options[topicSelect.selectedIndex].text;
      const raw = document.getElementById("newRawContent").value.trim();

      if (!raw) {
        setStatus("parseStatus", "⚠️ Bạn chưa tải tệp hoặc dán nội dung bài tập vào ô bên trên!", "err");
        return;
      }

      const questions = smartParseQuestions(raw, topicVal, topicLabel);
      const newSet = {
        id: "custom-" + Date.now(),
        code,
        title,
        subtitle: `Tải lên lúc ${new Date().toLocaleString("vi-VN")}`,
        intro: `Tập bài tập tự tải lên (${questions.length} câu). Bạn có thể học, viết nháp ngay hoặc bấm đẩy lên GitHub để đồng bộ mọi thiết bị.`,
        isCustom: true,
        questions
      };

      customSets.push(newSet);
      saveJSON(STORAGE_KEYS.customSets, customSets);
      refreshAllViews();

      // Switch straight to the newly uploaded set so user can study immediately!
      activeSetFilter = newSet.id;
      activeTopicFilter = "all";
      renderSetChips();
      renderStudyList();
      switchTab("study");
      showToast(`✨ Đã tạo ${code} (${questions.length} câu) — vào làm bài luôn!`);
    });

    document.getElementById("clearUploadFormBtn").addEventListener("click", () => {
      document.getElementById("newSetCode").value = "";
      document.getElementById("newSetTitle").value = "";
      document.getElementById("newRawContent").value = "";
      document.getElementById("parseStatus").className = "status-banner";
    });

    document.getElementById("customSetsList").addEventListener("click", (e) => {
      const openId = e.target.dataset.openCustom;
      const delIdx = e.target.dataset.delCustom;
      if (openId) {
        activeSetFilter = openId;
        renderSetChips();
        renderStudyList();
        switchTab("study");
      } else if (delIdx !== undefined) {
        customSets.splice(parseInt(delIdx, 10), 1);
        saveJSON(STORAGE_KEYS.customSets, customSets);
        refreshAllViews();
        showToast("🗑️ Đã xóa tập bài tập khỏi danh sách.");
      }
    });

    document.getElementById("pushGithubBtn").addEventListener("click", pushCustomSetsToGithub);
    document.getElementById("pullGithubBtn").addEventListener("click", () => pullExtraDataFromHosting(false));
    document.getElementById("downloadExtraJsonBtn").addEventListener("click", downloadExtraDataJson);
  }

  function refreshAllViews() {
    updateStats();
    renderSetChips();
    renderStudyList();
    renderCustomSetsList();
    renderMatrices(document.getElementById("matrixSearch")?.value || "");
    if (activeDeckName === "essays") loadDeck("essays");
  }

  // ---------- BOOT ----------
  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initTabs();
    initStudyInteractions();
    initTimer();
    initFlashcards();
    initMatrices();
    initUploadStudio();
    refreshAllViews();
    pullExtraDataFromHosting(true);
  });
})();

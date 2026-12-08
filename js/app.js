(function () {
  "use strict";

  const STORAGE_KEY = "petualanganPintar.history.v1";
  const categories = {
    letters: { name: "Huruf & bunyi awal", icon: "🔤" },
    numbers: { name: "Berhitung & angka", icon: "🔢" },
    colors: { name: "Warna & bentuk", icon: "🎨" },
    patterns: { name: "Logika & pola", icon: "🧩" }
  };
  const questionBank = [
    { id: "letter-apple", category: "letters", kind: "letter", instruction: "Lihat gambar ini. Huruf apa yang ada di awal kata apel?", item: "Apel", emoji: "🍎", answer: "A", options: ["A", "B", "M"] },
    { id: "letter-fish", category: "letters", kind: "letter", instruction: "Ikan dimulai dengan bunyi huruf apa?", item: "Ikan", emoji: "🐟", answer: "I", options: ["I", "A", "S"] },
    { id: "letter-cat", category: "letters", kind: "letter", instruction: "Kucing dimulai dengan bunyi huruf apa?", item: "Kucing", emoji: "🐱", answer: "K", options: ["K", "B", "C"] },
    { id: "count-balls", category: "numbers", kind: "count", instruction: "Ayo hitung bolanya. Ada berapa?", emoji: "⚽", count: 3, answer: "3", options: ["2", "3", "4"] },
    { id: "count-stars", category: "numbers", kind: "count", instruction: "Hitung bintang-bintang ini. Ada berapa?", emoji: "⭐", count: 5, answer: "5", options: ["4", "5", "6"] },
    { id: "count-ducks", category: "numbers", kind: "count", instruction: "Ayo hitung bebeknya. Ada berapa?", emoji: "🦆", count: 10, answer: "10", options: ["9", "10", "8"] },
    { id: "color-red", category: "colors", kind: "color", instruction: "Pilih bentuk yang berwarna merah.", answer: "Merah", options: ["Biru", "Merah", "Kuning"] },
    { id: "shape-triangle", category: "colors", kind: "shapeChoice", instruction: "Temukan bentuk segitiga.", answer: "Segitiga", options: ["Lingkaran", "Segitiga", "Persegi"] },
    { id: "shape-square", category: "colors", kind: "shapeChoice", instruction: "Temukan bentuk bintang.", answer: "Bintang", options: ["Persegi", "Lingkaran", "Bintang"] },
    { id: "pattern-color", category: "patterns", kind: "patternColor", instruction: "Lihat polanya. Warna apa yang berikutnya?", answer: "Biru", options: ["Biru", "Merah", "Kuning"] },
    { id: "pattern-fruit", category: "patterns", kind: "patternEmoji", instruction: "Apel, pisang, apel, ... Buah apa yang berikutnya?", answer: "Pisang", options: ["Apel", "Pisang", "Jeruk"] },
    { id: "pattern-shape", category: "patterns", kind: "patternShape", instruction: "Lingkaran, segitiga, lingkaran, ... Bentuk apa yang berikutnya?", answer: "Segitiga", options: ["Persegi", "Segitiga", "Lingkaran"] }
  ];
  const elements = {
    welcome: document.getElementById("welcome-screen"),
    game: document.getElementById("game-screen"),
    result: document.getElementById("result-screen"),
    dashboard: document.getElementById("dashboard-screen"),
    childName: document.getElementById("child-name"),
    start: document.getElementById("start-game"),
    counter: document.getElementById("question-counter"),
    progress: document.getElementById("progress-track"),
    progressFill: document.getElementById("progress-fill"),
    category: document.getElementById("category-pill"),
    title: document.getElementById("question-title"),
    prompt: document.getElementById("question-prompt"),
    visual: document.getElementById("question-visual"),
    options: document.getElementById("answer-options"),
    feedback: document.getElementById("feedback"),
    next: document.getElementById("next-question"),
    gate: document.getElementById("adult-gate"),
    gateQuestion: document.getElementById("gate-question"),
    gateAnswer: document.getElementById("gate-answer"),
    gateFeedback: document.getElementById("gate-feedback"),
    historySelect: document.getElementById("history-select"),
    dashboardContent: document.getElementById("dashboard-content"),
    toast: document.getElementById("toast")
  };

  let game = null;
  let gateChallenge = null;
  let toastTimer = null;

  function showToast(message) {
    elements.toast.textContent = message;
    elements.toast.classList.remove("hidden");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      elements.toast.classList.add("hidden");
    }, 4200);
  }

  function showScreen(screen) {
    [elements.welcome, elements.game, elements.result, elements.dashboard].forEach(function (item) {
      item.classList.add("hidden");
    });
    screen.classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function getHistory() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) throw new Error("Format riwayat tidak sesuai.");
      return parsed;
    } catch (error) {
      showToast("Riwayat tidak dapat dibaca. Penyimpanan browser mungkin bermasalah.");
      console.error("Gagal membaca riwayat evaluasi:", error);
      return [];
    }
  }

  function saveSession(session) {
    const history = getHistory();
    history.unshift(session);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
      return true;
    } catch (error) {
      showToast("Hasil sesi ini belum tersimpan. Periksa ruang penyimpanan browser.");
      console.error("Gagal menyimpan riwayat evaluasi:", error);
      return false;
    }
  }

  function shuffled(items) {
    const result = items.slice();
    for (let i = result.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function startGame() {
    const mode = document.querySelector('input[name="game-mode"]:checked').value;
    const perCategory = mode === "quick" ? 2 : 3;
    const selected = [];
    Object.keys(categories).forEach(function (categoryKey) {
      const set = questionBank.filter(function (question) {
        return question.category === categoryKey;
      });
      selected.push.apply(selected, shuffled(set).slice(0, perCategory));
    });
    game = {
      name: elements.childName.value.trim(),
      mode: mode,
      questions: shuffled(selected),
      index: 0,
      answers: [],
      attempts: Object.keys(categories).reduce(function (result, key) {
        result[key] = 0;
        return result;
      }, {})
    };
    showScreen(elements.game);
    renderQuestion();
  }

  function shapeMarkup(shape, colorClass) {
    const color = colorClass || "";
    if (shape === "Bintang") return '<span class="shape-star" aria-hidden="true">★</span>';
    return '<span class="shape shape-' + shape.toLowerCase() + " " + color + '" aria-hidden="true"></span>';
  }

  function renderVisual(question) {
    if (question.kind === "letter") {
      return '<div class="letter-object"><span class="big-emoji" aria-hidden="true">' + question.emoji + '</span><span class="object-label">' + question.item + '</span></div>';
    }
    if (question.kind === "count") {
      return Array.from({ length: question.count }, function () {
        return '<span class="object-emoji" aria-hidden="true">' + question.emoji + "</span>";
      }).join("");
    }
    if (question.kind === "color") {
      return '<div class="pattern-row" aria-label="Bentuk dengan warna berbeda">' +
        '<span class="shape pattern-shape shape-circle color-blue" aria-hidden="true"></span>' +
        '<span class="shape pattern-shape shape-square color-red" aria-hidden="true"></span>' +
        '<span class="shape pattern-shape shape-triangle color-yellow" aria-hidden="true"></span></div>';
    }
    if (question.kind === "shapeChoice") {
      return '<div class="pattern-row" aria-hidden="true">' +
        shapeMarkup("Lingkaran", "color-purple") + shapeMarkup("Segitiga", "color-red") +
        shapeMarkup("Persegi", "color-blue") + shapeMarkup("Bintang", "") + "</div>";
    }
    if (question.kind === "patternColor") {
      return '<div class="pattern-row" aria-label="Merah, biru, merah, biru, merah, selanjutnya">' +
        '<span class="shape pattern-shape shape-circle color-red"></span><span class="shape pattern-shape shape-circle color-blue"></span>' +
        '<span class="shape pattern-shape shape-circle color-red"></span><span class="shape pattern-shape shape-circle color-blue"></span>' +
        '<span class="shape pattern-shape shape-circle color-red"></span><span class="pattern-shape">?</span></div>';
    }
    if (question.kind === "patternEmoji") {
      return '<div class="pattern-row" aria-label="Apel, pisang, apel, selanjutnya"><span class="pattern-object">🍎</span><span class="pattern-object">🍌</span><span class="pattern-object">🍎</span><span class="pattern-object">?</span></div>';
    }
    return '<div class="pattern-row" aria-label="Lingkaran, segitiga, lingkaran, selanjutnya">' +
      shapeMarkup("Lingkaran", "color-purple") + shapeMarkup("Segitiga", "color-red") +
      shapeMarkup("Lingkaran", "color-purple") + '<span class="pattern-shape">?</span></div>';
  }

  function colorClass(value) {
    return { Merah: "color-red", Biru: "color-blue", Kuning: "color-yellow" }[value] || "";
  }

  function renderOption(question, value) {
    if (question.kind === "color") {
      return '<span class="shape ' + colorClass(value) + '" aria-hidden="true"></span><span>' + value + "</span>";
    }
    if (question.kind === "shapeChoice") {
      return shapeMarkup(value, value === "Bintang" ? "" : "color-purple") + "<span>" + value + "</span>";
    }
    if (question.kind === "patternColor") {
      return '<span class="shape shape-circle ' + colorClass(value) + '" aria-hidden="true"></span><span>' + value + "</span>";
    }
    if (question.kind === "patternEmoji") {
      const emojis = { Apel: "🍎", Pisang: "🍌", Jeruk: "🍊" };
      return '<span class="option-symbol" aria-hidden="true">' + emojis[value] + "</span><span>" + value + "</span>";
    }
    if (question.kind === "patternShape") {
      return shapeMarkup(value, "color-purple") + "<span>" + value + "</span>";
    }
    return "<span>" + value + "</span>";
  }

  function renderQuestion() {
    const question = game.questions[game.index];
    const number = game.index + 1;
    const total = game.questions.length;
    elements.counter.textContent = "Soal " + number + " dari " + total;
    elements.progress.setAttribute("aria-valuemax", String(total));
    elements.progress.setAttribute("aria-valuenow", String(game.index));
    elements.progressFill.style.width = (game.index / total * 100) + "%";
    elements.category.textContent = categories[question.category].icon + " " + categories[question.category].name;
    elements.title.textContent = "Pilih jawaban yang tepat";
    elements.prompt.textContent = question.instruction;
    elements.visual.innerHTML = renderVisual(question);
    elements.feedback.textContent = "";
    elements.feedback.classList.remove("try-again");
    elements.next.classList.add("hidden");
    elements.next.textContent = number === total ? "Lihat hasil " : "Lanjut ";
    elements.options.replaceChildren();
    shuffled(question.options).forEach(function (value) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "answer-option";
      button.setAttribute("aria-label", value);
      button.innerHTML = renderOption(question, value);
      button.addEventListener("click", function () {
        chooseAnswer(button, value, question);
      });
      elements.options.appendChild(button);
    });
  }

  function playCelebrationSound() {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) return;
    try {
      const context = new AudioContextConstructor();
      const now = context.currentTime;
      [523.25, 659.25, 783.99].forEach(function (frequency, index) {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = "sine";
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, now + index * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.14, now + index * 0.12 + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.12 + 0.23);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(now + index * 0.12);
        oscillator.stop(now + index * 0.12 + 0.24);
      });
      window.setTimeout(function () { context.close(); }, 650);
    } catch (error) {
      console.warn("Suara perayaan tidak dapat diputar:", error);
    }
  }

  function celebrate() {
    const layer = document.getElementById("celebration-layer");
    const stars = ["⭐", "✨", "🌟", "💛", "🎉"];
    for (let i = 0; i < 13; i += 1) {
      const star = document.createElement("span");
      star.className = "celebration-star";
      star.textContent = stars[Math.floor(Math.random() * stars.length)];
      star.style.left = (5 + Math.random() * 90) + "%";
      star.style.animationDelay = (Math.random() * 0.28) + "s";
      layer.appendChild(star);
      window.setTimeout(function () { star.remove(); }, 1700);
    }
    playCelebrationSound();
  }

  function chooseAnswer(button, value, question) {
    if (button.disabled) return;
    game.attempts[question.category] += 1;
    if (value === question.answer) {
      Array.from(elements.options.children).forEach(function (option) {
        option.disabled = true;
        if (option === button) option.classList.add("is-correct");
      });
      game.answers.push({ category: question.category, correct: true });
      elements.feedback.textContent = ["Hebat! Jawabanmu benar! 🌟", "Pintar sekali! 🎉", "Yeay, tepat sekali! 💛"][Math.floor(Math.random() * 3)];
      elements.next.classList.remove("hidden");
      elements.progress.setAttribute("aria-valuenow", String(game.index + 1));
      elements.progressFill.style.width = ((game.index + 1) / game.questions.length * 100) + "%";
      celebrate();
      return;
    }
    button.disabled = true;
    button.classList.add("is-wrong");
    elements.feedback.textContent = "Yuk coba lagi! Kamu pasti bisa 💛";
    elements.feedback.classList.add("try-again");
  }

  function rating(percent) {
    if (percent >= 80) return "Sangat Baik";
    if (percent >= 50) return "Berkembang";
    return "Perlu Pendampingan";
  }

  function buildSummary(answers, attempts, questionCount) {
    return Object.keys(categories).map(function (categoryKey) {
      const correct = answers.filter(function (answer) {
        return answer.category === categoryKey && answer.correct;
      }).length;
      const categoryQuestionCount = questionCount / Object.keys(categories).length;
      const percent = Math.round(correct / categoryQuestionCount * 100);
      return {
        category: categoryKey,
        label: categories[categoryKey].name,
        icon: categories[categoryKey].icon,
        correct: correct,
        questions: categoryQuestionCount,
        attempts: attempts[categoryKey] || 0,
        percent: percent,
        rating: rating(percent)
      };
    });
  }

  function finishGame() {
    const summary = buildSummary(game.answers, game.attempts, game.questions.length);
    const totalCorrect = summary.reduce(function (total, item) { return total + item.correct; }, 0);
    const session = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      completedAt: new Date().toISOString(),
      childName: game.name,
      mode: game.mode,
      totalQuestions: game.questions.length,
      totalCorrect: totalCorrect,
      summary: summary
    };
    game.lastSession = session;
    saveSession(session);
    document.getElementById("result-title").textContent = game.name
      ? "Hebat, " + game.name + "! Kamu menyelesaikan petualangan!"
      : "Kamu sudah menyelesaikan petualangan!";
    document.getElementById("result-message").textContent = "Kamu menjawab " + totalCorrect + " dari " + game.questions.length + " soal dengan benar.";
    document.getElementById("result-summary").innerHTML = summary.map(function (item) {
      return '<article class="summary-card"><div class="summary-card-top"><span aria-hidden="true">' + item.icon + '</span><span>' + item.label +
        '</span></div><p class="summary-percent">' + item.percent + '%</p><small>' + item.correct + " dari " + item.questions + " soal terjawab benar</small></article>";
    }).join("");
    showScreen(elements.result);
  }

  function nextQuestion() {
    if (game.index + 1 >= game.questions.length) {
      finishGame();
      return;
    }
    game.index += 1;
    renderQuestion();
  }

  function repeatInstruction() {
    const text = elements.prompt.textContent;
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      showToast("Suara belum tersedia di browser ini. Instruksi tertulis tetap bisa dibaca di layar.");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "id-ID";
    utterance.rate = 0.86;
    window.speechSynthesis.speak(utterance);
  }

  function openGate() {
    gateChallenge = { a: 3, b: 4 };
    elements.gateQuestion.textContent = gateChallenge.a + " + " + gateChallenge.b + " = ?";
    elements.gateAnswer.value = "";
    elements.gateFeedback.textContent = "";
    elements.gate.classList.remove("hidden");
    window.setTimeout(function () { elements.gateAnswer.focus(); }, 0);
  }

  function closeGate() {
    elements.gate.classList.add("hidden");
  }

  function openDashboard() {
    closeGate();
    populateDashboard();
    showScreen(elements.dashboard);
  }

  function populateDashboard() {
    const history = getHistory();
    elements.historySelect.replaceChildren();
    if (history.length === 0) {
      const option = document.createElement("option");
      option.value = "";
      option.textContent = "Belum ada sesi";
      elements.historySelect.appendChild(option);
      elements.dashboardContent.innerHTML = '<div class="dashboard-empty"><div aria-hidden="true" style="font-size:2.4rem">🌱</div><strong>Belum ada hasil evaluasi.</strong><br>Mulai permainan untuk melihat ringkasan belajar di sini.</div>';
      return;
    }
    history.forEach(function (session, index) {
      const option = document.createElement("option");
      option.value = session.id;
      const date = new Date(session.completedAt);
      const name = session.childName || "Anak";
      option.textContent = name + " · " + date.toLocaleString("id-ID");
      if (index === 0) option.selected = true;
      elements.historySelect.appendChild(option);
    });
    renderDashboardSession(history[0]);
  }

  function renderDashboardSession(session) {
    const date = new Date(session.completedAt);
    const modeName = session.mode === "quick" ? "Mode cepat" : "Mode lengkap";
    const safeName = escapeHtml(session.childName || "Nama belum diisi");
    const safeMode = escapeHtml(modeName);
    const safeDate = escapeHtml(date.toLocaleString("id-ID"));
    const safeTotalCorrect = Number(session.totalCorrect) || 0;
    const safeTotalQuestions = Number(session.totalQuestions) || 0;
    elements.dashboardContent.innerHTML =
      '<div class="dashboard-session-heading"><strong>' + safeName + " · " + safeMode + '</strong><span>' +
      safeDate + " · " + safeTotalCorrect + " / " + safeTotalQuestions + " benar</span></div>" +
      '<div class="dashboard-grid">' + session.summary.map(function (item) {
        const percent = Math.max(0, Math.min(100, Number(item.percent) || 0));
        return '<article class="dashboard-card"><h2><span aria-hidden="true">' + escapeHtml(item.icon) + "</span> " + escapeHtml(item.label) +
          '</h2><div class="score-line"><strong>' + percent + '%</strong><span>' + escapeHtml(item.rating) + '</span></div><div class="score-track" role="img" aria-label="' + percent +
          '% benar"><span style="width:' + percent + '%"></span></div><p>Benar: ' + (Number(item.correct) || 0) + " dari " + (Number(item.questions) || 0) +
          " soal · Jumlah percobaan: " + (Number(item.attempts) || 0) + "</p></article>";
      }).join("") + "</div>";
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character];
    });
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function exportJson() {
    const history = getHistory();
    downloadFile("petualangan-pintar-hasil.json", JSON.stringify(history, null, 2), "application/json;charset=utf-8");
  }

  function exportCsv() {
    const history = getHistory();
    const rows = [["Nama", "Waktu", "Mode", "Kategori", "Benar", "Jumlah soal", "Percobaan", "Persentase", "Catatan"]];
    history.forEach(function (session) {
      session.summary.forEach(function (item) {
        rows.push([
          session.childName || "",
          new Date(session.completedAt).toLocaleString("id-ID"),
          session.mode === "quick" ? "Cepat" : "Lengkap",
          item.label,
          item.correct,
          item.questions,
          item.attempts,
          item.percent + "%",
          item.rating
        ]);
      });
    });
    const csv = "\uFEFF" + rows.map(function (row) {
      return row.map(function (cell) {
        return '"' + String(cell).replace(/"/g, '""') + '"';
      }).join(",");
    }).join("\r\n");
    downloadFile("petualangan-pintar-hasil.csv", csv, "text/csv;charset=utf-8");
  }

  function resetHistory() {
    if (!window.confirm("Hapus semua riwayat hasil dari browser ini? Tindakan ini tidak dapat dibatalkan.")) return;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      populateDashboard();
      showToast("Riwayat berhasil dihapus dari browser ini.");
    } catch (error) {
      showToast("Riwayat belum dapat dihapus. Periksa pengaturan browser.");
      console.error("Gagal menghapus riwayat evaluasi:", error);
    }
  }

  document.getElementById("adult-entry").addEventListener("click", openGate);
  document.getElementById("result-adult-entry").addEventListener("click", openGate);
  document.getElementById("close-gate").addEventListener("click", closeGate);
  elements.gate.addEventListener("click", function (event) {
    if (event.target === elements.gate) closeGate();
  });
  document.getElementById("gate-form").addEventListener("submit", function (event) {
    event.preventDefault();
    if (Number(elements.gateAnswer.value) === gateChallenge.a + gateChallenge.b) {
      openDashboard();
      return;
    }
    elements.gateFeedback.textContent = "Belum tepat. Coba hitung sekali lagi, ya.";
    elements.gateAnswer.select();
  });
  elements.start.addEventListener("click", startGame);
  elements.next.addEventListener("click", nextQuestion);
  document.getElementById("repeat-instruction").addEventListener("click", repeatInstruction);
  document.getElementById("exit-game").addEventListener("click", function () {
    if (window.confirm("Keluar dari permainan? Kemajuan sesi ini tidak akan disimpan.")) {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      game = null;
      showScreen(elements.welcome);
    }
  });
  document.getElementById("play-again").addEventListener("click", function () {
    game = null;
    showScreen(elements.welcome);
  });
  document.getElementById("dashboard-back").addEventListener("click", function () {
    showScreen(game && game.lastSession ? elements.result : elements.welcome);
  });
  elements.historySelect.addEventListener("change", function () {
    const session = getHistory().find(function (item) { return item.id === elements.historySelect.value; });
    if (session) renderDashboardSession(session);
  });
  document.getElementById("export-json").addEventListener("click", exportJson);
  document.getElementById("export-csv").addEventListener("click", exportCsv);
  document.getElementById("reset-data").addEventListener("click", resetHistory);
}());

// app.js — Logika utama Game Tebak-Tebakan Romantis "Seberapa Kenal Kita?"
// Kompatibel dengan struktur HTML, PWA (manifest.json + sw.js), dan AndroidIconBridge.

(() => {
  'use strict';

  const STORAGE_KEYS = {
    QUESTIONS: 'couple_quiz_questions_v1',
    BEST_SCORE: 'couple_quiz_best_score_v1',
    TIMER: 'couple_quiz_timer_enabled_v1',
    AUDIO: 'couple_quiz_audio_enabled_v1',
    AUTH: 'couple_quiz_editor_auth_v1',
    ICON_MODE: 'couple_quiz_icon_mode_v1',
    CUSTOM_ICON: 'couple_quiz_custom_icon_v1'
  };

  const DEFAULT_EDITOR_AUTH = { username: 'cinta', password: '1234' };

  const DEFAULT_QUESTIONS = [
    {
      id: 'def-1',
      category: 'Tanggal Spesial',
      type: 'mcq',
      question: 'Kapan tanggal jadian kita? (Ubah di menu Edit biar sesuai aslinya ya!)',
      answer: '14 Februari 2024',
      options: ['14 Februari 2024', '20 Januari 2024', '8 Maret 2024', '1 Mei 2024'],
      hint: 'Bulannya penuh suasana romantis dan bunga.'
    },
    {
      id: 'def-2',
      category: 'Kenangan Awal',
      type: 'mcq',
      question: 'Di mana tempat pertama kali kita ketemu atau jalan bareng?',
      answer: 'Kafe favorit kita',
      options: ['Kafe favorit kita', 'Bioskop mall', 'Taman kota', 'Stasiun / Halte'],
      hint: 'Sambil pesan minuman hangat dan ngobrol lama.'
    },
    {
      id: 'def-3',
      category: 'Favorit Pasangan',
      type: 'mcq',
      question: 'Makanan favorit pasangan saat lagi kencan berdua?',
      answer: 'Sushi / Ramen',
      options: ['Sushi / Ramen', 'Nasi goreng spesial', 'Pizza & Pasta', 'Sate & bakso'],
      hint: 'Berkuah hangat atau digulung rapi.'
    },
    {
      id: 'def-4',
      category: 'Panggilan & Lagu',
      type: 'text',
      question: 'Apa panggilan sayang favorit kita berdua?',
      answer: 'Sayang',
      options: [],
      hint: 'Satu kata paling manis yang paling sering dipanggil.'
    },
    {
      id: 'def-5',
      category: 'Panggilan & Lagu',
      type: 'mcq',
      question: 'Lagu kenangan yang paling sering mengingatkan kita satu sama lain?',
      answer: 'Lagu favorit kita di playlist',
      options: ['Lagu favorit kita di playlist', 'Lagu pop viral', 'Lagu dangdut koplo', 'Musik klasik'],
      hint: 'Selalu diputar pas lagi jalan malam bareng.'
    },
    {
      id: 'def-6',
      category: 'Kenangan Awal',
      type: 'mcq',
      question: 'Siapa yang biasanya paling duluan minta maaf kalau lagi ngambek?',
      answer: 'Yang paling sayang',
      options: ['Yang paling sayang', 'Aku duluan', 'Kamu duluan', 'Baikan diam-diam'],
      hint: 'Ujung-ujungnya nggak tahan lama-lama cuek.'
    },
    {
      id: 'def-7',
      category: 'Favorit Pasangan',
      type: 'text',
      question: 'Minuman andalan pasangan saat nongkrong atau kerja?',
      answer: 'Kopi susu',
      options: [],
      hint: 'Manis, creamy, dan sering dipesan pakai es.'
    },
    {
      id: 'def-8',
      category: 'Tanggal Spesial',
      type: 'mcq',
      question: 'Kalau ada libur panjang, destinasi impian kita berdua ke mana?',
      answer: 'Liburan ke pantai',
      options: ['Liburan ke pantai', 'Staycation santai', 'Naik ke gunung', 'Keliling kuliner kota'],
      hint: 'Ditemani suara ombak dan angin sepoi-sepoi.'
    }
  ];

  // State aplikasi
  let questions = loadQuestions();
  let bestScore = parseInt(localStorage.getItem(STORAGE_KEYS.BEST_SCORE) || '0', 10) || 0;
  let timerEnabled = localStorage.getItem(STORAGE_KEYS.TIMER) === 'true';
  let audioEnabled = localStorage.getItem(STORAGE_KEYS.AUDIO) !== 'false';
  let iconMode = localStorage.getItem(STORAGE_KEYS.ICON_MODE) || 'default';
  let customGalleryIcon = localStorage.getItem(STORAGE_KEYS.CUSTOM_ICON) || '';

  let activeDeck = [];
  let currentIndex = 0;
  let score = 0;
  let correctCount = 0;
  const maxHearts = 3;
  let hearts = maxHearts;
  let hintUsedForCurrent = false;
  let isAnswered = false;
  let lastMode = 'classic';
  let autoAdvanceTimer = null;

  let timerInterval = null;
  let timeLeft = 15;
  let deferredInstallPrompt = null;

  // Web Audio API (Musik romantis + SFX)
  let audioCtx = null;
  let bgmInterval = null;
  let bgmStep = 0;

  const ROMANTIC_CHORDS = [
    [349.23, 440.00, 523.25, 659.25],
    [293.66, 349.23, 440.00, 523.25],
    [233.08, 293.66, 349.23, 440.00],
    [261.63, 329.63, 392.00, 466.16]
  ];

  function ensureAudioContext() {
    if (!audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) audioCtx = new AudioCtx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration = 0.6, type = 'sine', volume = 0.06, delay = 0) {
    if (!audioEnabled) return;
    const ctx = ensureAudioContext();
    if (!ctx) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  function startRomanticMusic() {
    if (!audioEnabled || bgmInterval) return;
    ensureAudioContext();
    const playStep = () => {
      if (!audioEnabled) return;
      const chordIdx = Math.floor(bgmStep / 4) % ROMANTIC_CHORDS.length;
      const noteIdx = bgmStep % 4;
      const freq = ROMANTIC_CHORDS[chordIdx][noteIdx];
      playTone(freq, 1.35, 'sine', 0.032, 0);
      if (noteIdx === 0) playTone(freq / 2, 2.2, 'triangle', 0.022, 0);
      bgmStep++;
    };
    playStep();
    bgmInterval = setInterval(playStep, 680);
  }

  function stopRomanticMusic() {
    if (bgmInterval) {
      clearInterval(bgmInterval);
      bgmInterval = null;
    }
  }

  function playCorrectSound() {
    playTone(523.25, 0.35, 'triangle', 0.09, 0.0);
    playTone(659.25, 0.35, 'triangle', 0.09, 0.09);
    playTone(783.99, 0.45, 'triangle', 0.09, 0.18);
    playTone(1046.5, 0.65, 'sine', 0.08, 0.27);
  }

  function playWrongSound() {
    playTone(311.13, 0.28, 'sine', 0.08, 0.0);
    playTone(261.63, 0.42, 'sine', 0.075, 0.16);
  }

  function playWinSound() {
    [523.25, 659.25, 783.99, 659.25, 1046.5].forEach((f, i) => {
      playTone(f, 0.55, 'triangle', 0.085, i * 0.12);
    });
  }

  // Utilitas penyimpanan & UI
  function loadQuestions() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.QUESTIONS);
      if (!raw) return [...DEFAULT_QUESTIONS];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...DEFAULT_QUESTIONS];
    } catch {
      return [...DEFAULT_QUESTIONS];
    }
  }

  function saveQuestionsToStorage() {
    localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(questions));
    updateHomeStats();
  }

  function vibrateSoft(pattern = 25) {
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch {}
  }

  let toastTimer = null;
  function showToast(msg) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.remove('opacity-0', 'translate-y-2');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add('opacity-0', 'translate-y-2'), 2400);
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeText(str) {
    return String(str || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  // Navigasi layar
  function showScreen(screenId) {
    clearAutoAdvance();
    stopQuestionTimer();
    document.querySelectorAll('.screen').forEach((el) => el.classList.remove('active'));
    document.getElementById(screenId)?.classList.add('active');
    if (screenId === 'screen-home') updateHomeStats();
    refreshIcons();
  }

  function clearAutoAdvance() {
    if (autoAdvanceTimer) {
      clearTimeout(autoAdvanceTimer);
      autoAdvanceTimer = null;
    }
  }

  // Pengaturan Home, Audio, Timer & PWA
  function toggleAudioSetting() {
    audioEnabled = !audioEnabled;
    localStorage.setItem(STORAGE_KEYS.AUDIO, String(audioEnabled));
    updateAudioToggleUI();
    if (audioEnabled) {
      startRomanticMusic();
      playTone(659.25, 0.25, 'sine', 0.06, 0);
    } else {
      stopRomanticMusic();
    }
    vibrateSoft(15);
  }

  function updateAudioToggleUI() {
    const btn = document.getElementById('toggle-audio-btn');
    const knob = document.getElementById('toggle-audio-knob');
    if (btn && knob) {
      btn.classList.toggle('bg-rose-500', audioEnabled);
      btn.classList.toggle('bg-rose-200', !audioEnabled);
      knob.classList.toggle('translate-x-6', audioEnabled);
      knob.classList.toggle('translate-x-1', !audioEnabled);
      btn.setAttribute('aria-pressed', String(audioEnabled));
    }
    const gameIcon = document.getElementById('game-audio-icon');
    if (gameIcon) {
      gameIcon.setAttribute('data-lucide', audioEnabled ? 'volume-2' : 'volume-x');
      refreshIcons();
    }
  }

  function toggleTimerSetting() {
    timerEnabled = !timerEnabled;
    localStorage.setItem(STORAGE_KEYS.TIMER, String(timerEnabled));
    vibrateSoft(15);
    updateTimerToggleUI();
  }

  function updateTimerToggleUI() {
    const btn = document.getElementById('toggle-timer-btn');
    const knob = document.getElementById('toggle-timer-knob');
    if (!btn || !knob) return;
    btn.classList.toggle('bg-rose-500', timerEnabled);
    btn.classList.toggle('bg-rose-200', !timerEnabled);
    knob.classList.toggle('translate-x-6', timerEnabled);
    knob.classList.toggle('translate-x-1', !timerEnabled);
    btn.setAttribute('aria-pressed', String(timerEnabled));
  }

  function toggleHomeMenu(e) {
    if (e) e.stopPropagation();
    const dropdown = document.getElementById('home-menu-dropdown');
    const btn = document.getElementById('home-menu-btn');
    if (!dropdown) return;
    const willOpen = dropdown.classList.contains('hidden');
    dropdown.classList.toggle('hidden', !willOpen);
    if (btn) btn.setAttribute('aria-expanded', String(willOpen));
    refreshIcons();
  }

  function switchApkIcon(mode) {
    const valid = ['default', 'heart', 'neon'];
    iconMode = valid.includes(mode) ? mode : 'default';
    localStorage.setItem(STORAGE_KEYS.ICON_MODE, iconMode);
    updateIconChoiceUI();
    renderHomeHeroIcon();
    vibrateSoft(20);

    try {
      if (window.AndroidIconBridge && typeof window.AndroidIconBridge.setIcon === 'function') {
        window.AndroidIconBridge.setIcon(iconMode);
        showToast(`Ikon APK diganti ke ${iconMode.toUpperCase()}!`);
      } else {
        showToast(`Mode ikon "${iconMode}" disimpan.`);
      }
    } catch {
      showToast('Gagal menghubungi bridge ikon APK.');
    }
  }

  function openGalleryIconPicker() {
    document.getElementById('gallery-icon-input')?.click();
  }

  function handleGalleryIconSelected(event) {
    const file = event.target?.files?.[0];
    if (!file || !file.type.startsWith('image/')) {
      showToast('Pilih file gambar dari galeri ya.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');
        const size = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - size) / 2, (img.height - size) / 2, size, size, 0, 0, 256, 256);

        customGalleryIcon = canvas.toDataURL('image/png', 0.9);
        iconMode = 'gallery';
        localStorage.setItem(STORAGE_KEYS.CUSTOM_ICON, customGalleryIcon);
        localStorage.setItem(STORAGE_KEYS.ICON_MODE, 'gallery');
        updateIconChoiceUI();
        renderHomeHeroIcon();
        vibrateSoft(25);

        try {
          if (window.AndroidIconBridge && typeof window.AndroidIconBridge.setCustomIcon === 'function') {
            window.AndroidIconBridge.setCustomIcon(customGalleryIcon);
          }
        } catch {}
        showToast('Foto galeri diterapkan sebagai ikon kustom.');
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  }

  function clearGalleryIcon() {
    customGalleryIcon = '';
    localStorage.removeItem(STORAGE_KEYS.CUSTOM_ICON);
    iconMode = 'default';
    localStorage.setItem(STORAGE_KEYS.ICON_MODE, 'default');
    updateIconChoiceUI();
    renderHomeHeroIcon();
    showToast('Foto galeri dihapus.');
  }

  function renderHomeHeroIcon() {
    const hero = document.getElementById('home-hero-icon');
    if (!hero) return;
    if (iconMode === 'gallery' && customGalleryIcon) {
      hero.innerHTML = `<img src="${customGalleryIcon}" alt="Ikon Galeri" class="w-full h-full object-cover">`;
    } else {
      hero.innerHTML = `<i data-lucide="heart" class="w-10 h-10 text-white fill-white animate-pulse"></i>`;
      refreshIcons();
    }
  }

  function updateIconChoiceUI() {
    const labelMap = { default: 'Default', heart: 'Heart', neon: 'Neon', gallery: 'Galeri' };
    const statusEl = document.getElementById('icon-mode-status');
    if (statusEl) statusEl.textContent = labelMap[iconMode] || 'Default';
    document.getElementById('clear-gallery-icon-btn')?.classList.toggle('hidden', !customGalleryIcon);
    document.querySelectorAll('.icon-choice-btn').forEach((btn) => {
      const selected = btn.getAttribute('data-icon-mode') === iconMode;
      btn.className = selected
        ? 'icon-choice-btn btn-touch py-2 px-1.5 rounded-xl bg-white border-2 border-rose-500 text-[11px] font-bold text-rose-950 flex flex-col items-center gap-1 shadow-sm'
        : 'icon-choice-btn btn-touch py-2 px-1.5 rounded-xl bg-white border border-rose-200 text-[11px] font-semibold text-rose-800 flex flex-col items-center gap-1';
    });
  }

  function updateHomeStats() {
    const totalEl = document.getElementById('home-total-questions');
    const bestEl = document.getElementById('home-best-score');
    if (totalEl) totalEl.textContent = String(questions.length);
    if (bestEl) bestEl.textContent = String(bestScore);
    updateTimerToggleUI();
    updateAudioToggleUI();
    updateIconChoiceUI();
  }

  async function installPwaApp() {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
    } else {
      showToast('Gunakan menu browser "Tambahkan ke Layar Utama" di HTTPS.');
    }
  }

  function downloadOfflineHtml() {
    const blob = new Blob([document.documentElement.outerHTML], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'seberapa-kenal-kita.html';
    a.click();
    URL.revokeObjectURL(url);
  }

  // Efek latar & konfeti
  function initFloatingHearts() {
    const container = document.getElementById('bg-hearts');
    if (!container) return;
    const emojis = ['💕', '💖', '💗', '🌸', '✨'];
    for (let i = 0; i < 12; i++) {
      const span = document.createElement('span');
      span.className = 'floating-heart';
      span.textContent = emojis[i % emojis.length];
      span.style.left = `${Math.random() * 100}vw`;
      span.style.fontSize = `${14 + Math.random() * 16}px`;
      span.style.animationDuration = `${12 + Math.random() * 12}s`;
      span.style.animationDelay = `${-Math.random() * 16}s`;
      container.appendChild(span);
    }
  }

  function burstHeartConfetti() {
    const symbols = ['💖', '💕', '❤️', '💗', '✨', '🥰'];
    for (let i = 0; i < 20; i++) {
      const el = document.createElement('span');
      el.className = 'confetti-piece';
      el.textContent = symbols[i % symbols.length];
      const angle = (Math.PI * 2 * i) / 20 + (Math.random() - 0.5) * 0.3;
      const dist = 80 + Math.random() * 140;
      el.style.left = '50%';
      el.style.top = '45%';
      el.style.fontSize = `${16 + Math.random() * 14}px`;
      el.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
      el.style.setProperty('--ty', `${Math.sin(angle) * dist - 40}px`);
      el.style.setProperty('--rot', `${(Math.random() - 0.5) * 320}deg`);
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 1150);
    }
  }

  // Logika permainan
  function startGame(mode = 'classic') {
    if (questions.length === 0) {
      showToast('Tambahkan minimal 1 pertanyaan dulu ya!');
      return;
    }
    lastMode = mode;
    const shuffled = shuffle(questions);
    activeDeck = mode === 'quick' ? shuffled.slice(0, Math.min(5, shuffled.length)) : shuffled;
    currentIndex = 0;
    score = 0;
    correctCount = 0;
    hearts = maxHearts;

    vibrateSoft(20);
    if (audioEnabled) startRomanticMusic();
    showScreen('screen-game');
    renderCurrentQuestion();
  }

  function renderHearts() {
    const el = document.getElementById('game-hearts');
    if (!el) return;
    el.innerHTML = '';
    for (let i = 0; i < maxHearts; i++) {
      const icon = document.createElement('i');
      icon.setAttribute('data-lucide', 'heart');
      icon.className = i < hearts
        ? 'w-5 h-5 text-rose-500 fill-rose-500 transition-transform duration-200'
        : 'w-5 h-5 text-rose-200 transition-transform duration-200 scale-90';
      el.appendChild(icon);
    }
    refreshIcons();
  }

  function renderCurrentQuestion() {
    clearAutoAdvance();
    const q = activeDeck[currentIndex];
    isAnswered = false;
    hintUsedForCurrent = false;

    renderHearts();
    document.getElementById('game-score').textContent = String(score);
    document.getElementById('game-progress-text').textContent = `Soal ${currentIndex + 1} dari ${activeDeck.length}`;
    document.getElementById('game-progress-bar').style.width = `${(currentIndex / activeDeck.length) * 100}%`;
    document.getElementById('question-category').textContent = q.category || 'Kenangan';
    document.getElementById('question-text').textContent = q.question;

    const hintBtn = document.getElementById('hint-btn');
    document.getElementById('hint-box').classList.add('hidden');
    hintBtn.classList.toggle('hidden', !q.hint);
    hintBtn.disabled = false;
    hintBtn.classList.remove('opacity-50');

    document.getElementById('feedback-box').classList.add('hidden');
    document.getElementById('next-question-btn').classList.add('hidden');
    document.getElementById('question-card').classList.remove('shake-soft');

    const optsContainer = document.getElementById('options-container');
    const textForm = document.getElementById('text-answer-form');
    const textInput = document.getElementById('text-answer-input');

    if (q.type === 'text') {
      optsContainer.innerHTML = '';
      optsContainer.classList.add('hidden');
      textForm.classList.remove('hidden');
      textForm.classList.add('flex');
      textInput.value = '';
      textInput.disabled = false;
      setTimeout(() => textInput.focus(), 180);
    } else {
      textForm.classList.add('hidden');
      textForm.classList.remove('flex');
      optsContainer.classList.remove('hidden');
      const choices = shuffle(q.options && q.options.length >= 2 ? q.options : [q.answer, 'Belum kepikiran', 'Rahasia dong']);
      optsContainer.innerHTML = choices
        .map((opt, idx) => `
          <button type="button" data-option="${escapeHtml(opt)}" class="mcq-btn btn-touch w-full text-left px-4 py-3.5 rounded-2xl bg-white hover:bg-rose-50 border-2 border-rose-100 text-sm font-semibold text-rose-900 flex items-center gap-3">
            <span class="w-7 h-7 rounded-full bg-rose-100 text-rose-600 text-xs font-bold flex items-center justify-center shrink-0">${String.fromCharCode(65 + idx)}</span>
            <span>${escapeHtml(opt)}</span>
          </button>
        `)
        .join('');
      optsContainer.querySelectorAll('.mcq-btn').forEach((btn) => {
        btn.addEventListener('click', () => handleMcqAnswer(btn));
      });
    }

    if (timerEnabled) {
      startQuestionTimer();
    } else {
      stopQuestionTimer();
      document.getElementById('game-timer-badge').classList.add('hidden');
    }
  }

  function startQuestionTimer() {
    stopQuestionTimer();
    timeLeft = 15;
    const badge = document.getElementById('game-timer-badge');
    const text = document.getElementById('game-timer-text');
    badge.classList.remove('hidden');
    text.textContent = String(timeLeft);

    timerInterval = setInterval(() => {
      timeLeft--;
      text.textContent = String(timeLeft);
      if (timeLeft <= 0) {
        stopQuestionTimer();
        if (!isAnswered) evaluateAnswer('', true);
      }
    }, 1000);
  }

  function stopQuestionTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function useHint() {
    if (isAnswered || hintUsedForCurrent) return;
    const q = activeDeck[currentIndex];
    if (!q.hint) return;
    hintUsedForCurrent = true;
    score = Math.max(0, score - 2);
    document.getElementById('game-score').textContent = String(score);
    document.getElementById('hint-text').textContent = q.hint;
    document.getElementById('hint-box').classList.remove('hidden');
    const hintBtn = document.getElementById('hint-btn');
    hintBtn.disabled = true;
    hintBtn.classList.add('opacity-50');
    vibrateSoft(15);
  }

  function handleMcqAnswer(btn) {
    if (isAnswered) return;
    evaluateAnswer(btn.getAttribute('data-option'), false, btn);
  }

  function submitTextAnswer(e) {
    e.preventDefault();
    if (isAnswered) return;
    const val = document.getElementById('text-answer-input').value.trim();
    if (!val) {
      showToast('Tulis jawabanmu dulu ya!');
      return;
    }
    evaluateAnswer(val, false);
  }

  function evaluateAnswer(userAnswer, isTimeout = false, clickedBtn = null) {
    isAnswered = true;
    stopQuestionTimer();

    const q = activeDeck[currentIndex];
    const isCorrect = !isTimeout && normalizeText(userAnswer) === normalizeText(q.answer);
    const feedbackBox = document.getElementById('feedback-box');
    const feedbackTitle = document.getElementById('feedback-title');
    const feedbackDetail = document.getElementById('feedback-detail');
    const card = document.getElementById('question-card');

    document.querySelectorAll('.mcq-btn').forEach((btn) => {
      btn.disabled = true;
      if (normalizeText(btn.getAttribute('data-option')) === normalizeText(q.answer)) {
        btn.classList.remove('border-rose-100', 'bg-white');
        btn.classList.add('border-emerald-400', 'bg-emerald-50', 'text-emerald-900');
      }
    });
    document.getElementById('text-answer-input').disabled = true;

    feedbackBox.classList.remove('hidden', 'bg-emerald-50', 'text-emerald-900', 'border-emerald-200', 'bg-rose-50', 'text-rose-900', 'border-rose-200', 'border');

    if (isCorrect) {
      correctCount++;
      const gained = timerEnabled ? 10 + Math.floor(timeLeft / 3) : 10;
      score += gained;
      document.getElementById('game-score').textContent = String(score);
      feedbackBox.classList.add('bg-emerald-50', 'text-emerald-900', 'border', 'border-emerald-200');
      feedbackTitle.innerHTML = `<i data-lucide="check-circle-2" class="w-4 h-4 text-emerald-500"></i> Yeay, benar! (+${gained} poin)`;
      feedbackDetail.textContent = `Manis banget, kamu masih ingat: "${q.answer}" 💖`;
      burstHeartConfetti();
      playCorrectSound();
      vibrateSoft([25, 40, 25]);
    } else {
      hearts = Math.max(0, hearts - 1);
      renderHearts();
      if (clickedBtn) {
        clickedBtn.classList.remove('border-rose-100', 'bg-white');
        clickedBtn.classList.add('border-rose-400', 'bg-rose-50', 'text-rose-900');
      }
      card.classList.add('shake-soft');
      feedbackBox.classList.add('bg-rose-50', 'text-rose-900', 'border', 'border-rose-200');
      feedbackTitle.innerHTML = isTimeout
        ? `<i data-lucide="clock-alert" class="w-4 h-4 text-rose-500"></i> Yah, waktu habis!`
        : `<i data-lucide="heart-crack" class="w-4 h-4 text-rose-500"></i> Hampir tepat!`;
      feedbackDetail.textContent = `Jawaban yang benar: "${q.answer}". Lanjut ke soal berikutnya...`;
      playWrongSound();
      vibrateSoft(80);
    }

    const nextBtn = document.getElementById('next-question-btn');
    const isLast = currentIndex >= activeDeck.length - 1 || hearts === 0;
    nextBtn.querySelector('span').textContent = isLast ? 'Lihat Hasil Akhir' : 'Pertanyaan Berikutnya';
    nextBtn.classList.remove('hidden');
    refreshIcons();

    autoAdvanceTimer = setTimeout(() => nextQuestion(), 1800);
  }

  function nextQuestion() {
    clearAutoAdvance();
    if (currentIndex >= activeDeck.length - 1 || hearts === 0) {
      finishGame();
    } else {
      currentIndex++;
      renderCurrentQuestion();
    }
  }

  function finishGame() {
    clearAutoAdvance();
    stopQuestionTimer();
    document.getElementById('game-progress-bar').style.width = '100%';

    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem(STORAGE_KEYS.BEST_SCORE, String(bestScore));
    }

    const ratio = activeDeck.length > 0 ? correctCount / activeDeck.length : 0;
    let emoji = '💞';
    let title = 'Kalian Luar Biasa!';
    let message = '"Nggak masalah kalau ada yang lupa—yang paling penting kita masih sama-sama belajar mengenal satu sama lain."';

    if (ratio >= 0.85) {
      emoji = '💖';
      title = 'Soulmate Sejati!';
      message = '"Ingatan kamu tentang kita tajam banget. Terima kasih sudah menyimpan setiap detail perjalanan kita."';
      burstHeartConfetti();
      playWinSound();
    } else if (ratio >= 0.5) {
      emoji = '🥰';
      title = 'Romantis & Kompak!';
      message = '"Sudah banyak kenangan manis yang kamu ingat! Sisa yang lupa jadi alasan kencan baru minggu ini."';
      playWinSound();
    }

    document.getElementById('result-emoji-badge').textContent = emoji;
    document.getElementById('result-title').textContent = title;
    document.getElementById('result-score').textContent = String(score);
    document.getElementById('result-correct').textContent = `${correctCount}/${activeDeck.length}`;
    document.getElementById('result-best').textContent = String(bestScore);
    document.getElementById('result-message').textContent = message;
    showScreen('screen-result');
  }

  // Editor & Autentikasi
  function getEditorAuth() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.AUTH);
      if (!raw) return { ...DEFAULT_EDITOR_AUTH };
      const parsed = JSON.parse(raw);
      return parsed.username && parsed.password ? parsed : { ...DEFAULT_EDITOR_AUTH };
    } catch {
      return { ...DEFAULT_EDITOR_AUTH };
    }
  }

  function openEditor() {
    const modal = document.getElementById('login-modal');
    if (!modal) return;
    const hasCustomAuth = Boolean(localStorage.getItem(STORAGE_KEYS.AUTH));
    document.getElementById('login-username').value = '';
    document.getElementById('login-password').value = '';
    document.getElementById('login-error').classList.add('hidden');
    document.getElementById('login-hint-text')?.classList.toggle('hidden', hasCustomAuth);
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    refreshIcons();
  }

  function closeLoginModal() {
    const modal = document.getElementById('login-modal');
    modal?.classList.add('hidden');
    modal?.classList.remove('flex');
  }

  function submitEditorLogin(e) {
    e.preventDefault();
    const user = document.getElementById('login-username').value.trim();
    const pass = document.getElementById('login-password').value;
    const auth = getEditorAuth();

    if (user === auth.username && pass === auth.password) {
      closeLoginModal();
      cancelEdit();
      renderEditorList();
      showScreen('screen-editor');
      vibrateSoft(20);
    } else {
      document.getElementById('login-error').classList.remove('hidden');
      playWrongSound();
      vibrateSoft(60);
    }
  }

  function toggleEditorTypeFields() {
    const type = document.getElementById('edit-question-type')?.value;
    document.getElementById('edit-options-wrapper')?.classList.toggle('hidden', type === 'text');
  }

  function renderEditorList() {
    const list = document.getElementById('editor-questions-list');
    if (!list) return;
    document.getElementById('editor-list-count').textContent = String(questions.length);

    list.innerHTML = questions
      .map((q) => `
        <div class="p-3 rounded-2xl bg-white/90 border border-rose-100 flex items-start justify-between gap-2">
          <div class="min-w-0">
            <div class="text-[10px] font-bold uppercase tracking-wide text-rose-500">${escapeHtml(q.category)} · ${q.type === 'text' ? 'Teks' : 'Pilihan'}</div>
            <div class="text-xs font-semibold text-rose-950 leading-snug mt-0.5">${escapeHtml(q.question)}</div>
            <div class="text-[11px] text-emerald-700 mt-0.5 truncate">Jawaban: <b>${escapeHtml(q.answer)}</b></div>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button type="button" data-action="edit" data-id="${q.id}" class="btn-touch p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600" title="Edit">
              <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
            </button>
            <button type="button" data-action="delete" data-id="${q.id}" class="btn-touch p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-500" title="Hapus">
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        </div>
      `)
      .join('');

    list.querySelectorAll('button[data-action]').forEach((btn) => {
      const id = btn.getAttribute('data-id');
      if (btn.getAttribute('data-action') === 'edit') btn.addEventListener('click', () => editQuestion(id));
      if (btn.getAttribute('data-action') === 'delete') btn.addEventListener('click', () => deleteQuestion(id));
    });
    refreshIcons();
  }

  function saveCustomQuestion(e) {
    e.preventDefault();
    const id = document.getElementById('edit-question-id').value;
    const questionText = document.getElementById('edit-question-text').value.trim();
    const category = document.getElementById('edit-question-category').value;
    const type = document.getElementById('edit-question-type').value;
    const answer = document.getElementById('edit-question-answer').value.trim();
    const distractorsRaw = document.getElementById('edit-question-distractors').value.trim();
    const hint = document.getElementById('edit-question-hint').value.trim();
    if (!questionText || !answer) return;

    let options = [];
    if (type === 'mcq') {
      const distractors = distractorsRaw
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s && normalizeText(s) !== normalizeText(answer));
      options = [answer, ...distractors];
      if (options.length < 2) options.push('Lupa nih', 'Rahasia dulu', 'Coba tebak lagi');
    }

    const item = { id: id || `custom-${Date.now()}`, category, type, question: questionText, answer, options, hint };
    if (id) {
      const idx = questions.findIndex((q) => q.id === id);
      if (idx !== -1) questions[idx] = item;
      showToast('Pertanyaan diperbarui.');
    } else {
      questions.unshift(item);
      showToast('Pertanyaan ditambahkan.');
    }

    saveQuestionsToStorage();
    cancelEdit();
    renderEditorList();
  }

  function editQuestion(id) {
    const q = questions.find((item) => item.id === id);
    if (!q) return;
    document.getElementById('editor-form-title').textContent = 'Edit Pertanyaan';
    document.getElementById('cancel-edit-btn')?.classList.remove('hidden');
    document.getElementById('edit-question-id').value = q.id;
    document.getElementById('edit-question-text').value = q.question;
    document.getElementById('edit-question-category').value = q.category;
    document.getElementById('edit-question-type').value = q.type;
    document.getElementById('edit-question-answer').value = q.answer;
    document.getElementById('edit-question-hint').value = q.hint || '';
    const distractors = (q.options || []).filter((o) => normalizeText(o) !== normalizeText(q.answer));
    document.getElementById('edit-question-distractors').value = distractors.join(', ');
    toggleEditorTypeFields();
  }

  function cancelEdit() {
    document.getElementById('editor-form')?.reset();
    document.getElementById('edit-question-id').value = '';
    const title = document.getElementById('editor-form-title');
    if (title) title.textContent = 'Tambah Pertanyaan Baru';
    document.getElementById('cancel-edit-btn')?.classList.add('hidden');
    toggleEditorTypeFields();
  }

  function deleteQuestion(id) {
    if (questions.length <= 1) {
      showToast('Minimal harus tersisa 1 pertanyaan!');
      return;
    }
    questions = questions.filter((q) => q.id !== id);
    saveQuestionsToStorage();
    renderEditorList();
    showToast('Pertanyaan dihapus.');
  }

  function resetDefaultQuestions() {
    questions = [...DEFAULT_QUESTIONS];
    saveQuestionsToStorage();
    cancelEdit();
    renderEditorList();
    showToast('Daftar pertanyaan dikembalikan ke default.');
  }

  // Ekspos fungsi yang dipakai atribut HTML & registrasi event
  window.toggleHomeMenu = toggleHomeMenu;
  window.switchApkIcon = switchApkIcon;
  window.openGalleryIconPicker = openGalleryIconPicker;
  window.handleGalleryIconSelected = handleGalleryIconSelected;
  window.clearGalleryIcon = clearGalleryIcon;
  window.toggleTimerSetting = toggleTimerSetting;
  window.toggleAudioSetting = toggleAudioSetting;
  window.startGame = startGame;
  window.openEditor = openEditor;
  window.closeLoginModal = closeLoginModal;
  window.submitEditorLogin = submitEditorLogin;
  window.toggleEditorTypeFields = toggleEditorTypeFields;
  window.saveCustomQuestion = saveCustomQuestion;
  window.cancelEdit = cancelEdit;
  window.resetDefaultQuestions = resetDefaultQuestions;
  window.useHint = useHint;
  window.submitTextAnswer = submitTextAnswer;
  window.nextQuestion = nextQuestion;
  window.showScreen = showScreen;
  window.installPwaApp = installPwaApp;
  window.downloadOfflineHtml = downloadOfflineHtml;
  window.confirmExitGame = () => {
    const m = document.getElementById('exit-modal');
    m?.classList.remove('hidden');
    m?.classList.add('flex');
  };
  window.closeExitModal = () => {
    const m = document.getElementById('exit-modal');
    m?.classList.add('hidden');
    m?.classList.remove('flex');
  };
  window.exitToHome = () => {
    window.closeExitModal();
    showScreen('screen-home');
  };

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
  });

  document.addEventListener('click', (e) => {
    const dropdown = document.getElementById('home-menu-dropdown');
    const btn = document.getElementById('home-menu-btn');
    if (!dropdown || dropdown.classList.contains('hidden')) return;
    if (!dropdown.contains(e.target) && (!btn || !btn.contains(e.target))) {
      dropdown.classList.add('hidden');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    }
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  initFloatingHearts();
  updateHomeStats();
  renderHomeHeroIcon();
  updateAudioToggleUI();
  refreshIcons();
})();

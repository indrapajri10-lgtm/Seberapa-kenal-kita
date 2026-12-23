        // ============================================================
        // KONSTANTA & BANK PERTANYAAN DEFAULT
        // ============================================================
        const STORAGE_KEY_QUESTIONS = 'couple_quiz_questions_v1';
        const STORAGE_KEY_BEST_SCORE = 'couple_quiz_best_score_v1';
        const STORAGE_KEY_TIMER = 'couple_quiz_timer_enabled_v1';
        const STORAGE_KEY_AUDIO = 'couple_quiz_audio_enabled_v1';
        const STORAGE_KEY_EDITOR_AUTH = 'couple_quiz_editor_auth_v1';
        const STORAGE_KEY_ICON_MODE = 'couple_quiz_icon_mode_v1';
        const STORAGE_KEY_CUSTOM_ICON = 'couple_quiz_custom_icon_v1';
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

        // ============================================================
        // STATE APLIKASI
        // ============================================================
        let questions = loadQuestions();
        let bestScore = parseInt(localStorage.getItem(STORAGE_KEY_BEST_SCORE) || '0', 10);
        let timerEnabled = localStorage.getItem(STORAGE_KEY_TIMER) === 'true';
        let audioEnabled = localStorage.getItem(STORAGE_KEY_AUDIO) !== 'false';
        let iconMode = localStorage.getItem(STORAGE_KEY_ICON_MODE) || 'default';
        let customGalleryIcon = localStorage.getItem(STORAGE_KEY_CUSTOM_ICON) || '';

        // ============================================================
        // ENGINE MUSIK ROMANTIS & EFEK SUARA (WEB AUDIO API)
        // ============================================================
        let audioCtx = null;
        let bgmInterval = null;
        let bgmStep = 0;

        const ROMANTIC_CHORDS = [
            [349.23, 440.00, 523.25, 659.25], // Fmaj7
            [293.66, 349.23, 440.00, 523.25], // Dm7
            [233.08, 293.66, 349.23, 440.00], // Bbmaj7
            [261.63, 329.63, 392.00, 466.16]  // C7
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
                if (noteIdx === 0) {
                    playTone(freq / 2, 2.2, 'triangle', 0.022, 0);
                }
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
            if (!audioEnabled) return;
            playTone(523.25, 0.35, 'triangle', 0.09, 0.00);
            playTone(659.25, 0.35, 'triangle', 0.09, 0.09);
            playTone(783.99, 0.45, 'triangle', 0.09, 0.18);
            playTone(1046.50, 0.65, 'sine', 0.08, 0.27);
        }

        function playWrongSound() {
            if (!audioEnabled) return;
            playTone(311.13, 0.28, 'sine', 0.08, 0.00);
            playTone(261.63, 0.42, 'sine', 0.075, 0.16);
        }

        function playWinSound() {
            if (!audioEnabled) return;
            const melody = [523.25, 659.25, 783.99, 659.25, 1046.50];
            melody.forEach((f, i) => playTone(f, 0.55, 'triangle', 0.085, i * 0.12));
        }

        function toggleAudioSetting() {
            audioEnabled = !audioEnabled;
            localStorage.setItem(STORAGE_KEY_AUDIO, String(audioEnabled));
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
                if (audioEnabled) {
                    btn.classList.replace('bg-rose-200', 'bg-rose-500');
                    knob.classList.replace('translate-x-1', 'translate-x-6');
                    btn.setAttribute('aria-pressed', 'true');
                } else {
                    btn.classList.replace('bg-rose-500', 'bg-rose-200');
                    knob.classList.replace('translate-x-6', 'translate-x-1');
                    btn.setAttribute('aria-pressed', 'false');
                }
            }
            const gameIcon = document.getElementById('game-audio-icon');
            if (gameIcon) {
                gameIcon.setAttribute('data-lucide', audioEnabled ? 'volume-2' : 'volume-x');
                lucide.createIcons();
            }
        }

        // ============================================================
        // INTEGRASI GANTI IKON APK (ANDROID ICON BRIDGE)
        // ============================================================
        function toggleHomeMenu(e) {
            if (e) e.stopPropagation();
            const dropdown = document.getElementById('home-menu-dropdown');
            const btn = document.getElementById('home-menu-btn');
            if (!dropdown) return;
            const willOpen = dropdown.classList.contains('hidden');
            dropdown.classList.toggle('hidden', !willOpen);
            if (btn) btn.setAttribute('aria-expanded', String(willOpen));
            lucide.createIcons();
        }

        document.addEventListener('click', (e) => {
            const dropdown = document.getElementById('home-menu-dropdown');
            const btn = document.getElementById('home-menu-btn');
            if (!dropdown || dropdown.classList.contains('hidden')) return;
            if (!dropdown.contains(e.target) && (!btn || !btn.contains(e.target))) {
                dropdown.classList.add('hidden');
                if (btn) btn.setAttribute('aria-expanded', 'false');
            }
        });

        function switchApkIcon(mode) {
            const validModes = ['default', 'heart', 'neon'];
            iconMode = validModes.includes(mode) ? mode : 'default';
            localStorage.setItem(STORAGE_KEY_ICON_MODE, iconMode);
            updateIconChoiceUI();
            renderHomeHeroIcon();
            vibrateSoft(20);

            try {
                if (window.AndroidIconBridge && typeof window.AndroidIconBridge.setIcon === 'function') {
                    window.AndroidIconBridge.setIcon(iconMode);
                    showToast(`Ikon APK diganti ke ${iconMode.toUpperCase()}! Cek launcher.`);
                } else {
                    showToast(`Mode ikon "${iconMode}" disimpan (aktif penuh di APK Android).`);
                }
            } catch {
                showToast('Gagal menghubungi bridge ikon APK.');
            }
        }

        function openGalleryIconPicker() {
            const input = document.getElementById('gallery-icon-input');
            if (input) input.click();
        }

        function handleGalleryIconSelected(event) {
            const file = event.target && event.target.files && event.target.files[0];
            if (!file) return;
            if (!file.type.startsWith('image/')) {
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
                    const sx = (img.width - size) / 2;
                    const sy = (img.height - size) / 2;
                    ctx.drawImage(img, sx, sy, size, size, 0, 0, 256, 256);

                    const dataUrl = canvas.toDataURL('image/png', 0.9);
                    customGalleryIcon = dataUrl;
                    iconMode = 'gallery';
                    localStorage.setItem(STORAGE_KEY_CUSTOM_ICON, customGalleryIcon);
                    localStorage.setItem(STORAGE_KEY_ICON_MODE, 'gallery');

                    updateIconChoiceUI();
                    renderHomeHeroIcon();
                    vibrateSoft(25);

                    try {
                        if (window.AndroidIconBridge && typeof window.AndroidIconBridge.setCustomIcon === 'function') {
                            window.AndroidIconBridge.setCustomIcon(customGalleryIcon);
                            showToast('Foto galeri diterapkan sebagai ikon kustom!');
                        } else {
                            showToast('Foto galeri disimpan sebagai ikon kustom di aplikasi.');
                        }
                    } catch {
                        showToast('Foto galeri tersimpan di perangkat.');
                    }
                };
                img.src = reader.result;
            };
            reader.readAsDataURL(file);
            event.target.value = '';
        }

        function clearGalleryIcon() {
            customGalleryIcon = '';
            localStorage.removeItem(STORAGE_KEY_CUSTOM_ICON);
            iconMode = 'default';
            localStorage.setItem(STORAGE_KEY_ICON_MODE, 'default');
            updateIconChoiceUI();
            renderHomeHeroIcon();
            showToast('Foto galeri dihapus, kembali ke Default.');
        }

        function renderHomeHeroIcon() {
            const hero = document.getElementById('home-hero-icon');
            if (!hero) return;
            if (iconMode === 'gallery' && customGalleryIcon) {
                hero.innerHTML = `<img src="${customGalleryIcon}" alt="Ikon Galeri" class="w-full h-full object-cover">`;
            } else {
                hero.innerHTML = `<i data-lucide="heart" class="w-10 h-10 text-white fill-white animate-pulse"></i>`;
                lucide.createIcons();
            }
        }

        function updateIconChoiceUI() {
            const labelMap = { default: 'Default', heart: 'Heart', neon: 'Neon', gallery: 'Galeri' };
            const statusEl = document.getElementById('icon-mode-status');
            if (statusEl) {
                statusEl.textContent = labelMap[iconMode] || 'Default';
            }
            const clearBtn = document.getElementById('clear-gallery-icon-btn');
            if (clearBtn) {
                clearBtn.classList.toggle('hidden', !customGalleryIcon);
            }
            document.querySelectorAll('.icon-choice-btn').forEach(btn => {
                const isSelected = btn.getAttribute('data-icon-mode') === iconMode;
                btn.className = isSelected
                    ? 'icon-choice-btn btn-touch py-2 px-1.5 rounded-xl bg-white border-2 border-rose-500 text-[11px] font-bold text-rose-950 flex flex-col items-center gap-1 shadow-sm'
                    : 'icon-choice-btn btn-touch py-2 px-1.5 rounded-xl bg-white border border-rose-200 text-[11px] font-semibold text-rose-800 flex flex-col items-center gap-1';
            });
        }

        let activeDeck = [];
        let currentIndex = 0;
        let score = 0;
        let correctCount = 0;
        let hearts = 3;
        let maxHearts = 3;
        let hintUsedForCurrent = false;
        let isAnswered = false;
        let lastMode = 'classic';

        let timerInterval = null;
        let timeLeft = 15;
        let autoNextTimeout = null;
        let deferredInstallPrompt = null;

        // Tangkap event install PWA dari browser
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            deferredInstallPrompt = e;
            const pwaBtn = document.getElementById('pwa-install-btn');
            if (pwaBtn) pwaBtn.classList.remove('hidden');
        });

        window.addEventListener('appinstalled', () => {
            deferredInstallPrompt = null;
            const pwaBtn = document.getElementById('pwa-install-btn');
            if (pwaBtn) pwaBtn.classList.add('hidden');
            showToast('Aplikasi berhasil di-install ke layar utama!');
        });

        function openDownloadModal() {
            const dropdown = document.getElementById('home-menu-dropdown');
            if (dropdown) dropdown.classList.add('hidden');
            const modal = document.getElementById('download-modal');
            modal.classList.remove('hidden');
            modal.classList.add('flex');
            const pwaBtn = document.getElementById('pwa-install-btn');
            if (pwaBtn) pwaBtn.classList.toggle('hidden', !deferredInstallPrompt);
            lucide.createIcons();
            vibrateSoft(15);
        }

        function closeDownloadModal() {
            const modal = document.getElementById('download-modal');
            modal.classList.add('hidden');
            modal.classList.remove('flex');
        }

        async function triggerPwaInstall() {
            if (!deferredInstallPrompt) {
                showToast('Gunakan menu browser untuk menambahkan ke layar utama.');
                return;
            }
            deferredInstallPrompt.prompt();
            const choice = await deferredInstallPrompt.userChoice;
            if (choice && choice.outcome === 'accepted') {
                showToast('Meng-install aplikasi...');
            }
            deferredInstallPrompt = null;
            closeDownloadModal();
        }

        function downloadHtmlApp() {
            try {
                const htmlContent = '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
                const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'seberapa-kenal-kita.html';
                document.body.appendChild(a);
                a.click();
                a.remove();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
                showToast('File game offline berhasil diunduh!');
                vibrateSoft(20);
            } catch {
                showToast('Gagal mengunduh file. Coba lagi ya.');
            }
        }

        // ============================================================
        // UTILITAS STORAGE, HAPTIC, TOAST & NAVIGASI
        // ============================================================
        function loadQuestions() {
            try {
                const raw = localStorage.getItem(STORAGE_KEY_QUESTIONS);
                if (!raw) return [...DEFAULT_QUESTIONS];
                const parsed = JSON.parse(raw);
                return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...DEFAULT_QUESTIONS];
            } catch {
                return [...DEFAULT_QUESTIONS];
            }
        }

        function saveQuestionsToStorage() {
            localStorage.setItem(STORAGE_KEY_QUESTIONS, JSON.stringify(questions));
            updateHomeStats();
        }

        function vibrateSoft(pattern = 25) {
            try {
                if (navigator.vibrate) navigator.vibrate(pattern);
            } catch { /* Abaikan jika perangkat tidak mendukung */ }
        }

        let toastTimer = null;
        function showToast(msg) {
            const toast = document.getElementById('toast');
            toast.textContent = msg;
            toast.classList.remove('opacity-0', 'translate-y-2');
            if (toastTimer) clearTimeout(toastTimer);
            toastTimer = setTimeout(() => {
                toast.classList.add('opacity-0', 'translate-y-2');
            }, 2400);
        }

        function showScreen(screenId) {
            stopQuestionTimer();
            clearAutoNext();
            document.querySelectorAll('.screen').forEach(el => el.classList.remove('active'));
            document.getElementById(screenId).classList.add('active');
            if (screenId === 'screen-home') updateHomeStats();
            lucide.createIcons();
        }

        function updateHomeStats() {
            document.getElementById('home-total-questions').textContent = questions.length;
            document.getElementById('home-best-score').textContent = bestScore;
            updateTimerToggleUI();
            updateAudioToggleUI();
            updateIconChoiceUI();
        }

        function toggleTimerSetting() {
            timerEnabled = !timerEnabled;
            localStorage.setItem(STORAGE_KEY_TIMER, String(timerEnabled));
            vibrateSoft(15);
            updateTimerToggleUI();
        }

        function updateTimerToggleUI() {
            const btn = document.getElementById('toggle-timer-btn');
            const knob = document.getElementById('toggle-timer-knob');
            if (timerEnabled) {
                btn.classList.replace('bg-rose-200', 'bg-rose-500');
                knob.classList.replace('translate-x-1', 'translate-x-6');
                btn.setAttribute('aria-pressed', 'true');
            } else {
                btn.classList.replace('bg-rose-500', 'bg-rose-200');
                knob.classList.replace('translate-x-6', 'translate-x-1');
                btn.setAttribute('aria-pressed', 'false');
            }
        }

        // ============================================================
        // EFEK VISUAL: HATI MENGAMBANG & KONFETI HATI
        // ============================================================
        function initFloatingHearts() {
            const container = document.getElementById('bg-hearts');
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

        // ============================================================
        // LOGIKA PERMAINAN
        // ============================================================
        function shuffle(arr) {
            const copy = [...arr];
            for (let i = copy.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [copy[i], copy[j]] = [copy[j], copy[i]];
            }
            return copy;
        }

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
            el.innerHTML = '';
            for (let i = 0; i < maxHearts; i++) {
                const icon = document.createElement('i');
                icon.setAttribute('data-lucide', 'heart');
                icon.className = i < hearts
                    ? 'w-5 h-5 text-rose-500 fill-rose-500 transition-transform duration-200'
                    : 'w-5 h-5 text-rose-200 transition-transform duration-200 scale-90';
                el.appendChild(icon);
            }
            lucide.createIcons();
        }

        function renderCurrentQuestion() {
            clearAutoNext();
            const q = activeDeck[currentIndex];
            isAnswered = false;
            hintUsedForCurrent = false;

            renderHearts();
            document.getElementById('game-score').textContent = score;
            document.getElementById('game-progress-text').textContent = `Soal ${currentIndex + 1} dari ${activeDeck.length}`;
            const pct = ((currentIndex) / activeDeck.length) * 100;
            document.getElementById('game-progress-bar').style.width = `${pct}%`;

            document.getElementById('question-category').textContent = q.category || 'Kenangan';
            document.getElementById('question-text').textContent = q.question;

            const hintBtn = document.getElementById('hint-btn');
            const hintBox = document.getElementById('hint-box');
            hintBox.classList.add('hidden');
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
                const choices = shuffle(
                    q.options && q.options.length >= 2 ? q.options : [q.answer, 'Belum kepikiran', 'Rahasia dong']
                );
                optsContainer.innerHTML = choices.map((opt, idx) => `
                    <button type="button" data-option="${escapeHtml(opt)}" onclick="handleMcqAnswer(this)" class="mcq-btn btn-touch w-full text-left px-4 py-3.5 rounded-2xl bg-white hover:bg-rose-50 border-2 border-rose-100 text-sm font-semibold text-rose-900 flex items-center gap-3">
                        <span class="w-7 h-7 rounded-full bg-rose-100 text-rose-600 text-xs font-bold flex items-center justify-center shrink-0">${String.fromCharCode(65 + idx)}</span>
                        <span>${escapeHtml(opt)}</span>
                    </button>
                `).join('');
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
            text.textContent = timeLeft;

            timerInterval = setInterval(() => {
                timeLeft--;
                text.textContent = timeLeft;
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

        function clearAutoNext() {
            if (autoNextTimeout) {
                clearTimeout(autoNextTimeout);
                autoNextTimeout = null;
            }
        }

        function useHint() {
            if (isAnswered || hintUsedForCurrent) return;
            const q = activeDeck[currentIndex];
            if (!q.hint) return;
            hintUsedForCurrent = true;
            score = Math.max(0, score - 2);
            document.getElementById('game-score').textContent = score;
            document.getElementById('hint-text').textContent = q.hint;
            document.getElementById('hint-box').classList.remove('hidden');
            const hintBtn = document.getElementById('hint-btn');
            hintBtn.disabled = true;
            hintBtn.classList.add('opacity-50');
            vibrateSoft(15);
        }

        function handleMcqAnswer(btn) {
            if (isAnswered) return;
            const selected = btn.getAttribute('data-option');
            evaluateAnswer(selected, false, btn);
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

        function normalizeText(str) {
            return String(str || '').trim().toLowerCase().replace(/\s+/g, ' ');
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

            document.querySelectorAll('.mcq-btn').forEach(btn => {
                btn.disabled = true;
                const val = btn.getAttribute('data-option');
                if (normalizeText(val) === normalizeText(q.answer)) {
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
                document.getElementById('game-score').textContent = score;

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
                feedbackDetail.textContent = `Jawaban yang benar: "${q.answer}". Nggak apa-apa, yang penting tetap sayang!`;
                playWrongSound();
                vibrateSoft(80);
            }

            const nextBtn = document.getElementById('next-question-btn');
            const isLast = currentIndex >= activeDeck.length - 1 || hearts === 0;
            nextBtn.querySelector('span').textContent = isLast ? 'Lihat Hasil Akhir' : 'Pertanyaan Berikutnya';
            nextBtn.classList.remove('hidden');
            lucide.createIcons();

            // Otomatis lanjut ke pertanyaan berikutnya (baik benar maupun salah)
            clearAutoNext();
            autoNextTimeout = setTimeout(() => {
                nextQuestion();
            }, 1800);
        }

        function nextQuestion() {
            clearAutoNext();
            if (currentIndex >= activeDeck.length - 1 || hearts === 0) {
                finishGame();
            } else {
                currentIndex++;
                renderCurrentQuestion();
            }
        }

        function finishGame() {
            stopQuestionTimer();
            clearAutoNext();
            document.getElementById('game-progress-bar').style.width = '100%';

            if (score > bestScore) {
                bestScore = score;
                localStorage.setItem(STORAGE_KEY_BEST_SCORE, String(bestScore));
            }

            const ratio = activeDeck.length > 0 ? correctCount / activeDeck.length : 0;
            let emoji = '💞';
            let title = 'Kalian Luar Biasa!';
            let message = '';

            if (ratio >= 0.85) {
                emoji = '💖';
                title = 'Soulmate Sejati!';
                message = '"Ingatan kamu tentang kita tajam banget. Terima kasih sudah menyimpan setiap detail kecil perjalanan cinta kita dengan begitu hangat."';
                burstHeartConfetti();
                playWinSound();
            } else if (ratio >= 0.5) {
                emoji = '🥰';
                title = 'Romantis & Kompak!';
                message = '"Sudah banyak kenangan manis yang kamu ingat! Sisa yang lupa tadi jadi alasan seru buat bikin kencan baru minggu ini, kan?"';
                playWinSound();
            } else {
                emoji = '🤗';
                title = 'Saatnya Bikin Kenangan Baru!';
                message = '"Nggak masalah kalau ada yang lupa—yang paling penting bukan seberapa sempurna skornya, tapi kita masih sama-sama mau belajar mengenal satu sama lain setiap hari."';
            }

            document.getElementById('result-emoji-badge').textContent = emoji;
            document.getElementById('result-title').textContent = title;
            document.getElementById('result-score').textContent = score;
            document.getElementById('result-correct').textContent = `${correctCount}/${activeDeck.length}`;
            document.getElementById('result-best').textContent = bestScore;
            document.getElementById('result-message').textContent = message;

            showScreen('screen-result');
        }

        function confirmExitGame() {
            const modal = document.getElementById('exit-modal');
            modal.classList.remove('hidden');
            modal.classList.add('flex');
        }
        function closeExitModal() {
            const modal = document.getElementById('exit-modal');
            modal.classList.add('hidden');
            modal.classList.remove('flex');
        }
        function exitToHome() {
            closeExitModal();
            showScreen('screen-home');
        }

        // ============================================================
        // EDITOR: BUAT / EDIT / HAPUS PERTANYAAN KUSTOM
        // ============================================================
        function getEditorAuth() {
            try {
                const raw = localStorage.getItem(STORAGE_KEY_EDITOR_AUTH);
                if (!raw) return { ...DEFAULT_EDITOR_AUTH };
                const parsed = JSON.parse(raw);
                return (parsed.username && parsed.password) ? parsed : { ...DEFAULT_EDITOR_AUTH };
            } catch {
                return { ...DEFAULT_EDITOR_AUTH };
            }
        }

        function openEditor() {
            const modal = document.getElementById('login-modal');
            const hasCustomAuth = Boolean(localStorage.getItem(STORAGE_KEY_EDITOR_AUTH));
            document.getElementById('login-username').value = '';
            document.getElementById('login-password').value = '';
            document.getElementById('reg-username').value = '';
            document.getElementById('reg-password').value = '';
            document.getElementById('reg-confirm').value = '';
            document.getElementById('login-error').classList.add('hidden');
            document.getElementById('register-error').classList.add('hidden');
            document.getElementById('login-hint-text').classList.toggle('hidden', hasCustomAuth);

            switchAuthTab('login');
            modal.classList.remove('hidden');
            modal.classList.add('flex');
            lucide.createIcons();
            setTimeout(() => document.getElementById('login-username').focus(), 120);
        }

        function switchAuthTab(tab) {
            const isLogin = tab === 'login';
            const loginForm = document.getElementById('login-form');
            const registerForm = document.getElementById('register-form');
            const loginTab = document.getElementById('tab-login-btn');
            const regTab = document.getElementById('tab-register-btn');

            loginForm.classList.toggle('hidden', !isLogin);
            loginForm.classList.toggle('flex', isLogin);
            registerForm.classList.toggle('hidden', isLogin);
            registerForm.classList.toggle('flex', !isLogin);

            loginTab.className = isLogin
                ? 'py-1.5 rounded-xl text-xs font-semibold bg-white text-rose-900 shadow-sm transition'
                : 'py-1.5 rounded-xl text-xs font-semibold text-rose-600 transition';
            regTab.className = !isLogin
                ? 'py-1.5 rounded-xl text-xs font-semibold bg-white text-rose-900 shadow-sm transition'
                : 'py-1.5 rounded-xl text-xs font-semibold text-rose-600 transition';
        }

        function submitEditorRegister(e) {
            e.preventDefault();
            const username = document.getElementById('reg-username').value.trim();
            const password = document.getElementById('reg-password').value;
            const confirmPass = document.getElementById('reg-confirm').value;
            const errEl = document.getElementById('register-error');

            if (username.length < 3) {
                errEl.textContent = 'Username minimal 3 karakter!';
                errEl.classList.remove('hidden');
                return;
            }
            if (password.length < 4) {
                errEl.textContent = 'Password minimal 4 karakter!';
                errEl.classList.remove('hidden');
                return;
            }
            if (password !== confirmPass) {
                errEl.textContent = 'Konfirmasi password tidak cocok!';
                errEl.classList.remove('hidden');
                return;
            }

            localStorage.setItem(STORAGE_KEY_EDITOR_AUTH, JSON.stringify({ username, password }));
            errEl.classList.add('hidden');
            closeLoginModal();
            cancelEdit();
            renderEditorList();
            document.getElementById('cred-new-username').value = username;
            document.getElementById('cred-new-password').value = password;
            showScreen('screen-editor');
            showToast('Akun editor berhasil dibuat!');
            vibrateSoft(25);
        }

        function closeLoginModal() {
            const modal = document.getElementById('login-modal');
            modal.classList.add('hidden');
            modal.classList.remove('flex');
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
                document.getElementById('cred-new-username').value = auth.username;
                document.getElementById('cred-new-password').value = auth.password;
                showScreen('screen-editor');
                vibrateSoft(20);
            } else {
                document.getElementById('login-error').classList.remove('hidden');
                playWrongSound();
                vibrateSoft(60);
            }
        }

        function saveEditorCredentials(e) {
            e.preventDefault();
            const username = document.getElementById('cred-new-username').value.trim();
            const password = document.getElementById('cred-new-password').value;
            if (!username || !password) {
                showToast('Username dan password tidak boleh kosong!');
                return;
            }
            localStorage.setItem(STORAGE_KEY_EDITOR_AUTH, JSON.stringify({ username, password }));
            showToast('Akun editor berhasil diperbarui!');
            vibrateSoft(20);
        }

        function toggleEditorTypeFields() {
            const type = document.getElementById('edit-question-type').value;
            document.getElementById('edit-options-wrapper').classList.toggle('hidden', type === 'text');
        }

        function renderEditorList() {
            const list = document.getElementById('editor-questions-list');
            document.getElementById('editor-list-count').textContent = questions.length;

            list.innerHTML = questions.map(q => `
                <div class="p-3 rounded-2xl bg-white/90 border border-rose-100 flex items-start justify-between gap-2">
                    <div class="min-w-0">
                        <div class="text-[10px] font-bold uppercase tracking-wide text-rose-500">${escapeHtml(q.category)} · ${q.type === 'text' ? 'Teks' : 'Pilihan'}</div>
                        <div class="text-xs font-semibold text-rose-950 leading-snug mt-0.5">${escapeHtml(q.question)}</div>
                        <div class="text-[11px] text-emerald-700 mt-0.5 truncate">Jawaban: <b>${escapeHtml(q.answer)}</b></div>
                    </div>
                    <div class="flex items-center gap-1 shrink-0">
                        <button type="button" onclick="editQuestion('${q.id}')" class="btn-touch p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600" title="Edit">
                            <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                        </button>
                        <button type="button" onclick="deleteQuestion('${q.id}')" class="btn-touch p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-500" title="Hapus">
                            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                        </button>
                    </div>
                </div>
            `).join('');
            lucide.createIcons();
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
                    .map(s => s.trim())
                    .filter(s => s && normalizeText(s) !== normalizeText(answer));
                options = [answer, ...distractors];
                if (options.length < 2) {
                    options.push('Lupa nih', 'Rahasia dulu', 'Coba tebak lagi');
                }
            }

            const newItem = {
                id: id || `custom-${Date.now()}`,
                category,
                type,
                question: questionText,
                answer,
                options,
                hint
            };

            if (id) {
                const idx = questions.findIndex(q => q.id === id);
                if (idx !== -1) questions[idx] = newItem;
                showToast('Pertanyaan berhasil diperbarui!');
            } else {
                questions.unshift(newItem);
                showToast('Pertanyaan baru ditambahkan!');
            }

            saveQuestionsToStorage();
            cancelEdit();
            renderEditorList();
            vibrateSoft(20);
        }

        function editQuestion(id) {
            const q = questions.find(item => item.id === id);
            if (!q) return;

            document.getElementById('editor-form-title').textContent = 'Edit Pertanyaan';
            document.getElementById('cancel-edit-btn').classList.remove('hidden');
            document.getElementById('edit-question-id').value = q.id;
            document.getElementById('edit-question-text').value = q.question;
            document.getElementById('edit-question-category').value = q.category;
            document.getElementById('edit-question-type').value = q.type;
            document.getElementById('edit-question-answer').value = q.answer;
            document.getElementById('edit-question-hint').value = q.hint || '';

            const distractors = (q.options || []).filter(o => normalizeText(o) !== normalizeText(q.answer));
            document.getElementById('edit-question-distractors').value = distractors.join(', ');
            toggleEditorTypeFields();
            document.getElementById('editor-form').scrollIntoView({ behavior: 'smooth' });
        }

        function cancelEdit() {
            document.getElementById('editor-form').reset();
            document.getElementById('edit-question-id').value = '';
            document.getElementById('editor-form-title').textContent = 'Tambah Pertanyaan Baru';
            document.getElementById('cancel-edit-btn').classList.add('hidden');
            toggleEditorTypeFields();
        }

        function deleteQuestion(id) {
            if (questions.length <= 1) {
                showToast('Minimal harus tersisa 1 pertanyaan!');
                return;
            }
            questions = questions.filter(q => q.id !== id);
            saveQuestionsToStorage();
            renderEditorList();
            showToast('Pertanyaan dihapus');
        }

        function resetDefaultQuestions() {
            questions = [...DEFAULT_QUESTIONS];
            saveQuestionsToStorage();
            cancelEdit();
            renderEditorList();
            showToast('Daftar pertanyaan dikembalikan ke default');
        }

        function escapeHtml(str) {
            return String(str || '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        }

        // Inisialisasi saat halaman dimuat
        initFloatingHearts();
        updateHomeStats();
        renderHomeHeroIcon();
        updateAudioToggleUI();
        lucide.createIcons();
(() => {
  'use strict';

  // ==================== CONSTANTS ====================
  const APP_VERSION = '1.1.0';
  // Ubah MAINTENANCE_MODE ke true jika aplikasi sedang dalam pemeliharaan:
  const MAINTENANCE_MODE = false;
  // Tempel URL Web App Google Apps Script (/exec) di bawah ini agar data tersinkronisasi lintas perangkat:
  const GAS_WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbzwkOLv8_7K8I9dhLp4GS8KL2jEaaO_UJY8LLEmGMNABSeCQOfcOhfLZvE7GSVRAO1NXg/exec';
  const GAS_URL_STORAGE_KEY = 'smkn20_kantin_gas_url';
  const STORAGE_KEY = 'smkn20_kantin_aspirations_v1';
  const DRAFT_KEY = 'kanspira_aspirasi_draft_v2';
  const COOLDOWN_KEY = 'smkn20_kantin_cooldown_until';
  const PIN_SESSION_KEY = 'smkn20_kantin_teacher_unlocked';
  const TEACHER_PIN_KEY = 'smkn20_kantin_teacher_pin';
  const ADMIN_SESSION_KEY = 'kanspira_admin_unlocked';
  const ADMIN_PIN_KEY = 'kanspira_admin_pin';
  const DASH_MOBILE_TAB_KEY = 'kanspira_dash_mobile_tab';
  const DEVICE_ID_KEY = 'kanspira_device_id';
  const QUOTA_TIMESTAMPS_KEY = 'kanspira_quota_timestamps';
  const MAX_WEEKLY_QUOTA = 3;
  const WEEKLY_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
  const COOLDOWN_SECONDS = 30;
  const IN_PAGES_DIR = window.location.pathname.includes('/pages/');
  const rootUrl = (file) => `${IN_PAGES_DIR ? '../' : './'}${file}`;
  const pageUrl = (file) => `${IN_PAGES_DIR ? './' : './pages/'}${file}`;
  const ARCHIVE_MS = 30 * 24 * 60 * 60 * 1000;
  const MONTH_NAMES = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  const INDICATORS = [
    {
      id: 'cleanliness',
      label: 'Kebersihan & Higienitas',
      desc: 'Meja, lantai, peralatan makan, dan area stan',
      icon: '✨'
    },
    {
      id: 'price',
      label: 'Keterjangkauan Harga',
      desc: 'Sesuai uang saku pelajar',
      icon: '💸'
    },
    {
      id: 'taste',
      label: 'Cita Rasa & Variasi Menu',
      desc: 'Rasa makanan/minuman & pilihan menu',
      icon: '😋'
    },
    {
      id: 'service',
      label: 'Kecepatan Layanan & Antrean',
      desc: 'Keramahan penjual & durasi antre',
      icon: '⚡'
    }
  ];

  const EMOJIS = {
    1: { face: '😡', label: 'Sangat Kurang', short: 'Buruk' },
    2: { face: '😕', label: 'Kurang', short: 'Kurang' },
    3: { face: '😐', label: 'Cukup', short: 'Cukup' },
    4: { face: '🙂', label: 'Baik', short: 'Baik' },
    5: { face: '😍', label: 'Sangat Baik', short: 'Keren!' }
  };

  const CATEGORIES = [
    { id: 'Makanan Berat', emoji: '🍛' },
    { id: 'Jajanan / Snack', emoji: '🥟' },
    { id: 'Minuman Segar', emoji: '🧋' },
    { id: 'Makanan Sehat', emoji: '🥗' }
  ];

  const MAJORS = ['AKL', 'MP', 'BD', 'BR', 'LPS', 'ML', 'RPL'];

  const COMPLAINTS_LIST = [
    'Panas / Gerah',
    'Penuh banget',
    'Kurang kursi',
    'Tempatnya jadul',
    'Meja kotor',
    'Alat bersih-bersih kurang',
    'Antre lama',
    'Menu itu-itu aja',
    'Harga kemahalan',
    'Request menu baru'
  ];

  // ==================== STATE ====================
  let aspirations = loadAspirations();
  let currentTab = 'student';
  let currentStep = 1;
  let cooldownTimer = null;
  let pinBuffer = '';
  let deferredPrompt = null;
  let cachedDeviceId = '';
  let serverQuotaInfo = null;

  const wizardData = createEmptyWizardData();
  const feedFilters = {
    status: 'all',
    time: 'all',
    topic: 'all'
  };
  const periodFilter = {
    mode: 'active30',
    year: new Date().getFullYear(),
    month: new Date().getMonth()
  };

  function createEmptyWizardData() {
    return {
      major: '',
      categories: [],
      ratings: {
        cleanliness: 0,
        price: 0,
        taste: 0,
        service: 0
      },
      time: '',
      complaints: [],
      menuSuggestion: '',
      notes: '',
      anonymous: true,
      authorName: ''
    };
  }

  // ==================== STORAGE ====================
  function loadAspirations() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      // Bersihkan data contoh demo lama (seed-*) jika masih tersisa di browser
      const cleaned = parsed.filter((item) => item && typeof item.id === 'string' && !item.id.startsWith('seed-'));
      if (cleaned.length !== parsed.length) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
      }
      return cleaned;
    } catch {
      return [];
    }
  }

  function saveAspirations() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(aspirations));
    } catch {
      showToast('Gagal menyimpan lokal', 'error');
    }
  }

  function hasRealDraftContent(data) {
    if (!data) return false;
    return Boolean(
      (data.major && String(data.major).trim()) ||
      (Array.isArray(data.categories) && data.categories.length > 0) ||
      (data.ratings && Object.values(data.ratings).some((v) => Number(v) > 0)) ||
      (data.time && String(data.time).trim()) ||
      (Array.isArray(data.complaints) && data.complaints.length > 0) ||
      (data.menuSuggestion && String(data.menuSuggestion).trim()) ||
      (data.notes && String(data.notes).trim()) ||
      (data.authorName && String(data.authorName).trim())
    );
  }

  function saveDraft() {
    try {
      if (!hasRealDraftContent(wizardData)) {
        clearDraft();
        return;
      }
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ step: currentStep, data: wizardData }));
    } catch {
      // Ignore storage quota errors for draft
    }
  }

  function loadDraft() {
    try {
      localStorage.removeItem('smkn20_kantin_draft_v1');
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.data || !hasRealDraftContent(parsed.data)) {
        clearDraft();
        return false;
      }
      const d = parsed.data;
      wizardData.major = d.major || '';
      wizardData.categories = Array.isArray(d.categories) ? d.categories : [];
      wizardData.ratings = {
        cleanliness: Number(d.ratings?.cleanliness || 0),
        price: Number(d.ratings?.price || 0),
        taste: Number(d.ratings?.taste || 0),
        service: Number(d.ratings?.service || 0)
      };
      wizardData.time = d.time || '';
      wizardData.complaints = Array.isArray(d.complaints) ? d.complaints : [];
      wizardData.menuSuggestion = d.menuSuggestion || '';
      wizardData.notes = d.notes || '';
      wizardData.anonymous = typeof d.anonymous === 'boolean' ? d.anonymous : true;
      wizardData.authorName = d.authorName || '';
      currentStep = Math.max(1, Math.min(3, Number(parsed.step || 1)));
      return true;
    } catch {
      clearDraft();
      return false;
    }
  }

  function clearDraft() {
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      // Ignore
    }
  }

  // ==================== HELPERS ====================
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getScoreStatus(score) {
    if (score >= 4.0) return { key: 'green', label: 'Baik', pillClass: 'pill-green', fillClass: 'fill-green', cardClass: 'status-green' };
    if (score >= 3.0) return { key: 'yellow', label: 'Perlu Perhatian', pillClass: 'pill-yellow', fillClass: 'fill-yellow', cardClass: 'status-yellow' };
    return { key: 'red', label: 'Prioritas Perbaikan', pillClass: 'pill-red', fillClass: 'fill-red', cardClass: 'status-red' };
  }

  function getEmojiForScore(score) {
    const rounded = Math.max(1, Math.min(5, Math.round(score || 3)));
    return EMOJIS[rounded].face;
  }

  function formatRelativeTime(timestamp) {
    const diffMs = Date.now() - timestamp;
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return 'Baru saja';
    if (diffMin < 60) return `${diffMin} menit lalu`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr} jam lalu`;
    return new Date(timestamp).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function showToast(message, type = 'default', duration = 3000) {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    container.innerHTML = '';
    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'toast-error' : type === 'success' ? 'toast-success' : ''}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, duration);
  }

  // ==================== NAVIGATION & SIDEBAR ====================
  function openSidebar() {
    const sidebar = document.getElementById('appSidebar');
    const overlay = document.getElementById('sidebarOverlay');
    const btn = document.getElementById('brandMenuBtn');
    sidebar.classList.add('open');
    sidebar.setAttribute('aria-hidden', 'false');
    overlay.classList.remove('hidden');
    btn.setAttribute('aria-expanded', 'true');
  }

  function closeSidebar() {
    const sidebar = document.getElementById('appSidebar');
    const overlay = document.getElementById('sidebarOverlay');
    const btn = document.getElementById('brandMenuBtn');
    sidebar.classList.remove('open');
    sidebar.setAttribute('aria-hidden', 'true');
    overlay.classList.add('hidden');
    btn.setAttribute('aria-expanded', 'false');
  }

  function switchTab(tab) {
    const studentView = document.getElementById('studentView');
    const teacherView = document.getElementById('teacherView');
    if (!studentView || !teacherView) return;

    currentTab = tab;
    document.querySelectorAll('[data-tab]').forEach((btn) => {
      const active = btn.dataset.tab === tab;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    studentView.classList.toggle('active', tab === 'student');
    teacherView.classList.toggle('active', tab === 'teacher');

    closeSidebar();

    const nextHash = tab === 'teacher' ? '#guru' : '';
    if (window.location.hash !== nextHash) {
      history.replaceState(null, '', window.location.pathname + window.location.search + nextHash);
    }

    if (tab === 'teacher') {
      checkTeacherAuth();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ==================== STUDENT WIZARD ====================
  function renderRatingCards() {
    const container = document.getElementById('ratingCardsContainer');
    container.innerHTML = INDICATORS.map((ind) => {
      const currentVal = wizardData.ratings[ind.id] || 0;
      const sentiment = currentVal ? EMOJIS[currentVal].label : 'Belum dinilai';
      const sentimentClass = currentVal ? `s-${currentVal}` : '';
      const emojiButtons = [1, 2, 3, 4, 5]
        .map((val) => {
          const isSelected = currentVal === val;
          return `
            <button
              type="button"
              class="emoji-btn ${isSelected ? 'selected' : ''}"
              data-indicator="${ind.id}"
              data-value="${val}"
              aria-pressed="${isSelected}"
              aria-label="${ind.label}: ${EMOJIS[val].label}"
            >
              <span class="emoji-face" aria-hidden="true">${EMOJIS[val].face}</span>
              <span class="emoji-lbl">${EMOJIS[val].short}</span>
            </button>
          `;
        })
        .join('');

      return `
        <div class="rating-card ${currentVal ? 'rated' : ''}" data-rating-card="${ind.id}">
          <div class="rating-head">
            <div class="rating-title-wrap">
              <span class="rating-icon" aria-hidden="true">${ind.icon}</span>
              <div>
                <div class="rating-title">${escapeHtml(ind.label)}</div>
                <div class="rating-desc">${escapeHtml(ind.desc)}</div>
              </div>
            </div>
            <span class="rating-sentiment ${sentimentClass}">${escapeHtml(sentiment)}</span>
          </div>
          <div class="emoji-row" role="group" aria-label="Penilaian ${escapeHtml(ind.label)}">
            ${emojiButtons}
          </div>
        </div>
      `;
    }).join('');
  }

  function updateWizardUI() {
    document.querySelectorAll('.wizard-step').forEach((el, idx) => {
      el.classList.toggle('active', idx + 1 === currentStep);
    });

    document.querySelectorAll('[data-step-indicator]').forEach((dot) => {
      const stepNum = Number(dot.dataset.stepIndicator);
      dot.classList.toggle('active', stepNum === currentStep);
      dot.classList.toggle('completed', stepNum < currentStep);
    });

    document.getElementById('line1to2').classList.toggle('active', currentStep >= 2);
    document.getElementById('line2to3').classList.toggle('active', currentStep >= 3);
    document.getElementById('progressFill').style.width = `${(currentStep / 3) * 100}%`;

    const homeBtn = document.getElementById('backHomeStepBtn');
    const prevBtn = document.getElementById('prevStepBtn');
    const nextBtn = document.getElementById('nextStepBtn');
    const submitBtn = document.getElementById('submitAspirationBtn');

    if (homeBtn) homeBtn.classList.toggle('hidden', currentStep !== 1);
    prevBtn.classList.toggle('hidden', currentStep === 1);
    nextBtn.classList.toggle('hidden', currentStep === 3);
    submitBtn.classList.toggle('hidden', currentStep !== 3);
  }

  function validateStep(step) {
    if (step === 1) {
      if (!wizardData.major) {
        showToast('Pilih jurusan dulu!', 'error');
        return false;
      }
      if (wizardData.categories.length === 0) {
        showToast('Pilih min. 1 kategori favorit!', 'error');
        return false;
      }
    }
    if (step === 2) {
      const missing = INDICATORS.find((ind) => !wizardData.ratings[ind.id]);
      if (missing) {
        showToast(`Nilai "${missing.label}" dulu!`, 'error');
        return false;
      }
    }
    if (step === 3) {
      if (!wizardData.time) {
        showToast('Pilih waktu kejadian dulu!', 'error');
        return false;
      }
    }
    return true;
  }

  function syncStep1Selections() {
    document.querySelectorAll('#majorChips .pill-chip').forEach((btn) => {
      const selected = btn.dataset.major === wizardData.major;
      btn.classList.toggle('selected', selected);
      btn.setAttribute('aria-pressed', String(selected));
    });
    document.querySelectorAll('#categoryCards .visual-card').forEach((card) => {
      const selected = wizardData.categories.includes(card.dataset.category);
      card.classList.toggle('selected', selected);
      card.setAttribute('aria-pressed', String(selected));
    });
  }

  function syncStep3Selections() {
    document.querySelectorAll('#timeChips .time-chip').forEach((btn) => {
      const selected = btn.dataset.time === wizardData.time;
      btn.classList.toggle('selected', selected);
      btn.setAttribute('aria-pressed', String(selected));
    });
    document.querySelectorAll('#complaintGroups .quick-chip').forEach((chip) => {
      const selected = wizardData.complaints.includes(chip.dataset.complaint);
      chip.classList.toggle('selected', selected);
      chip.setAttribute('aria-pressed', String(selected));
    });
    document.getElementById('menuSuggestion').value = wizardData.menuSuggestion;
    document.getElementById('notesInput').value = wizardData.notes;
    document.getElementById('anonymousToggle').checked = wizardData.anonymous;
    document.getElementById('identityWrap').classList.toggle('hidden', wizardData.anonymous);
    document.getElementById('studentName').value = wizardData.authorName;
  }

  function resetWizard() {
    clearDraft();
    Object.assign(wizardData, createEmptyWizardData());
    currentStep = 1;
    syncStep1Selections();
    renderRatingCards();
    syncStep3Selections();
    updateWizardUI();
    document.getElementById('studentSuccess').classList.add('hidden');
    document.getElementById('wizardCard').classList.remove('hidden');
  }

  // ==================== COOLDOWN ====================
  function getRemainingCooldown() {
    const until = Number(localStorage.getItem(COOLDOWN_KEY) || 0);
    const diff = Math.ceil((until - Date.now()) / 1000);
    return diff > 0 ? diff : 0;
  }

  function startCooldown() {
    const until = Date.now() + COOLDOWN_SECONDS * 1000;
    localStorage.setItem(COOLDOWN_KEY, String(until));
    refreshCooldownUI();
  }

  function refreshCooldownUI() {
    if (cooldownTimer) clearInterval(cooldownTimer);

    const submitBtn = document.getElementById('submitAspirationBtn');
    const anotherBtn = document.getElementById('sendAnotherBtn');
    if (!submitBtn && !anotherBtn) return;

    const update = () => {
      const rem = getRemainingCooldown();
      const q = getEffectiveQuota();

      if (q.remaining <= 0) {
        if (submitBtn) submitBtn.disabled = true;
        if (anotherBtn) {
          anotherBtn.disabled = true;
          anotherBtn.textContent = `Kuota Minggu Ini Habis (0/${q.limit})`;
        }
        if (cooldownTimer) {
          clearInterval(cooldownTimer);
          cooldownTimer = null;
        }
        return;
      }

      if (rem > 0) {
        if (submitBtn) submitBtn.disabled = true;
        if (anotherBtn) {
          anotherBtn.disabled = true;
          anotherBtn.textContent = `Tunggu ${rem} detik...`;
        }
      } else {
        if (submitBtn) submitBtn.disabled = false;
        if (anotherBtn) {
          anotherBtn.disabled = false;
          anotherBtn.textContent = 'Kirim Aspirasi Lagi';
        }
        if (cooldownTimer) {
          clearInterval(cooldownTimer);
          cooldownTimer = null;
        }
      }
    };

    update();
    if (getRemainingCooldown() > 0 && getEffectiveQuota().remaining > 0) {
      cooldownTimer = setInterval(update, 1000);
    }
  }

  // ==================== CLOUD SYNC (GOOGLE SHEETS) ====================
  function getGasUrl() {
    return (GAS_WEB_APP_URL || localStorage.getItem(GAS_URL_STORAGE_KEY) || '').trim();
  }

  function updateSyncBadge() {
    const badge = document.getElementById('syncStatusBadge');
    if (!badge) return;
    if (getGasUrl()) {
      badge.textContent = '☁️ Google Sheets';
      badge.classList.add('cloud-on');
    } else {
      badge.textContent = '💾 Lokal';
      badge.classList.remove('cloud-on');
    }
  }

  function openDeviceDb() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        reject(new Error('No IndexedDB'));
        return;
      }
      const req = indexedDB.open('kanspira_db', 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta');
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbGetDeviceId() {
    try {
      const db = await openDeviceDb();
      return await new Promise((resolve) => {
        const tx = db.transaction('meta', 'readonly');
        const getReq = tx.objectStore('meta').get('device_id');
        getReq.onsuccess = () => resolve(String(getReq.result || ''));
        getReq.onerror = () => resolve('');
      });
    } catch {
      return '';
    }
  }

  async function idbSetDeviceId(val) {
    try {
      const db = await openDeviceDb();
      await new Promise((resolve) => {
        const tx = db.transaction('meta', 'readwrite');
        tx.objectStore('meta').put(val, 'device_id');
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {
      // Ignore IndexedDB write errors
    }
  }

  async function getOrCreateDeviceId() {
    if (cachedDeviceId) return cachedDeviceId;
    let id = '';
    try {
      id = String(localStorage.getItem(DEVICE_ID_KEY) || '').trim();
    } catch {
      id = '';
    }
    if (!id) {
      id = await idbGetDeviceId();
    }
    if (!id) {
      id = (window.crypto && typeof window.crypto.randomUUID === 'function')
        ? `dev-${window.crypto.randomUUID()}`
        : `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    }
    cachedDeviceId = id;
    try {
      localStorage.setItem(DEVICE_ID_KEY, id);
    } catch {
      // Ignore localStorage error
    }
    await idbSetDeviceId(id);
    return id;
  }

  function getLocalQuotaInfo() {
    const cutoff = Date.now() - WEEKLY_WINDOW_MS;
    let list = [];
    try {
      const raw = JSON.parse(localStorage.getItem(QUOTA_TIMESTAMPS_KEY) || '[]');
      if (Array.isArray(raw)) {
        list = raw.map(Number).filter((ts) => Number.isFinite(ts) && ts >= cutoff);
      }
      localStorage.setItem(QUOTA_TIMESTAMPS_KEY, JSON.stringify(list));
    } catch {
      list = [];
    }
    const used = list.length;
    return {
      used,
      limit: MAX_WEEKLY_QUOTA,
      remaining: Math.max(0, MAX_WEEKLY_QUOTA - used)
    };
  }

  function recordLocalSubmissionTimestamp(ts) {
    const cutoff = Date.now() - WEEKLY_WINDOW_MS;
    let list = [];
    try {
      const raw = JSON.parse(localStorage.getItem(QUOTA_TIMESTAMPS_KEY) || '[]');
      if (Array.isArray(raw)) {
        list = raw.map(Number).filter((v) => Number.isFinite(v) && v >= cutoff);
      }
      list.push(Number(ts || Date.now()));
      localStorage.setItem(QUOTA_TIMESTAMPS_KEY, JSON.stringify(list));
    } catch {
      // Ignore storage error
    }
  }

  function getEffectiveQuota() {
    const local = getLocalQuotaInfo();
    if (!serverQuotaInfo) return local;
    const remaining = Math.min(local.remaining, Number(serverQuotaInfo.remaining ?? local.remaining));
    const used = Math.max(local.used, Number(serverQuotaInfo.used ?? local.used));
    return { used, limit: MAX_WEEKLY_QUOTA, remaining };
  }

  function renderQuotaBanner(quotaInfo) {
    const q = quotaInfo || getEffectiveQuota();
    const successQuotaEl = document.getElementById('successQuotaInfo');
    if (successQuotaEl) {
      successQuotaEl.textContent = `Sisa kuota minggu ini: ${q.remaining}/${q.limit}`;
      successQuotaEl.classList.toggle('quota-empty', q.remaining <= 0);
    }
  }

  function showQuotaExhaustedCard() {
    window.location.href = pageUrl('kuota-habis.html');
  }

  let currentAnnouncement = { active: false, text: '' };
  let pendingAnnouncementAutoShow = false;
  let isServiceClosedActive = false;
  let currentSchedule = {
    enabled: true,
    open_days: '1,2,3,4,5',
    open_time: '06:30',
    close_time: '15:00'
  };

  function formatTimeClean(val, fallback = '06:30', forDisplay = false) {
    const match = String(val || '').match(/(\d{1,2})[:.](\d{2})/);
    let hhmm = fallback;
    if (match) {
      const hh = String(Math.min(23, Math.max(0, Number(match[1])))).padStart(2, '0');
      const mm = String(Math.min(59, Math.max(0, Number(match[2])))).padStart(2, '0');
      hhmm = `${hh}:${mm}`;
    }
    return forDisplay ? hhmm.replace(':', '.') : hhmm;
  }

  function checkLocalScheduleClosed(schedule) {
    const cfg = schedule || currentSchedule;
    if (!cfg || cfg.enabled === false) return false;
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Jakarta',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).formatToParts(new Date());
      const weekdayMap = { Sun: '0', Mon: '1', Tue: '2', Wed: '3', Thu: '4', Fri: '5', Sat: '6' };
      const weekday = parts.find((p) => p.type === 'weekday')?.value || '';
      const day = weekdayMap[weekday];
      const hh = String(parts.find((p) => p.type === 'hour')?.value || '00').padStart(2, '0');
      const mm = String(parts.find((p) => p.type === 'minute')?.value || '00').padStart(2, '0');
      const currentHHmm = `${hh === '24' ? '00' : hh}:${mm}`;

      const openDays = String(cfg.open_days || '1,2,3,4,5')
        .split(',')
        .map((d) => d.trim())
        .filter(Boolean);
      const openTime = formatTimeClean(cfg.open_time, '06:30');
      const closeTime = formatTimeClean(cfg.close_time, '15:00');

      if (!openDays.includes(day)) return true;
      if (currentHHmm < openTime || currentHHmm >= closeTime) return true;
      return false;
    } catch {
      return false;
    }
  }

  function formatScheduleDaysText(openDaysStr) {
    const names = {
      '1': 'Senin',
      '2': 'Selasa',
      '3': 'Rabu',
      '4': 'Kamis',
      '5': 'Jumat',
      '6': 'Sabtu',
      '0': 'Minggu'
    };
    const raw = String(openDaysStr || '1,2,3,4,5')
      .split(',')
      .map((d) => d.trim())
      .filter((d) => names[d]);
    if (raw.length === 0) return 'hari kerja';
    if (raw.join(',') === '1,2,3,4,5') return 'Senin – Jumat';
    if (raw.join(',') === '1,2,3,4,5,6') return 'Senin – Sabtu';
    if (raw.length === 7) return 'setiap hari';
    return raw.map((d) => names[d]).join(', ');
  }

  function renderServiceClosedCard(schedule) {
    const cfg = schedule || currentSchedule;
    const titleEl = document.getElementById('serviceClosedTitle');
    const bodyEl = document.getElementById('serviceClosedBody');
    const btnEl = document.getElementById('exitAppBtn');

    if (titleEl) titleEl.textContent = 'Layanan Aspirasi Sedang Tutup';
    if (bodyEl) {
      const daysText = formatScheduleDaysText(cfg.open_days);
      const openDot = formatTimeClean(cfg.open_time, '06:30', true);
      const closeDot = formatTimeClean(cfg.close_time, '15:00', true);
      bodyEl.textContent = `Pengisian aspirasi kantin dibuka setiap ${daysText}, pukul ${openDot} – ${closeDot} WIB. Silakan kembali pada jam operasional.`;
    }
    if (btnEl) btnEl.classList.remove('hidden');
  }

  function openServiceClosedModal(schedule) {
    if (document.getElementById('serviceClosedCard')) {
      renderServiceClosedCard(schedule);
      return;
    }
    window.location.replace(pageUrl('layanan-tutup.html'));
  }

  function closeServiceClosedModal() {
    if (window.location.pathname.endsWith('layanan-tutup.html')) {
      window.location.replace(rootUrl('index.html'));
    }
  }

  function exitApplication() {
    try {
      window.close();
    } catch {
      // Ignore
    }
    try {
      navigator.app?.exitApp?.();
    } catch {
      // Ignore
    }
    try {
      window.Android?.closeApp?.();
    } catch {
      // Ignore
    }
    try {
      window.Android?.exit?.();
    } catch {
      // Ignore
    }
    setTimeout(() => {
      const titleEl = document.getElementById('serviceClosedTitle');
      const bodyEl = document.getElementById('serviceClosedBody');
      const btnEl = document.getElementById('exitAppBtn');
      if (titleEl) titleEl.textContent = 'Aplikasi Telah Ditutup';
      if (bodyEl) {
        bodyEl.textContent =
          'Silakan tutup tab atau jendela browser ini. Layanan akan dibuka kembali sesuai jadwal operasional.';
      }
      if (btnEl) btnEl.classList.add('hidden');
    }, 250);
  }

  function hashAnnouncementText(str) {
    let hash = 5381;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) + hash + str.charCodeAt(i)) | 0;
    }
    return String(hash >>> 0);
  }

  function openAnnouncementModal() {
    const modal = document.getElementById('announcementModal');
    const bodyEl = document.getElementById('announcementModalBody');
    if (!modal || !bodyEl) return;

    bodyEl.textContent =
      currentAnnouncement.active && currentAnnouncement.text
        ? currentAnnouncement.text
        : 'Belum ada pengumuman baru saat ini.';

    document.documentElement.classList.add('modal-open');
    document.body.classList.add('modal-open');
    modal.classList.remove('hidden');
    requestAnimationFrame(() => {
      modal.classList.add('show');
    });
  }

  function closeAnnouncementModal() {
    const modal = document.getElementById('announcementModal');
    if (currentAnnouncement.active && currentAnnouncement.text) {
      try {
        sessionStorage.setItem(
          `kanspira_ann_seen_${hashAnnouncementText(currentAnnouncement.text)}`,
          '1'
        );
      } catch {
        // Ignore sessionStorage error
      }
    }
    document.documentElement.classList.remove('modal-open');
    document.body.classList.remove('modal-open');
    if (!modal) return;
    modal.classList.remove('show');
    setTimeout(() => modal.classList.add('hidden'), 240);
  }

  function renderAnnouncementBanner(enabled, text) {
    const cleanText = String(text || '').trim();
    const isActive = Boolean(enabled && cleanText);
    currentAnnouncement = { active: isActive, text: cleanText };

    const headerDot = document.getElementById('headerBellDot');
    const sidebarDot = document.getElementById('sidebarBellDot');
    if (headerDot) headerDot.classList.toggle('hidden', !isActive);
    if (sidebarDot) sidebarDot.classList.toggle('hidden', !isActive);

    if (!isActive || !document.getElementById('announcementModal')) return;

    const seenKey = `kanspira_ann_seen_${hashAnnouncementText(cleanText)}`;
    if (sessionStorage.getItem(seenKey) === '1') return;

    const installModal = document.getElementById('pwaInstallModal');
    const isInstallOpen = installModal && !installModal.classList.contains('hidden');
    if (isInstallOpen) {
      pendingAnnouncementAutoShow = true;
    } else {
      openAnnouncementModal();
    }
  }

  async function syncFetchAspirations(showNotice = false) {
    const url = getGasUrl();
    updateSyncBadge();
    const pin = sessionStorage.getItem(TEACHER_PIN_KEY) || '';
    if (!url || !pin) return false;

    try {
      const json = await syncPostToCloud({ action: 'getAspirations', pin });
      if (json && json.ok && Array.isArray(json.data)) {
        aspirations = json.data;
        saveAspirations();
        renderDashboard();
        if (typeof json.announcementEnabled !== 'undefined') {
          renderAnnouncementBanner(json.announcementEnabled, json.announcementText);
        }
        if (showNotice) showToast('Data tersinkronkan ✓', 'success');
        return true;
      }
      if (json && json.unauthorized) {
        sessionStorage.removeItem(PIN_SESSION_KEY);
        sessionStorage.removeItem(TEACHER_PIN_KEY);
        checkTeacherAuth();
      }
      throw new Error(json?.error || 'Respons tidak valid');
    } catch {
      if (showNotice) showToast('Gagal sinkron, pakai cache lokal', 'error');
      return false;
    }
  }

  async function syncPostToCloud(payload) {
    const url = getGasUrl();
    if (!url) return { ok: false, skipped: true };

    try {
      const resp = await fetch(`${url}?t=${Date.now()}`, {
        method: 'POST',
        cache: 'no-store',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
      const text = await resp.text();
      if (text.trim().startsWith('<')) {
        return { ok: false, authError: true };
      }
      return JSON.parse(text);
    } catch {
      // Fallback no-cors untuk menghindari blokir redirect CORS dari script.google.com
      try {
        await fetch(url, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload)
        });
        return { ok: true, opaque: true };
      } catch {
        return { ok: false, networkError: true };
      }
    }
  }

  async function handleFormSubmit(event) {
    event.preventDefault();
    if (getRemainingCooldown() > 0) {
      showToast(`Tunggu ${getRemainingCooldown()} detik lagi!`, 'error');
      return;
    }
    const quotaCheck = getEffectiveQuota();
    if (quotaCheck.remaining <= 0) {
      renderQuotaBanner(quotaCheck);
      showQuotaExhaustedCard();
      showToast('Kuota minggu ini habis (maks. 3 aspirasi / 7 hari).', 'error', 4000);
      return;
    }
    if (!validateStep(3)) return;

    const submitBtn = document.getElementById('submitAspirationBtn');
    const prevBtnText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Mengirim... ⏳';

    const deviceId = await getOrCreateDeviceId();

    wizardData.menuSuggestion = document.getElementById('menuSuggestion').value.trim();
    wizardData.notes = document.getElementById('notesInput').value.trim();
    wizardData.anonymous = document.getElementById('anonymousToggle').checked;
    wizardData.authorName = wizardData.anonymous
      ? 'Anonim'
      : (document.getElementById('studentName').value.trim() || `Siswa ${wizardData.major}`);

    const newEntry = {
      id: `asp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      major: wizardData.major,
      categories: [...wizardData.categories],
      ratings: { ...wizardData.ratings },
      time: wizardData.time,
      complaints: [...wizardData.complaints],
      menuSuggestion: wizardData.menuSuggestion,
      notes: wizardData.notes,
      anonymous: wizardData.anonymous,
      authorName: wizardData.authorName,
      createdAt: Date.now(),
      evaluated: false,
      deviceId
    };

    const cloudRes = await syncPostToCloud({ action: 'create', deviceId, entry: newEntry });
    if (cloudRes && (cloudRes.blocked === 'service_closed' || cloudRes.blocked === 'weekend_closed')) {
      isServiceClosedActive = true;
      submitBtn.disabled = false;
      submitBtn.textContent = prevBtnText;
      openServiceClosedModal(currentSchedule);
      showToast(
        cloudRes.error || 'Layanan aspirasi sedang tutup di luar jam operasional.',
        'error',
        4500
      );
      return;
    }
    if (cloudRes && cloudRes.blocked === 'bad_words') {
      submitBtn.disabled = false;
      submitBtn.textContent = prevBtnText;
      showToast(cloudRes.error || 'Aspirasi mengandung kata yang tidak pantas, silakan perbaiki.', 'error', 4500);
      return;
    }
    if (cloudRes && (cloudRes.blocked === 'rate_limit' || cloudRes.code === 'QUOTA_EXCEEDED')) {
      serverQuotaInfo = cloudRes.quota || { used: MAX_WEEKLY_QUOTA, limit: MAX_WEEKLY_QUOTA, remaining: 0 };
      renderQuotaBanner(serverQuotaInfo);
      showQuotaExhaustedCard();
      submitBtn.disabled = false;
      submitBtn.textContent = prevBtnText;
      showToast(cloudRes.error || 'Batas pengiriman 3x dalam 7 hari telah tercapai.', 'error', 4500);
      return;
    }
    if (!cloudRes.skipped && !cloudRes.ok) {
      showToast('Tersimpan lokal, server sibuk', 'error');
    }

    aspirations.unshift(newEntry);
    saveAspirations();
    recordLocalSubmissionTimestamp(newEntry.createdAt);
    if (cloudRes && cloudRes.quota) {
      serverQuotaInfo = cloudRes.quota;
    }
    renderQuotaBanner(getEffectiveQuota());
    clearDraft();
    submitBtn.textContent = prevBtnText;
    startCooldown();

    const avg = (
      (newEntry.ratings.cleanliness +
        newEntry.ratings.price +
        newEntry.ratings.taste +
        newEntry.ratings.service) /
      4
    ).toFixed(1);

    try {
      sessionStorage.setItem(
        'kanspira_last_success',
        JSON.stringify({
          major: newEntry.major,
          authorName: newEntry.authorName,
          time: newEntry.time,
          avg,
          categories: newEntry.categories
        })
      );
    } catch {
      // Ignore sessionStorage error
    }

    window.location.href = pageUrl('aspirasi-terkirim.html');
  }

  // ==================== TEACHER PIN AUTH ====================
  function isTeacherUnlocked() {
    return (
      sessionStorage.getItem(PIN_SESSION_KEY) === '1' &&
      Boolean(sessionStorage.getItem(TEACHER_PIN_KEY))
    );
  }

  function checkTeacherAuth() {
    const unlocked = isTeacherUnlocked();
    document.getElementById('pinGate').classList.toggle('hidden', unlocked);
    document.getElementById('dashboardContent').classList.toggle('hidden', !unlocked);
    if (unlocked) {
      updateSyncBadge();
      renderDashboard();
      syncFetchAspirations(false);
    } else {
      pinBuffer = '';
      updatePinDots();
      document.getElementById('pinError').textContent = '';
    }
  }

  function updatePinDots() {
    const dots = document.querySelectorAll('#pinDots .pin-dot');
    dots.forEach((dot, idx) => {
      dot.classList.toggle('filled', idx < pinBuffer.length);
    });
  }

  async function handlePinInput(key) {
    const errorEl = document.getElementById('pinError');
    const dotsEl = document.getElementById('pinDots');
    errorEl.textContent = '';

    if (key === 'clear') {
      pinBuffer = '';
      updatePinDots();
      return;
    }
    if (key === 'back') {
      pinBuffer = pinBuffer.slice(0, -1);
      updatePinDots();
      return;
    }
    if (!/^\d$/.test(key) || pinBuffer.length >= 4) return;

    pinBuffer += key;
    updatePinDots();

    if (pinBuffer.length === 4) {
      const enteredPin = pinBuffer;
      const url = getGasUrl();
      if (!url) {
        errorEl.textContent = 'URL Google Apps Script belum dikonfigurasi.';
        pinBuffer = '';
        updatePinDots();
        return;
      }
      errorEl.textContent = 'Memverifikasi PIN... ⏳';
      const res = await syncPostToCloud({ action: 'verifyPin', role: 'teacher', pin: enteredPin });
      if (res && res.ok && res.valid) {
        sessionStorage.setItem(PIN_SESSION_KEY, '1');
        sessionStorage.setItem(TEACHER_PIN_KEY, enteredPin);
        showToast('Akses guru terbuka ✓', 'success');
        checkTeacherAuth();
      } else {
        errorEl.textContent = 'PIN salah atau server tidak merespons.';
        dotsEl.classList.remove('shake');
        void dotsEl.offsetWidth;
        dotsEl.classList.add('shake');
        setTimeout(() => {
          pinBuffer = '';
          updatePinDots();
        }, 320);
      }
    }
  }

  // ==================== PERIOD & ARCHIVE HELPERS ====================
  function getPeriodFilteredAspirations() {
    const now = Date.now();
    if (periodFilter.mode === 'active30') {
      return aspirations.filter((item) => now - Number(item.createdAt || 0) <= ARCHIVE_MS);
    }
    if (periodFilter.mode === 'month') {
      return aspirations.filter((item) => {
        const d = new Date(Number(item.createdAt || 0));
        return d.getFullYear() === periodFilter.year && d.getMonth() === periodFilter.month;
      });
    }
    return aspirations.filter((item) => {
      const d = new Date(Number(item.createdAt || 0));
      return d.getFullYear() === periodFilter.year;
    });
  }

  function getPeriodLabel() {
    if (periodFilter.mode === 'active30') return 'Aktif 30 Hari Terakhir';
    if (periodFilter.mode === 'month') return `${MONTH_NAMES[periodFilter.month]} ${periodFilter.year}`;
    return `Tahun ${periodFilter.year} (1 Tahun Penuh)`;
  }

  function populateYearOptions() {
    const yearSelect = document.getElementById('periodYearSelect');
    if (!yearSelect) return;
    const yearsSet = new Set([new Date().getFullYear()]);
    aspirations.forEach((item) => {
      const y = new Date(Number(item.createdAt || 0)).getFullYear();
      if (!Number.isNaN(y)) yearsSet.add(y);
    });
    const sorted = Array.from(yearsSet).sort((a, b) => b - a);
    yearSelect.innerHTML = sorted.map((y) => `<option value="${y}">${y}</option>`).join('');
    if (!yearsSet.has(periodFilter.year)) {
      periodFilter.year = sorted[0];
    }
    yearSelect.value = String(periodFilter.year);
  }

  function syncPeriodControlsUI() {
    const modeEl = document.getElementById('periodModeSelect');
    const yearEl = document.getElementById('periodYearSelect');
    const monthEl = document.getElementById('periodMonthSelect');
    const noteEl = document.getElementById('archiveStatusNote');
    if (!modeEl || !yearEl || !monthEl) return;

    modeEl.value = periodFilter.mode;
    yearEl.classList.toggle('hidden', periodFilter.mode === 'active30');
    monthEl.classList.toggle('hidden', periodFilter.mode !== 'month');
    monthEl.value = String(periodFilter.month);

    if (noteEl) {
      const now = Date.now();
      const activeCount = aspirations.filter((i) => now - Number(i.createdAt || 0) <= ARCHIVE_MS).length;
      const archiveCount = aspirations.length - activeCount;
      noteEl.textContent = `${activeCount} data aktif (≤ 30 hari) • ${archiveCount} data di arsip (> 30 hari). Periode aktif: ${getPeriodLabel()}.`;
    }
  }

  function renderMonthlyBarChart() {
    const chartEl = document.getElementById('monthlyBarChart');
    const yearLbl = document.getElementById('chartYearLabel');
    if (!chartEl) return;

    const targetYear = periodFilter.mode === 'active30' ? new Date().getFullYear() : periodFilter.year;
    if (yearLbl) yearLbl.textContent = String(targetYear);

    const monthBuckets = Array.from({ length: 12 }, () => ({ sum: 0, count: 0 }));
    aspirations.forEach((item) => {
      const d = new Date(Number(item.createdAt || 0));
      if (d.getFullYear() !== targetYear) return;
      const m = d.getMonth();
      const r = item.ratings || {};
      const avg = (Number(r.cleanliness || 0) + Number(r.price || 0) + Number(r.taste || 0) + Number(r.service || 0)) / 4;
      monthBuckets[m].sum += avg;
      monthBuckets[m].count += 1;
    });

    chartEl.innerHTML = monthBuckets
      .map((bucket, idx) => {
        const hasData = bucket.count > 0;
        const avg = hasData ? bucket.sum / bucket.count : 0;
        const pct = hasData ? Math.max(6, Math.round((avg / 5) * 100)) : 0;
        const fillClass = !hasData
          ? 'fill-empty'
          : avg >= 4.0
            ? 'fill-green'
            : avg >= 3.0
              ? 'fill-yellow'
              : 'fill-red';
        const isActive = periodFilter.mode === 'month' && periodFilter.year === targetYear && periodFilter.month === idx;

        return `
          <button
            type="button"
            class="mbar-col ${isActive ? 'active-month' : ''}"
            data-chart-month="${idx}"
            data-chart-year="${targetYear}"
            title="${MONTH_NAMES[idx]} ${targetYear}: ${hasData ? `${avg.toFixed(2)} / 5.0 (${bucket.count} suara)` : 'Belum ada data'}"
          >
            <span class="mbar-val">${hasData ? avg.toFixed(2) : '-'}</span>
            <span class="mbar-track">
              <span class="mbar-fill ${fillClass}" style="height: ${pct}%;"></span>
            </span>
            <span class="mbar-lbl">${MONTH_SHORT[idx]}</span>
          </button>
        `;
      })
      .join('');
  }

  // ==================== TEACHER DASHBOARD ANALYTICS ====================
  function computeAnalytics(dataset = aspirations) {
    const total = dataset.length;
    if (total === 0) {
      return null;
    }

    const sums = { cleanliness: 0, price: 0, taste: 0, service: 0 };
    const categoryCounts = {};
    CATEGORIES.forEach((c) => { categoryCounts[c.id] = 0; });

    const complaintCounts = {};
    COMPLAINTS_LIST.forEach((c) => { complaintCounts[c] = 0; });

    const timeCounts = { 'Istirahat 1': 0, 'Istirahat 2': 0, 'Jam Pulang': 0 };
    const majorCounts = {};
    MAJORS.forEach((m) => { majorCounts[m] = 0; });

    const menuMap = new Map();
    let evaluatedCount = 0;

    dataset.forEach((item) => {
      if (item.evaluated) evaluatedCount++;
      INDICATORS.forEach((ind) => {
        sums[ind.id] += Number(item.ratings?.[ind.id] || 0);
      });
      (item.categories || []).forEach((cat) => {
        categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
      });
      (item.complaints || []).forEach((comp) => {
        complaintCounts[comp] = (complaintCounts[comp] || 0) + 1;
      });
      if (item.time) {
        timeCounts[item.time] = (timeCounts[item.time] || 0) + 1;
      }
      if (item.major) {
        majorCounts[item.major] = (majorCounts[item.major] || 0) + 1;
      }
      if (item.menuSuggestion && item.menuSuggestion.trim()) {
        const raw = item.menuSuggestion.trim();
        const key = raw.toLowerCase();
        if (!menuMap.has(key)) {
          menuMap.set(key, { name: raw, count: 0 });
        }
        menuMap.get(key).count += 1;
      }
    });

    const indicatorAvgs = INDICATORS.map((ind) => ({
      ...ind,
      avg: sums[ind.id] / total
    }));

    const overallAvg =
      indicatorAvgs.reduce((acc, item) => acc + item.avg, 0) / indicatorAvgs.length;

    const lowestIndicator = [...indicatorAvgs].sort((a, b) => a.avg - b.avg)[0];

    const sortedCategories = CATEGORIES.map((cat) => ({
      ...cat,
      count: categoryCounts[cat.id] || 0,
      pct: Math.round(((categoryCounts[cat.id] || 0) / total) * 100)
    })).sort((a, b) => b.count - a.count);

    const topCategory = sortedCategories[0];

    const topMenus = Array.from(menuMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    return {
      total,
      evaluatedCount,
      pendingCount: total - evaluatedCount,
      overallAvg,
      indicatorAvgs,
      lowestIndicator,
      sortedCategories,
      topCategory,
      complaintCounts,
      timeCounts,
      majorCounts,
      topMenus
    };
  }

  function generateRecommendations(stats) {
    if (!stats) return [];
    const recs = [];
    const c = stats.complaintCounts;

    // 1. Kepadatan & Suhu (Istirahat 1/2 + Penuh banget + Panas / Gerah + Kurang kursi)
    const crowdScore = (c['Penuh banget'] || 0) + (c['Panas / Gerah'] || 0) + (c['Kurang kursi'] || 0);
    if (crowdScore > 0) {
      const peakTime = Object.entries(stats.timeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Istirahat 1';
      recs.push({
        priority: crowdScore >= 3 ? 'high' : 'med',
        badge: 'Kepadatan & Suhu',
        title: `Urai Kepadatan & Sirkulasi Udara (${peakTime})`,
        body: 'Lakukan penataan ulang meja komunal, tambah kursi cadangan, nyalakan kipas/exhaust 10 menit sebelum bel istirahat berbunyi, serta pisahkan jalur antrean pesan dan ambil.',
        triggers: [
          c['Penuh banget'] ? `Penuh banget (${c['Penuh banget']})` : null,
          c['Panas / Gerah'] ? `Panas / Gerah (${c['Panas / Gerah']})` : null,
          c['Kurang kursi'] ? `Kurang kursi (${c['Kurang kursi']})` : null
        ].filter(Boolean)
      });
    }

    // 2. Fasilitas & Kebersihan (Alat bersih-bersih kurang / Meja kotor / Kebersihan rendah)
    const cleanScore = (c['Alat bersih-bersih kurang'] || 0) + (c['Meja kotor'] || 0);
    const cleanInd = stats.indicatorAvgs.find((i) => i.id === 'cleanliness');
    if (cleanScore > 0 || (cleanInd && cleanInd.avg < 3.5)) {
      recs.push({
        priority: (cleanInd && cleanInd.avg < 3.0) || cleanScore >= 2 ? 'high' : 'med',
        badge: 'Fasilitas & Kebersihan',
        title: 'Pengadaan Paket Alat Bersih-Bersih & Piket Meja',
        body: 'Sediakan tambahan paket sapu, pel, kain lap meja, dan tempat sampah terpilah di setiap sudut kantin agar petugas maupun siswa piket tidak kekurangan alat saat jam ramai.',
        triggers: [
          c['Alat bersih-bersih kurang'] ? `Alat bersih kurang (${c['Alat bersih-bersih kurang']})` : null,
          c['Meja kotor'] ? `Meja kotor (${c['Meja kotor']})` : null,
          cleanInd ? `Skor Kebersihan ${cleanInd.avg.toFixed(1)}/5` : null
        ].filter(Boolean)
      });
    }

    // 3. Suasana Kantin (Tempatnya jadul)
    if ((c['Tempatnya jadul'] || 0) > 0) {
      recs.push({
        priority: 'info',
        badge: 'Suasana Kantin',
        title: 'Peremajaan Visual & Kolaborasi Mural Siswa',
        body: 'Lakukan peremajaan cat dinding, perbaikan permukaan meja/kursi yang kusam, atau ajak ekstrakurikuler seni/OSIS membuat mural bertema kantin sehat & modern.',
        triggers: [`Tempatnya jadul (${c['Tempatnya jadul']})`]
      });
    }

    // 4. Layanan & Antrean
    const serviceInd = stats.indicatorAvgs.find((i) => i.id === 'service');
    if ((c['Antre lama'] || 0) > 0 || (serviceInd && serviceInd.avg < 3.5)) {
      recs.push({
        priority: serviceInd && serviceInd.avg < 3.0 ? 'high' : 'med',
        badge: 'Layanan & Antrean',
        title: 'Percepat Alur Kasir & Pengambilan Menu',
        body: 'Terapkan pemisahan loket pembayaran dan pengambilan pesanan, atau siapkan menu cepat saji (grab & go) menjelang jam Istirahat 1 & 2.',
        triggers: [
          c['Antre lama'] ? `Antre lama (${c['Antre lama']})` : null,
          serviceInd ? `Skor Layanan ${serviceInd.avg.toFixed(1)}/5` : null
        ].filter(Boolean)
      });
    }

    // 5. Menu & Harga
    const menuComplaints = (c['Menu itu-itu aja'] || 0) + (c['Harga kemahalan'] || 0) + (c['Request menu baru'] || 0);
    if (menuComplaints > 0) {
      const topReq = stats.topMenus[0]?.name;
      recs.push({
        priority: 'info',
        badge: 'Menu & Harga Pelajar',
        title: 'Rotasi Menu Mingguan & Paket Hemat Pelajar',
        body: `Susun rotasi menu mingguan yang lebih variatif${topReq ? ` (pertimbangkan usulan terbanyak: "${topReq}")` : ''} serta hadirkan paket hemat sesuai uang saku siswa.`,
        triggers: [
          c['Menu itu-itu aja'] ? `Menu itu-itu aja (${c['Menu itu-itu aja']})` : null,
          c['Harga kemahalan'] ? `Harga kemahalan (${c['Harga kemahalan']})` : null,
          c['Request menu baru'] ? `Request menu baru (${c['Request menu baru']})` : null
        ].filter(Boolean)
      });
    }

    if (recs.length === 0) {
      recs.push({
        priority: 'info',
        badge: 'Kondisi Terjaga',
        title: 'Pertahankan Kualitas Layanan & Kebersihan Kantin',
        body: 'Indeks kepuasan kantin saat ini berada dalam kondisi baik. Teruskan pemantauan berkala dan apresiasi stan kantin dengan ulasan terbaik.',
        triggers: [`Indeks ${stats.overallAvg.toFixed(1)}/5`]
      });
    }

    return recs;
  }

  function renderDashboard() {
    populateYearOptions();
    syncPeriodControlsUI();
    renderMonthlyBarChart();

    const scopedData = getPeriodFilteredAspirations();
    const stats = computeAnalytics(scopedData);
    if (!stats) {
      document.getElementById('kpiGrid').innerHTML = `
        <div class="empty-feed" style="grid-column:1/-1;">
          Belum ada data aspirasi pada periode <strong>${escapeHtml(getPeriodLabel())}</strong>.
        </div>
      `;
      document.getElementById('indicatorBars').innerHTML = '<span style="font-size:0.84rem;color:var(--muted);">Menunggu data masuk...</span>';
      document.getElementById('recommendationsList').innerHTML = '<span style="font-size:0.84rem;color:var(--muted);">Rekomendasi otomatis akan muncul setelah ada aspirasi masuk.</span>';
      document.getElementById('tasteChart').innerHTML = '<span style="font-size:0.84rem;color:var(--muted);">Belum ada data peta selera.</span>';
      document.getElementById('topMenusList').innerHTML = '<span style="font-size:0.84rem;color:var(--muted);">Belum ada usulan menu.</span>';
      document.getElementById('peakAndMajors').innerHTML = '<span style="font-size:0.84rem;color:var(--muted);">Belum ada data jam sibuk &amp; jurusan.</span>';
      populateTopicFilter();
      renderFeed();
      return;
    }

    const overallStatus = getScoreStatus(stats.overallAvg);
    const lowestStatus = getScoreStatus(stats.lowestIndicator.avg);

    // 1. KPI Grid
    document.getElementById('kpiGrid').innerHTML = `
      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Total Suara Siswa</span>
          <span class="kpi-pill pill-slate">${stats.pendingCount} belum dievaluasi</span>
        </div>
        <div class="kpi-value">${stats.total}</div>
        <div class="kpi-foot">${stats.evaluatedCount} aspirasi sudah ditindaklanjuti</div>
      </div>

      <div class="kpi-card ${overallStatus.cardClass}">
        <div class="kpi-top">
          <span class="kpi-label">Indeks Kepuasan</span>
          <span class="kpi-pill ${overallStatus.pillClass}">${overallStatus.label}</span>
        </div>
        <div class="kpi-value">${getEmojiForScore(stats.overallAvg)} ${stats.overallAvg.toFixed(2)} <span style="font-size:0.9rem;color:var(--muted);font-weight:600;">/ 5.0</span></div>
        <div class="kpi-foot">Rata-rata dari 4 indikator utama</div>
      </div>

      <div class="kpi-card status-green">
        <div class="kpi-top">
          <span class="kpi-label">Kategori Terfavorit</span>
          <span class="kpi-pill pill-green">${stats.topCategory.pct}% pemilih</span>
        </div>
        <div class="kpi-value" style="font-size:1.25rem;">${stats.topCategory.emoji} ${escapeHtml(stats.topCategory.id)}</div>
        <div class="kpi-foot">Dipilih oleh ${stats.topCategory.count} dari ${stats.total} siswa</div>
      </div>

      <div class="kpi-card ${lowestStatus.cardClass}">
        <div class="kpi-top">
          <span class="kpi-label">Prioritas Perbaikan</span>
          <span class="kpi-pill ${lowestStatus.pillClass}">${stats.lowestIndicator.avg.toFixed(2)} / 5</span>
        </div>
        <div class="kpi-value" style="font-size:1.15rem;">${stats.lowestIndicator.icon} ${escapeHtml(stats.lowestIndicator.label)}</div>
        <div class="kpi-foot">Aspek dengan skor terendah saat ini</div>
      </div>
    `;

    // 2. Indicator Bars
    document.getElementById('indicatorBars').innerHTML = stats.indicatorAvgs
      .map((ind) => {
        const st = getScoreStatus(ind.avg);
        const pct = Math.round((ind.avg / 5) * 100);
        return `
          <div class="ind-row">
            <div class="ind-meta">
              <span>${ind.icon} ${escapeHtml(ind.label)}</span>
              <span class="kpi-pill ${st.pillClass}">${ind.avg.toFixed(2)} / 5.0</span>
            </div>
            <div class="ind-track">
              <div class="ind-fill ${st.fillClass}" style="width: ${pct}%;"></div>
            </div>
          </div>
        `;
      })
      .join('');

    // 3. Auto Recommendations
    const recs = generateRecommendations(stats);
    document.getElementById('recommendationsList').innerHTML = recs
      .map((rec) => {
        const prioClass =
          rec.priority === 'high' ? 'priority-high' : rec.priority === 'med' ? 'priority-med' : 'priority-info';
        const triggersHtml = rec.triggers
          .map((t) => `<span class="trigger-chip">${escapeHtml(t)}</span>`)
          .join('');
        return `
          <div class="rec-card ${prioClass}">
            <div class="rec-top">
              <span class="rec-title">${escapeHtml(rec.title)}</span>
              <span class="rec-badge">${escapeHtml(rec.badge)}</span>
            </div>
            <p class="rec-body">${escapeHtml(rec.body)}</p>
            <div class="rec-triggers">${triggersHtml}</div>
          </div>
        `;
      })
      .join('');

    // 4. Taste Map Chart
    document.getElementById('tasteChart').innerHTML = stats.sortedCategories
      .map((cat) => `
        <div class="taste-item">
          <div class="taste-row-top">
            <span>${cat.emoji} ${escapeHtml(cat.id)}</span>
            <span>${cat.count} siswa (${cat.pct}%)</span>
          </div>
          <div class="taste-bar-bg">
            <div class="taste-bar-fill" style="width: ${cat.pct}%;"></div>
          </div>
        </div>
      `)
      .join('');

    // 5. Top Requested Menus
    const topMenusEl = document.getElementById('topMenusList');
    if (stats.topMenus.length === 0) {
      topMenusEl.innerHTML = '<span style="font-size:0.84rem;color:var(--muted);">Belum ada usulan menu spesifik.</span>';
    } else {
      topMenusEl.innerHTML = stats.topMenus
        .map(
          (m) => `
            <div class="menu-rank-pill">
              <span>🍽️ ${escapeHtml(m.name)}</span>
              <span class="menu-count">${m.count}x</span>
            </div>
          `
        )
        .join('');
    }

    // 6. Peak Hours & Majors
    document.getElementById('peakAndMajors').innerHTML = `
      <div class="mini-stat-grid">
        ${Object.entries(stats.timeCounts)
          .map(
            ([time, count]) => `
              <div class="mini-stat-box">
                <span class="mini-stat-val">${count}</span>
                <span class="mini-stat-lbl">${escapeHtml(time)}</span>
              </div>
            `
          )
          .join('')}
      </div>
      <div class="major-pills-row">
        ${MAJORS.map(
          (m) => `<span class="major-stat-pill">${escapeHtml(m)}: <strong>${stats.majorCounts[m] || 0}</strong></span>`
        ).join('')}
      </div>
    `;

    populateTopicFilter();
    renderFeed();
  }

  function populateTopicFilter() {
    const select = document.getElementById('topicFilter');
    const prev = select.value;
    select.innerHTML = `<option value="all">Semua Keluhan</option>` +
      COMPLAINTS_LIST.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    if (COMPLAINTS_LIST.includes(prev)) {
      select.value = prev;
    }
  }

  function renderFeed() {
    const feedEl = document.getElementById('aspirationsFeed');
    const scopedData = getPeriodFilteredAspirations();
    const filtered = scopedData.filter((item) => {
      if (feedFilters.status === 'pending' && item.evaluated) return false;
      if (feedFilters.status === 'done' && !item.evaluated) return false;
      if (feedFilters.time !== 'all' && item.time !== feedFilters.time) return false;
      if (feedFilters.topic !== 'all' && !(item.complaints || []).includes(feedFilters.topic)) return false;
      return true;
    });

    if (filtered.length === 0) {
      feedEl.innerHTML = `
        <div class="empty-feed">
          <p>Tidak ada aspirasi yang cocok dengan filter saat ini.</p>
        </div>
      `;
      return;
    }

    feedEl.innerHTML = filtered
      .map((item) => {
        const avg = (
          (item.ratings.cleanliness + item.ratings.price + item.ratings.taste + item.ratings.service) /
          4
        );
        const st = getScoreStatus(avg);
        const chipsHtml = (item.complaints || [])
          .map((c) => `<span class="complaint-tag">${escapeHtml(c)}</span>`)
          .join('');

        return `
          <article class="review-card ${item.evaluated ? 'evaluated' : ''}">
            <div class="review-top">
              <div class="review-author">
                <span class="jurusan-badge">${escapeHtml(item.major)}</span>
                <span class="time-badge">${escapeHtml(item.time)}</span>
                <span class="author-name selectable-text">${escapeHtml(item.authorName || 'Anonim')}</span>
              </div>
              <span class="review-score-badge ${st.pillClass}">
                ${getEmojiForScore(avg)} ${avg.toFixed(1)}
              </span>
            </div>

            <div class="review-mini-scores">
              <span class="mini-score-tag">✨ Kebersihan: ${item.ratings.cleanliness}/5</span>
              <span class="mini-score-tag">💸 Harga: ${item.ratings.price}/5</span>
              <span class="mini-score-tag">😋 Rasa: ${item.ratings.taste}/5</span>
              <span class="mini-score-tag">⚡ Layanan: ${item.ratings.service}/5</span>
            </div>

            ${chipsHtml ? `<div class="review-chips selectable-text">${chipsHtml}</div>` : ''}

            ${
              item.menuSuggestion
                ? `<div class="review-menu-req selectable-text"><strong>Usulan Menu:</strong> ${escapeHtml(item.menuSuggestion)}</div>`
                : ''
            }

            ${item.notes ? `<p class="review-note selectable-text">"${escapeHtml(item.notes)}"</p>` : ''}

            <div class="review-footer">
              <span class="review-date">${formatRelativeTime(item.createdAt)}</span>
              <button
                type="button"
                class="btn-eval ${item.evaluated ? 'done' : ''}"
                data-eval-id="${escapeHtml(item.id)}"
              >
                ${item.evaluated ? '✓ Sudah Dievaluasi' : 'Tandai Sudah Dievaluasi'}
              </button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function exportCsv() {
    const exportData = getPeriodFilteredAspirations();
    if (exportData.length === 0) {
      showToast('Tidak ada data untuk diekspor', 'error');
      return;
    }

    const formatDateCsv = (ts) => {
      if (!ts) return '-';
      const d = new Date(Number(ts));
      const pad = (n) => String(n).padStart(2, '0');
      return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };

    const stats = computeAnalytics(exportData);
    const evaluatedTotal = exportData.filter((a) => a.evaluated).length;
    const avgOverall = stats ? stats.overallAvg.toFixed(2).replace('.', ',') : '0,00';

    const escapeCsv = (v) => `"${String(v ?? '').replace(/\r?\n/g, ' ').replace(/"/g, '""')}"`;
    const toRow = (cols) => cols.map(escapeCsv).join(';');

    const reportMeta = [
      toRow(['LAPORAN EVALUASI & ASPIRASI KANTIN']),
      toRow([
        'Periode Laporan',
        getPeriodLabel(),
        'Tanggal Unduh',
        formatDateCsv(Date.now()),
        'Total Aspirasi',
        exportData.length,
        'Terverifikasi',
        evaluatedTotal,
        'Indeks Kepuasan',
        `${avgOverall} / 5,00`
      ]),
      ''
    ];

    const headers = [
      'No',
      'Tanggal & Jam',
      'Jurusan',
      'Pengirim',
      'Waktu Kejadian',
      'Kategori Favorit',
      'Kebersihan (1-5)',
      'Harga (1-5)',
      'Cita Rasa (1-5)',
      'Layanan (1-5)',
      'Rata-Rata',
      'Keluhan',
      'Usulan Menu',
      'Catatan Siswa',
      'Status Verifikasi',
      'Waktu Verifikasi'
    ];

    const rows = exportData.map((a, idx) => {
      const avg = (
        (Number(a.ratings.cleanliness || 0) +
          Number(a.ratings.price || 0) +
          Number(a.ratings.taste || 0) +
          Number(a.ratings.service || 0)) /
        4
      ).toFixed(2).replace('.', ',');

      return toRow([
        idx + 1,
        formatDateCsv(a.createdAt),
        a.major,
        a.authorName || 'Anonim',
        a.time,
        (a.categories || []).join(', ') || '-',
        a.ratings.cleanliness,
        a.ratings.price,
        a.ratings.taste,
        a.ratings.service,
        avg,
        (a.complaints || []).join(', ') || '-',
        a.menuSuggestion || '-',
        a.notes || '-',
        a.evaluated ? 'Terverifikasi / Sudah Dievaluasi' : 'Belum Dievaluasi',
        a.evaluated && a.evaluatedAt ? formatDateCsv(a.evaluatedAt) : '-'
      ]);
    });

    const csvContent =
      '\uFEFFsep=;\r\n' + [...reportMeta, toRow(headers), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const periodSlug =
      periodFilter.mode === 'active30'
        ? 'aktif-30-hari'
        : periodFilter.mode === 'month'
          ? `${periodFilter.year}-${MONTH_SHORT[periodFilter.month].toLowerCase()}`
          : `${periodFilter.year}-tahunan`;
    link.download = `laporan-kantin-smkn20-${periodSlug}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast('Laporan CSV diunduh ✓', 'success');
  }

  // ==================== EVENT BINDINGS ====================
  function bindEvents() {
    const hasWizard = Boolean(document.getElementById('wizardCard'));
    const hasDashboard = Boolean(document.getElementById('teacherView'));

    // Sidebar toggle & tab switching
    const brandMenuBtn = document.getElementById('brandMenuBtn');
    if (brandMenuBtn) {
      brandMenuBtn.addEventListener('click', () => {
        const isOpen = document.getElementById('appSidebar').classList.contains('open');
        if (isOpen) {
          closeSidebar();
        } else {
          openSidebar();
        }
      });
    }
    document.getElementById('closeSidebarBtn')?.addEventListener('click', closeSidebar);
    document.getElementById('sidebarOverlay')?.addEventListener('click', closeSidebar);

    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Klik logo KANSPIRA me-refresh halaman saat ini tanpa kembali ke Beranda
    document.querySelectorAll('.brand-link').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        window.location.reload();
      });
    });

    if (hasWizard) {
      // Step 1: Major chips (klik ulang untuk batal)
      document.getElementById('majorChips').addEventListener('click', (e) => {
        const btn = e.target.closest('.pill-chip');
        if (!btn) return;
        const val = btn.dataset.major;
        wizardData.major = wizardData.major === val ? '' : val;
        syncStep1Selections();
        saveDraft();
      });

      // Step 1: Visual Category cards (multi-select)
      document.getElementById('categoryCards').addEventListener('click', (e) => {
        const card = e.target.closest('.visual-card');
        if (!card) return;
        const cat = card.dataset.category;
        const idx = wizardData.categories.indexOf(cat);
        if (idx === -1) {
          wizardData.categories.push(cat);
        } else {
          wizardData.categories.splice(idx, 1);
        }
        syncStep1Selections();
        saveDraft();
      });

      // Step 2: Emoji Ratings (klik ulang untuk batal)
      document.getElementById('ratingCardsContainer').addEventListener('click', (e) => {
        const btn = e.target.closest('.emoji-btn');
        if (!btn) return;
        const ind = btn.dataset.indicator;
        const val = Number(btn.dataset.value);
        wizardData.ratings[ind] = wizardData.ratings[ind] === val ? 0 : val;
        renderRatingCards();
        saveDraft();
      });

      // Step 3: Time chips (klik ulang untuk batal)
      document.getElementById('timeChips').addEventListener('click', (e) => {
        const btn = e.target.closest('.time-chip');
        if (!btn) return;
        const val = btn.dataset.time;
        wizardData.time = wizardData.time === val ? '' : val;
        syncStep3Selections();
        saveDraft();
      });

      // Step 3: Quick complaint chips (multi-select)
      document.getElementById('complaintGroups').addEventListener('click', (e) => {
        const chip = e.target.closest('.quick-chip');
        if (!chip) return;
        const val = chip.dataset.complaint;
        const idx = wizardData.complaints.indexOf(val);
        if (idx === -1) {
          wizardData.complaints.push(val);
        } else {
          wizardData.complaints.splice(idx, 1);
        }
        chip.classList.toggle('selected', idx === -1);
        chip.setAttribute('aria-pressed', String(idx === -1));
        saveDraft();
      });

      // Step 3: Menu preset tags
      document.querySelector('.menu-presets').addEventListener('click', (e) => {
        const tag = e.target.closest('.preset-tag');
        if (!tag) return;
        const input = document.getElementById('menuSuggestion');
        input.value = tag.dataset.preset;
        wizardData.menuSuggestion = input.value;
        saveDraft();
        input.focus();
      });

      // Step 3: Live input auto-save
      document.getElementById('menuSuggestion').addEventListener('input', (e) => {
        wizardData.menuSuggestion = e.target.value;
        saveDraft();
      });
      document.getElementById('notesInput').addEventListener('input', (e) => {
        wizardData.notes = e.target.value;
        saveDraft();
      });
      document.getElementById('studentName').addEventListener('input', (e) => {
        wizardData.authorName = e.target.value;
        saveDraft();
      });

      // Step 3: Anonymous toggle
      document.getElementById('anonymousToggle').addEventListener('change', (e) => {
        wizardData.anonymous = e.target.checked;
        document.getElementById('identityWrap').classList.toggle('hidden', wizardData.anonymous);
        saveDraft();
      });

      // Wizard navigation
      document.getElementById('nextStepBtn').addEventListener('click', () => {
        if (!validateStep(currentStep)) return;
        if (currentStep < 3) {
          currentStep++;
          updateWizardUI();
          saveDraft();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });

      document.getElementById('prevStepBtn').addEventListener('click', () => {
        if (currentStep > 1) {
          currentStep--;
          updateWizardUI();
          saveDraft();
        }
      });

      document.getElementById('aspirationForm').addEventListener('submit', handleFormSubmit);
      document.getElementById('sendAnotherBtn').addEventListener('click', resetWizard);
    }

    if (hasDashboard) {
      // Mobile Dashboard Section Tabs (< 768px)
      document.getElementById('dashMobileTabs')?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-dash-tab-btn]');
        if (!btn) return;
        const targetTab = btn.dataset.dashTabBtn;
        sessionStorage.setItem(DASH_MOBILE_TAB_KEY, targetTab);

        document.querySelectorAll('[data-dash-tab-btn]').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });

        document.querySelectorAll('[data-dash-tab]').forEach((panel) => {
          panel.classList.toggle('mobile-tab-active', panel.dataset.dashTab === targetTab);
        });
      });

      // Teacher PIN Keypad
      document.querySelector('.keypad').addEventListener('click', (e) => {
        const keyBtn = e.target.closest('.key-btn');
        if (!keyBtn) return;
        handlePinInput(keyBtn.dataset.key);
      });

      // Teacher Dashboard actions
      document.getElementById('lockDashBtn').addEventListener('click', () => {
        sessionStorage.removeItem(PIN_SESSION_KEY);
        sessionStorage.removeItem(TEACHER_PIN_KEY);
        checkTeacherAuth();
        showToast('Dashboard dikunci 🔒');
      });

      document.getElementById('refreshDashBtn')?.addEventListener('click', () => {
        if (!getGasUrl()) {
          renderDashboard();
          showToast('Mode lokal: belum ada URL database');
          return;
        }
        syncFetchAspirations(true);
      });

      document.getElementById('exportCsvBtn').addEventListener('click', exportCsv);

      document.getElementById('clearDataBtn').addEventListener('click', async () => {
        if (aspirations.length === 0) {
          showToast('Data sudah kosong.');
          return;
        }
        if (confirm('Hapus semua data aspirasi yang tersimpan? Pastikan sudah ekspor CSV jika perlu.')) {
          aspirations = [];
          saveAspirations();
          renderDashboard();
          await syncPostToCloud({
            action: 'clearAll',
            pin: sessionStorage.getItem(TEACHER_PIN_KEY) || ''
          });
          showToast('Semua data dikosongkan');
        }
      });

      // Period & Archive Filter controls
      document.getElementById('periodModeSelect')?.addEventListener('change', (e) => {
        periodFilter.mode = e.target.value;
        renderDashboard();
      });

      document.getElementById('periodYearSelect')?.addEventListener('change', (e) => {
        periodFilter.year = Number(e.target.value);
        renderDashboard();
      });

      document.getElementById('periodMonthSelect')?.addEventListener('change', (e) => {
        periodFilter.month = Number(e.target.value);
        renderDashboard();
      });

      document.getElementById('monthlyBarChart')?.addEventListener('click', (e) => {
        const col = e.target.closest('[data-chart-month]');
        if (!col) return;
        periodFilter.mode = 'month';
        periodFilter.year = Number(col.dataset.chartYear);
        periodFilter.month = Number(col.dataset.chartMonth);
        renderDashboard();
      });

      // Feed Filters
      document.getElementById('statusFilterGroup').addEventListener('click', (e) => {
        const btn = e.target.closest('.filter-pill');
        if (!btn) return;
        feedFilters.status = btn.dataset.status;
        document.querySelectorAll('#statusFilterGroup .filter-pill').forEach((p) => {
          p.classList.toggle('active', p === btn);
        });
        renderFeed();
      });

      document.getElementById('timeFilter').addEventListener('change', (e) => {
        feedFilters.time = e.target.value;
        renderFeed();
      });

      document.getElementById('topicFilter').addEventListener('change', (e) => {
        feedFilters.topic = e.target.value;
        renderFeed();
      });

      // Feed Evaluate Toggle
      document.getElementById('aspirationsFeed').addEventListener('click', async (e) => {
        const evalBtn = e.target.closest('[data-eval-id]');
        if (!evalBtn) return;
        const id = evalBtn.dataset.evalId;
        const target = aspirations.find((item) => item.id === id);
        if (!target) return;
        target.evaluated = !target.evaluated;
        target.evaluatedAt = target.evaluated ? Date.now() : null;
        saveAspirations();
        renderDashboard();
        showToast(
          target.evaluated ? 'Terverifikasi ✓' : 'Verifikasi dibatalkan',
          target.evaluated ? 'success' : 'default'
        );
        const cloudRes = await syncPostToCloud({
          action: 'toggleEvaluated',
          pin: sessionStorage.getItem(TEACHER_PIN_KEY) || '',
          id,
          evaluated: target.evaluated,
          evaluatedAt: target.evaluatedAt
        });
        if (!cloudRes.skipped && !cloudRes.ok) {
          showToast('Gagal sinkron verifikasi', 'error');
        }
      });
    }

    document.getElementById('announcementBellBtn')?.addEventListener('click', openAnnouncementModal);
    document.getElementById('sidebarAnnouncementBtn')?.addEventListener('click', () => {
      closeSidebar();
      openAnnouncementModal();
    });
    document.getElementById('closeAnnouncementBtn')?.addEventListener('click', closeAnnouncementModal);
    document.getElementById('announcementModal')?.addEventListener('click', (e) => {
      if (e.target.id === 'announcementModal') {
        closeAnnouncementModal();
      }
    });

    document.getElementById('exitAppBtn')?.addEventListener('click', exitApplication);

    // Redirect link "Isi Aspirasi" ke kuota-habis.html atau tampilkan #serviceClosedModal
    document.addEventListener('click', (e) => {
      const aspLink = e.target.closest('a[href$="aspirasi.html"]');
      if (!aspLink) return;
      if (isServiceClosedActive) {
        e.preventDefault();
        openServiceClosedModal(currentSchedule);
        return;
      }
      if (getEffectiveQuota().remaining <= 0) {
        e.preventDefault();
        window.location.href = pageUrl('kuota-habis.html');
      }
    });

    // Physical keyboard support for Sidebar Escape & PIN
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.getElementById('appSidebar')?.classList.contains('open')) {
        closeSidebar();
        return;
      }
      if (!hasDashboard || currentTab !== 'teacher' || isTeacherUnlocked()) return;
      if (/^\d$/.test(e.key)) {
        handlePinInput(e.key);
      } else if (e.key === 'Backspace') {
        handlePinInput('back');
      } else if (e.key === 'Escape') {
        handlePinInput('clear');
      }
    });

    // PWA Center Install Modal
    const installModal = document.getElementById('pwaInstallModal');
    const installNowBtn = document.getElementById('pwaInstallNowBtn');
    const dismissInstallBtn = document.getElementById('pwaDismissBtn');
    const manualStepsBox = document.getElementById('pwaManualSteps');
    const PWA_DISMISS_KEY = 'kanspira_pwa_install_dismissed';
    const pageLoadedAt = Date.now();

    function isAppStandalone() {
      return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    }

    function openInstallModal() {
      if (!installModal || isAppStandalone() || sessionStorage.getItem(PWA_DISMISS_KEY) === '1') {
        return;
      }
      if (deferredPrompt) {
        if (manualStepsBox) manualStepsBox.classList.add('hidden');
        if (installNowBtn) installNowBtn.classList.remove('hidden');
      } else {
        if (manualStepsBox) manualStepsBox.classList.remove('hidden');
        if (installNowBtn) installNowBtn.classList.add('hidden');
      }
      document.documentElement.classList.add('modal-open');
      document.body.classList.add('modal-open');
      installModal.classList.remove('hidden');
      requestAnimationFrame(() => {
        installModal.classList.add('show');
      });
    }

    function hideInstallModal() {
      document.documentElement.classList.remove('modal-open');
      document.body.classList.remove('modal-open');
      if (!installModal) return;
      installModal.classList.remove('show');
      setTimeout(() => {
        installModal.classList.add('hidden');
        if (pendingAnnouncementAutoShow) {
          pendingAnnouncementAutoShow = false;
          openAnnouncementModal();
        }
      }, 240);
    }

    if (installModal) {
      window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        if (manualStepsBox) manualStepsBox.classList.add('hidden');
        if (installNowBtn) installNowBtn.classList.remove('hidden');

        if (!isAppStandalone() && sessionStorage.getItem(PWA_DISMISS_KEY) !== '1') {
          const elapsed = Date.now() - pageLoadedAt;
          const delay = Math.max(0, 1500 - elapsed);
          setTimeout(openInstallModal, delay);
        }
      });

      // Fallback untuk iOS Safari / browser tanpa beforeinstallprompt
      if (!isAppStandalone() && sessionStorage.getItem(PWA_DISMISS_KEY) !== '1') {
        setTimeout(() => {
          if (!deferredPrompt) {
            openInstallModal();
          }
        }, 1500);
      }

      window.addEventListener('appinstalled', () => {
        deferredPrompt = null;
        hideInstallModal();
      });

      if (installNowBtn) {
        installNowBtn.addEventListener('click', async () => {
          document.documentElement.classList.remove('modal-open');
          document.body.classList.remove('modal-open');
          if (!deferredPrompt) {
            if (manualStepsBox) manualStepsBox.classList.remove('hidden');
            return;
          }
          const promptEvent = deferredPrompt;
          deferredPrompt = null;
          hideInstallModal();
          promptEvent.prompt();
          const choice = await promptEvent.userChoice;
          if (choice && choice.outcome === 'accepted') {
            showToast('Aplikasi berhasil dipasang! 🎉', 'success');
          }
        });
      }

      if (dismissInstallBtn) {
        dismissInstallBtn.addEventListener('click', () => {
          sessionStorage.setItem(PWA_DISMISS_KEY, '1');
          hideInstallModal();
        });
      }

      installModal.addEventListener('click', (e) => {
        if (e.target === installModal) {
          sessionStorage.setItem(PWA_DISMISS_KEY, '1');
          hideInstallModal();
        }
      });
    }
  }

  // ==================== OFFLINE, MAINTENANCE & CONTROL PANEL ====================
  async function checkCloudMaintenance() {
    const path = window.location.pathname;
    if (path.endsWith('admin.html')) return;
    const url = getGasUrl();
    if (!url || !navigator.onLine) return;

    try {
      const deviceId = await getOrCreateDeviceId();
      const resp = await fetch(
        `${url}?action=config&deviceId=${encodeURIComponent(deviceId)}&t=${Date.now()}`,
        { method: 'GET', cache: 'no-store' }
      );
      const json = await resp.json();
      if (!json || !json.ok) return;

      const isMaint = Boolean(json.maintenance) || MAINTENANCE_MODE;
      if (isMaint && !path.endsWith('maintenance.html')) {
        window.location.replace(pageUrl('maintenance.html'));
        return;
      } else if (!isMaint && path.endsWith('maintenance.html')) {
        window.location.replace(rootUrl('index.html'));
        return;
      }

      if (json.schedule) {
        currentSchedule = json.schedule;
        try {
          localStorage.setItem('kanspira_last_schedule', JSON.stringify(json.schedule));
        } catch {
          // Ignore storage error
        }
      }
      isServiceClosedActive = Boolean(json.service_closed);
      if (isServiceClosedActive) {
        if (document.getElementById('serviceClosedCard')) {
          renderServiceClosedCard(currentSchedule);
        } else if (document.getElementById('studentView') || document.getElementById('wizardCard')) {
          window.location.replace(pageUrl('layanan-tutup.html'));
          return;
        }
      } else if (path.endsWith('layanan-tutup.html')) {
        window.location.replace(rootUrl('index.html'));
        return;
      }

      renderAnnouncementBanner(json.announcementEnabled, json.announcementText);
      if (json.quota) {
        serverQuotaInfo = json.quota;
        renderQuotaBanner(getEffectiveQuota());
        if (document.getElementById('wizardCard') && getEffectiveQuota().remaining <= 0) {
          window.location.replace(pageUrl('kuota-habis.html'));
          return;
        }
      }
    } catch {
      // Ignore network errors silently
    }
  }

  function initAdminControlPanel() {
    const pinGate = document.getElementById('adminPinGate');
    const content = document.getElementById('adminControlContent');
    if (!pinGate || !content) return;

    let adminPin = '';

    const verEl = document.getElementById('adminVersionText');
    if (verEl) verEl.textContent = `v${APP_VERSION} (Neo-Brutalism Edition)`;

    const renderAdminState = () => {
      const unlocked =
        sessionStorage.getItem(ADMIN_SESSION_KEY) === '1' &&
        Boolean(sessionStorage.getItem(ADMIN_PIN_KEY));
      pinGate.classList.toggle('hidden', unlocked);
      content.classList.toggle('hidden', !unlocked);
      if (unlocked) {
        loadAdminMaintStatus();
      } else {
        adminPin = '';
        document.querySelectorAll('#adminPinDots .pin-dot').forEach((d) => d.classList.remove('filled'));
        document.getElementById('adminPinError').textContent = '';
      }
    };

    const updateAdminStatusBadge = (isMaint, isServiceClosed) => {
      const liveBadge = document.getElementById('adminLiveStatusBadge');
      if (!liveBadge) return;
      liveBadge.classList.remove('is-warning', 'is-danger');
      if (isMaint) {
        liveBadge.textContent = '● MAINTENANCE';
        liveBadge.classList.add('is-danger');
      } else if (isServiceClosed) {
        liveBadge.textContent = '● TUTUP JADWAL';
        liveBadge.classList.add('is-warning');
      } else {
        liveBadge.textContent = '● NORMAL';
      }
    };

    const getAdminSchedulePayload = () => {
      const enabled = Boolean(document.getElementById('adminWeekendToggle')?.checked);
      const selectedDays = Array.from(document.querySelectorAll('#cfgOpenDaysGroup .day-chip.active'))
        .map((btn) => btn.dataset.day)
        .filter((d) => typeof d !== 'undefined');
      const openDays = selectedDays.join(',');
      const openTime = String(document.getElementById('cfgOpenTime')?.value || '06:30').trim();
      const closeTime = String(document.getElementById('cfgCloseTime')?.value || '15:00').trim();
      return {
        scheduleEnabled: enabled,
        openDays,
        openTime,
        closeTime
      };
    };

    const applyAdminScheduleUI = (schedule) => {
      const cfg = schedule || currentSchedule;
      const weekendToggle = document.getElementById('adminWeekendToggle');
      if (weekendToggle) {
        weekendToggle.checked = typeof cfg.enabled === 'boolean' ? cfg.enabled : true;
      }
      const activeSet = new Set(
        String(cfg.open_days || '1,2,3,4,5')
          .split(',')
          .map((d) => d.trim())
          .filter(Boolean)
      );
      document.querySelectorAll('#cfgOpenDaysGroup .day-chip').forEach((btn) => {
        const isActive = activeSet.has(String(btn.dataset.day));
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });
      const openTimeEl = document.getElementById('cfgOpenTime');
      const closeTimeEl = document.getElementById('cfgCloseTime');
      if (openTimeEl) openTimeEl.value = formatTimeClean(cfg.open_time, '06:30');
      if (closeTimeEl) closeTimeEl.value = formatTimeClean(cfg.close_time, '15:00');
    };

    const loadAdminMaintStatus = async () => {
      const toggle = document.getElementById('adminMaintToggle');
      const statusText = document.getElementById('adminMaintStatusText');
      const liveBadge = document.getElementById('adminLiveStatusBadge');
      const annToggle = document.getElementById('adminAnnounceToggle');
      const annText = document.getElementById('adminAnnounceText');
      const badWordsEl = document.getElementById('adminBadWordsInput');
      const url = getGasUrl();
      if (!url) {
        statusText.textContent = 'URL Google Apps Script belum diisi di app.js';
        if (liveBadge) liveBadge.textContent = '● LOKAL';
        return;
      }
      try {
        const pin = sessionStorage.getItem(ADMIN_PIN_KEY) || '';
        const json = await syncPostToCloud({ action: 'adminStats', pin });
        if (!json || !json.ok) {
          if (json && json.unauthorized) {
            sessionStorage.removeItem(ADMIN_SESSION_KEY);
            sessionStorage.removeItem(ADMIN_PIN_KEY);
            renderAdminState();
            return;
          }
          throw new Error(json?.error || 'Server error');
        }
        const isMaint = Boolean(json?.maintenance);
        const isServiceClosed = Boolean(json?.service_closed);
        toggle.checked = isMaint;
        if (json?.schedule) {
          currentSchedule = json.schedule;
        }
        applyAdminScheduleUI(currentSchedule);
        statusText.textContent = isMaint
          ? 'Aktif — Pengunjung diarahkan ke halaman maintenance.'
          : 'Nonaktif — Aplikasi berjalan normal.';
        updateAdminStatusBadge(isMaint, isServiceClosed);

        if (annToggle) annToggle.checked = Boolean(json?.announcementEnabled);
        if (annText) annText.value = String(json?.announcementText || '');
        if (badWordsEl) badWordsEl.value = String(json?.badWords || '');

        document.getElementById('adminStatTotalAsp').textContent = String(json?.totalAspirations ?? 0);
        document.getElementById('adminStatVerified').textContent = String(json?.verifiedAspirations ?? 0);
        document.getElementById('adminStatTotalVisits').textContent = String(json?.visits?.totalVisits ?? 0);
        document.getElementById('adminStatTodayVisits').textContent = String(json?.visits?.todayVisits ?? 0);

        const chartEl = document.getElementById('adminVisitChart');
        const daily = json?.visits?.daily || [];
        if (chartEl && daily.length > 0) {
          const maxCount = Math.max(1, ...daily.map((d) => d.count));
          chartEl.innerHTML = daily
            .map((d) => {
              const pct = d.count > 0 ? Math.max(8, Math.round((d.count / maxCount) * 100)) : 0;
              return `
                <div class="mbar-col" style="cursor:default;">
                  <span class="mbar-val">${d.count}</span>
                  <span class="mbar-track">
                    <span class="mbar-fill ${d.count > 0 ? 'fill-green' : 'fill-empty'}" style="height:${pct}%;"></span>
                  </span>
                  <span class="mbar-lbl">${escapeHtml(d.label)}</span>
                </div>
              `;
            })
            .join('');
        }
      } catch {
        liveBadge.textContent = '🔴 ERROR (Server Bermasalah)';
        statusText.textContent = 'Gagal terhubung ke server — coba lagi atau aktifkan Maintenance';
      }
    };

    const handleAdminKey = async (key) => {
      const errEl = document.getElementById('adminPinError');
      const dotsEl = document.getElementById('adminPinDots');
      errEl.textContent = '';
      if (key === 'clear') {
        adminPin = '';
      } else if (key === 'back') {
        adminPin = adminPin.slice(0, -1);
      } else if (/^\d$/.test(key) && adminPin.length < 4) {
        adminPin += key;
      }
      document.querySelectorAll('#adminPinDots .pin-dot').forEach((d, idx) => {
        d.classList.toggle('filled', idx < adminPin.length);
      });
      if (adminPin.length === 4) {
        const enteredPin = adminPin;
        const url = getGasUrl();
        if (!url) {
          errEl.textContent = 'URL Google Apps Script belum dikonfigurasi.';
          adminPin = '';
          document.querySelectorAll('#adminPinDots .pin-dot').forEach((d) => d.classList.remove('filled'));
          return;
        }
        errEl.textContent = 'Memverifikasi PIN... ⏳';
        const res = await syncPostToCloud({ action: 'verifyPin', role: 'admin', pin: enteredPin });
        if (res && res.ok && res.valid) {
          sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
          sessionStorage.setItem(ADMIN_PIN_KEY, enteredPin);
          showToast('Control Panel terbuka ✓', 'success');
          renderAdminState();
        } else {
          errEl.textContent = 'PIN salah atau server tidak merespons.';
          dotsEl.classList.remove('shake');
          void dotsEl.offsetWidth;
          dotsEl.classList.add('shake');
          setTimeout(() => {
            adminPin = '';
            document.querySelectorAll('#adminPinDots .pin-dot').forEach((d) => d.classList.remove('filled'));
          }, 320);
        }
      }
    };

    document.getElementById('adminKeypad')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-admin-key]');
      if (btn) handleAdminKey(btn.dataset.adminKey);
    });

    document.addEventListener('keydown', (e) => {
      if (pinGate.classList.contains('hidden')) return;
      if (['Tab', 'ArrowLeft', 'ArrowRight', 'Enter'].includes(e.key)) return;
      if (/^[0-9]$/.test(e.key)) {
        handleAdminKey(e.key);
      } else if (e.keyCode >= 96 && e.keyCode <= 105) {
        handleAdminKey(String(e.keyCode - 96));
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        handleAdminKey('back');
      } else if (e.key === 'Escape') {
        handleAdminKey('clear');
      }
    });

    document.getElementById('adminLockBtn')?.addEventListener('click', () => {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
      sessionStorage.removeItem(ADMIN_PIN_KEY);
      renderAdminState();
      showToast('Control Panel dikunci 🔒');
    });

    document.getElementById('cfgOpenDaysGroup')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.day-chip');
      if (!btn) return;
      const next = !btn.classList.contains('active');
      btn.classList.toggle('active', next);
      btn.setAttribute('aria-pressed', next ? 'true' : 'false');
    });

    document.getElementById('adminMaintToggle')?.addEventListener('change', async (e) => {
      const nextVal = e.target.checked;
      const statusText = document.getElementById('adminMaintStatusText');
      statusText.textContent = 'Menyimpan ke server...';
      const pin = sessionStorage.getItem(ADMIN_PIN_KEY) || '';
      const res = await syncPostToCloud({ action: 'setMaintenance', pin, maintenance: nextVal });
      if (res && (res.ok || res.opaque)) {
        statusText.textContent = nextVal
          ? 'Aktif — Pengunjung diarahkan ke halaman maintenance.'
          : 'Nonaktif — Aplikasi berjalan normal.';
        const sched = getAdminSchedulePayload();
        updateAdminStatusBadge(
          nextVal,
          checkLocalScheduleClosed({
            enabled: sched.scheduleEnabled,
            open_days: sched.openDays,
            open_time: sched.openTime,
            close_time: sched.closeTime
          })
        );
        showToast(nextVal ? 'Mode Maintenance aktif' : 'Aplikasi normal kembali', 'success');
      } else {
        e.target.checked = !nextVal;
        statusText.textContent = 'Gagal menyimpan perubahan';
        showToast('Gagal mengubah status server', 'error');
      }
    });

    document.getElementById('adminWeekendToggle')?.addEventListener('change', async (e) => {
      const nextVal = e.target.checked;
      const pin = sessionStorage.getItem(ADMIN_PIN_KEY) || '';
      const sched = getAdminSchedulePayload();
      const res = await syncPostToCloud({
        action: 'saveConfig',
        pin,
        scheduleEnabled: nextVal,
        openDays: sched.openDays,
        openTime: sched.openTime,
        closeTime: sched.closeTime
      });
      if (res && (res.ok || res.opaque)) {
        const isMaint = Boolean(document.getElementById('adminMaintToggle')?.checked);
        updateAdminStatusBadge(
          isMaint,
          checkLocalScheduleClosed({
            enabled: nextVal,
            open_days: sched.openDays,
            open_time: sched.openTime,
            close_time: sched.closeTime
          })
        );
        showToast(nextVal ? 'Jadwal operasional diaktifkan' : 'Jadwal operasional dimatikan', 'success');
      } else {
        e.target.checked = !nextVal;
        showToast('Gagal menyimpan jadwal operasional', 'error');
      }
    });

    document.getElementById('adminSaveConfigBtn')?.addEventListener('click', async () => {
      const btn = document.getElementById('adminSaveConfigBtn');
      const prevText = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Menyimpan...';
      const pin = sessionStorage.getItem(ADMIN_PIN_KEY) || '';
      const sched = getAdminSchedulePayload();
      const announcementEnabled = Boolean(document.getElementById('adminAnnounceToggle')?.checked);
      const announcementText = String(document.getElementById('adminAnnounceText')?.value || '').trim();
      const badWords = String(document.getElementById('adminBadWordsInput')?.value || '').trim();

      const res = await syncPostToCloud({
        action: 'saveConfig',
        pin,
        scheduleEnabled: sched.scheduleEnabled,
        openDays: sched.openDays,
        openTime: sched.openTime,
        closeTime: sched.closeTime,
        announcementEnabled,
        announcementText,
        badWords
      });
      btn.disabled = false;
      btn.textContent = prevText;
      if (res && (res.ok || res.opaque)) {
        const isMaint = Boolean(document.getElementById('adminMaintToggle')?.checked);
        updateAdminStatusBadge(
          isMaint,
          checkLocalScheduleClosed({
            enabled: sched.scheduleEnabled,
            open_days: sched.openDays,
            open_time: sched.openTime,
            close_time: sched.closeTime
          })
        );
        showToast('Konfigurasi tersimpan ✓', 'success');
      } else {
        showToast('Gagal menyimpan konfigurasi', 'error');
      }
    });

    renderAdminState();
  }

  function ensureOfflineOverlay() {
    let overlay = document.getElementById('offlineOverlay');
    if (overlay) return overlay;

    overlay = document.createElement('div');
    overlay.id = 'offlineOverlay';
    overlay.className = 'status-screen-overlay hidden';
    overlay.setAttribute('role', 'alertdialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'offlineTitle');
    overlay.innerHTML = `
      <div class="status-card">
        <div class="window-bar" aria-hidden="true">
          <div class="window-dots">
            <span class="w-dot w-pink"></span>
            <span class="w-dot w-yellow"></span>
            <span class="w-dot w-mint"></span>
          </div>
          <span class="window-title">OFFLINE.EXE</span>
        </div>
        <div class="status-card-body">
          <div class="status-icon-box status-icon-red" aria-hidden="true">📡</div>
          <span class="step-tag">Koneksi Terputus</span>
          <h2 id="offlineTitle">Tidak Ada Koneksi Internet</h2>
          <p>Periksa Wi-Fi atau paket data seluler kamu agar bisa mengirim aspirasi dan menyinkronkan data dengan server KANSPIRA.</p>
          <div class="status-actions">
            <button type="button" id="retryOnlineBtn" class="btn-primary" style="margin-left:0;width:100%;">
              🔄 Coba Lagi
            </button>
            <a href="./index.html" class="btn-secondary" style="text-decoration:none;width:100%;">
              ← Kembali ke Beranda
            </a>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    return overlay;
  }

  function initOfflineMonitor() {
    if (window.location.pathname.endsWith('offline.html')) return;
    const overlay = ensureOfflineOverlay();
    const retryBtn = document.getElementById('retryOnlineBtn');

    const updateOnlineState = () => {
      const offline = !navigator.onLine;
      overlay.classList.toggle('hidden', !offline);
    };

    window.addEventListener('online', () => {
      updateOnlineState();
      showToast('Kembali online! ✓', 'success');
      if (isTeacherUnlocked() && document.getElementById('teacherView')) {
        syncFetchAspirations(false);
      }
    });

    window.addEventListener('offline', updateOnlineState);

    let retryCooldownTimer = null;
    retryBtn?.addEventListener('click', () => {
      if (retryBtn.disabled) return;
      if (navigator.onLine) {
        updateOnlineState();
        showToast('Kembali online ✓', 'success');
        return;
      }

      showToast('Belum ada koneksi internet', 'error');
      let sec = 3;
      retryBtn.disabled = true;
      retryBtn.textContent = `Tunggu ${sec} detik...`;
      if (retryCooldownTimer) clearInterval(retryCooldownTimer);
      retryCooldownTimer = setInterval(() => {
        sec -= 1;
        if (sec > 0) {
          retryBtn.textContent = `Tunggu ${sec} detik...`;
        } else {
          clearInterval(retryCooldownTimer);
          retryCooldownTimer = null;
          retryBtn.disabled = false;
          retryBtn.textContent = '🔄 Coba Lagi';
        }
      }, 1000);
    });

    updateOnlineState();
  }

  // ==================== SERVICE WORKER ====================
  function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register(rootUrl('sw.js')).catch(() => {
          // Silently ignore SW registration errors in unsupported contexts (e.g. file://)
        });
      });
    }
  }

  function trackAppVisit() {
    const path = window.location.pathname;
    if (path.endsWith('admin.html') || path.endsWith('maintenance.html') || path.endsWith('offline.html')) return;
    if (sessionStorage.getItem('kanspira_visit_logged') === '1') return;
    if (!getGasUrl() || !navigator.onLine) return;
    sessionStorage.setItem('kanspira_visit_logged', '1');
    syncPostToCloud({ action: 'trackVisit' });
  }

  // ==================== INIT ====================
  function init() {
    if (MAINTENANCE_MODE && !window.location.pathname.endsWith('maintenance.html') && !window.location.pathname.endsWith('admin.html')) {
      window.location.replace(pageUrl('maintenance.html'));
      return;
    }

    initOfflineMonitor();
    initAdminControlPanel();
    try {
      const cachedSched = JSON.parse(localStorage.getItem('kanspira_last_schedule') || 'null');
      if (cachedSched && typeof cachedSched === 'object') {
        currentSchedule = cachedSched;
      }
    } catch {
      // Ignore parse error
    }
    isServiceClosedActive = checkLocalScheduleClosed(currentSchedule);
    if (document.getElementById('serviceClosedCard')) {
      renderServiceClosedCard(currentSchedule);
    } else if (
      (!getGasUrl() || !navigator.onLine) &&
      isServiceClosedActive &&
      (document.getElementById('studentView') || document.getElementById('wizardCard'))
    ) {
      window.location.replace(pageUrl('layanan-tutup.html'));
      return;
    }
    checkCloudMaintenance();
    trackAppVisit();

    const verBadge = document.getElementById('aboutVersionBadge');
    const verBuild = document.getElementById('aboutBuildVersion');
    if (verBadge) verBadge.textContent = `Versi ${APP_VERSION} • PWA / Siap .APK`;
    if (verBuild) verBuild.textContent = `v${APP_VERSION} (Neo-Brutalism Edition)`;

    if (document.getElementById('studentSuccess')) {
      let summary = null;
      try {
        summary = JSON.parse(sessionStorage.getItem('kanspira_last_success') || 'null');
      } catch {
        summary = null;
      }
      const data = summary || {
        major: 'RPL',
        authorName: 'Anonim',
        time: 'Istirahat 2',
        avg: '5.0',
        categories: ['Jajanan / Snack']
      };
      const summaryEl = document.getElementById('successSummary');
      if (summaryEl) {
        summaryEl.innerHTML = `
          <div class="sg-item">
            <span class="sg-label">JURUSAN</span>
            <span class="sg-value">${escapeHtml(data.major)} (${escapeHtml(data.authorName)})</span>
          </div>
          <div class="sg-item">
            <span class="sg-label">WAKTU</span>
            <span class="sg-value">${escapeHtml(data.time)}</span>
          </div>
          <div class="sg-item">
            <span class="sg-label">PENILAIAN</span>
            <span class="sg-value">${escapeHtml(data.avg)} / 5.0</span>
          </div>
          <div class="sg-item">
            <span class="sg-label">FAVORIT</span>
            <span class="sg-value">${(data.categories || []).map(escapeHtml).join(', ')}</span>
          </div>
        `;
      }
      renderQuotaBanner(getEffectiveQuota());
      refreshCooldownUI();
      document.getElementById('sendAnotherBtn')?.addEventListener('click', () => {
        window.location.href = pageUrl('aspirasi.html');
      });
    }

    if (document.getElementById('wizardCard')) {
      if (getEffectiveQuota().remaining <= 0) {
        window.location.replace(pageUrl('kuota-habis.html'));
        return;
      }
      getOrCreateDeviceId();
      renderQuotaBanner(getEffectiveQuota());
      const hasDraft = loadDraft();
      syncStep1Selections();
      renderRatingCards();
      syncStep3Selections();
      updateWizardUI();
      refreshCooldownUI();
      if (hasDraft) {
        showToast('Draf dipulihkan ✓', 'success', 4000);
      }
    }
    bindEvents();
    if (document.getElementById('teacherView')) {
      const savedMobileTab = sessionStorage.getItem(DASH_MOBILE_TAB_KEY);
      if (savedMobileTab) {
        document.querySelectorAll('[data-dash-tab-btn]').forEach((b) => {
          const active = b.dataset.dashTabBtn === savedMobileTab;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        document.querySelectorAll('[data-dash-tab]').forEach((panel) => {
          panel.classList.toggle('mobile-tab-active', panel.dataset.dashTab === savedMobileTab);
        });
      }
      if (document.getElementById('teacherView')) {
        currentTab = 'teacher';
        checkTeacherAuth();
      }
    }
    registerServiceWorker();
  }

  document.addEventListener('DOMContentLoaded', init);
})();

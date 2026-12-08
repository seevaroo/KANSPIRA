(() => {
  'use strict';

  // ==================== CONSTANTS ====================
  const STORAGE_KEY = 'smkn20_kantin_aspirations_v1';
  const COOLDOWN_KEY = 'smkn20_kantin_cooldown_until';
  const PIN_SESSION_KEY = 'smkn20_kantin_teacher_unlocked';
  const TEACHER_PIN = '2020';
  const COOLDOWN_SECONDS = 30;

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
      desc: 'Sesuai uang saku pelajar SMKN 20',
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

  const MAJORS = ['AKL', 'MP', 'BD / BR', 'LPS', 'ML', 'RPL'];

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

  // Seed data realistis agar dashboard langsung informatif saat pertama kali dibuka
  const SEED_ASPIRATIONS = [
    {
      id: 'seed-1',
      major: 'RPL',
      categories: ['Makanan Berat', 'Minuman Segar'],
      ratings: { cleanliness: 3, price: 4, taste: 4, service: 2 },
      time: 'Istirahat 1',
      complaints: ['Penuh banget', 'Panas / Gerah', 'Antre lama'],
      menuSuggestion: 'Nasi Ayam Katsu',
      notes: 'Kalau Istirahat 1 kantin penuh banget dan gerah, antrean kasir juga nyampur sama yang ambil makanan.',
      anonymous: true,
      authorName: 'Anonim',
      createdAt: Date.now() - 1000 * 60 * 180,
      evaluated: false
    },
    {
      id: 'seed-2',
      major: 'AKL',
      categories: ['Jajanan / Snack', 'Makanan Sehat'],
      ratings: { cleanliness: 2, price: 4, taste: 4, service: 3 },
      time: 'Istirahat 1',
      complaints: ['Meja kotor', 'Alat bersih-bersih kurang', 'Kurang kursi'],
      menuSuggestion: 'Salad Buah',
      notes: 'Banyak sisa tumpahan di meja pojok, petugas piket bilang sapu & pelnya kurang.',
      anonymous: true,
      authorName: 'Anonim',
      createdAt: Date.now() - 1000 * 60 * 140,
      evaluated: false
    },
    {
      id: 'seed-3',
      major: 'BD / BR',
      categories: ['Minuman Segar', 'Jajanan / Snack'],
      ratings: { cleanliness: 4, price: 3, taste: 3, service: 4 },
      time: 'Istirahat 2',
      complaints: ['Menu itu-itu aja', 'Request menu baru', 'Tempatnya jadul'],
      menuSuggestion: 'Dimsum Mentai',
      notes: 'Suasana kantin agak jadul, seru kali ya kalau dindingnya dicat ulang atau ada mural anak-anak.',
      anonymous: false,
      authorName: 'Nadia - XI BD',
      createdAt: Date.now() - 1000 * 60 * 95,
      evaluated: true
    },
    {
      id: 'seed-4',
      major: 'MP',
      categories: ['Makanan Berat', 'Minuman Segar'],
      ratings: { cleanliness: 3, price: 4, taste: 5, service: 3 },
      time: 'Istirahat 2',
      complaints: ['Panas / Gerah', 'Penuh banget'],
      menuSuggestion: 'Es Jeruk Segar',
      notes: 'Rasanya enak-enak, cuma pas jam 12 kipas angin di area tengah kurang kerasa.',
      anonymous: true,
      authorName: 'Anonim',
      createdAt: Date.now() - 1000 * 60 * 55,
      evaluated: false
    },
    {
      id: 'seed-5',
      major: 'LPS',
      categories: ['Makanan Sehat', 'Minuman Segar'],
      ratings: { cleanliness: 4, price: 4, taste: 4, service: 4 },
      time: 'Jam Pulang',
      complaints: ['Request menu baru'],
      menuSuggestion: 'Salad Buah',
      notes: 'Jam pulang pilihan makanan sehat tinggal sedikit, semoga bisa ditambah stok buah potong.',
      anonymous: true,
      authorName: 'Anonim',
      createdAt: Date.now() - 1000 * 60 * 30,
      evaluated: false
    },
    {
      id: 'seed-6',
      major: 'ML',
      categories: ['Makanan Berat'],
      ratings: { cleanliness: 3, price: 3, taste: 4, service: 3 },
      time: 'Istirahat 1',
      complaints: ['Antre lama', 'Harga kemahalan'],
      menuSuggestion: 'Nasi Ayam Katsu',
      notes: 'Semoga ada paket hemat pelajar di bawah Rp10.000 yang sudah include minum.',
      anonymous: true,
      authorName: 'Anonim',
      createdAt: Date.now() - 1000 * 60 * 12,
      evaluated: false
    }
  ];

  // ==================== STATE ====================
  let aspirations = loadAspirations();
  let currentTab = 'student';
  let currentStep = 1;
  let cooldownTimer = null;
  let pinBuffer = '';
  let deferredInstallPrompt = null;

  const wizardData = createEmptyWizardData();
  const feedFilters = {
    status: 'all',
    time: 'all',
    topic: 'all'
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
      if (!raw) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_ASPIRATIONS));
        return [...SEED_ASPIRATIONS];
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [...SEED_ASPIRATIONS];
    } catch {
      return [...SEED_ASPIRATIONS];
    }
  }

  function saveAspirations() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(aspirations));
    } catch {
      showToast('Gagal menyimpan ke penyimpanan lokal.', 'error');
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

  function showToast(message, type = 'default') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'toast-error' : type === 'success' ? 'toast-success' : ''}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3200);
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

    const prevBtn = document.getElementById('prevStepBtn');
    const nextBtn = document.getElementById('nextStepBtn');
    const submitBtn = document.getElementById('submitAspirationBtn');

    prevBtn.classList.toggle('hidden', currentStep === 1);
    nextBtn.classList.toggle('hidden', currentStep === 3);
    submitBtn.classList.toggle('hidden', currentStep !== 3);
  }

  function validateStep(step) {
    if (step === 1) {
      if (!wizardData.major) {
        showToast('Pilih kompetensi keahlian (jurusan) dulu ya!', 'error');
        return false;
      }
      if (wizardData.categories.length === 0) {
        showToast('Pilih minimal 1 kategori makanan/minuman favoritmu.', 'error');
        return false;
      }
    }
    if (step === 2) {
      const missing = INDICATORS.find((ind) => !wizardData.ratings[ind.id]);
      if (missing) {
        showToast(`Beri ekspresi penilaian untuk "${missing.label}".`, 'error');
        return false;
      }
    }
    if (step === 3) {
      if (!wizardData.time) {
        showToast('Pilih waktu kejadian saat kamu ke kantin.', 'error');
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

    const update = () => {
      const rem = getRemainingCooldown();
      const banner = document.getElementById('cooldownBanner');
      const secEl = document.getElementById('cooldownSeconds');
      const submitBtn = document.getElementById('submitAspirationBtn');
      const anotherBtn = document.getElementById('sendAnotherBtn');

      if (rem > 0) {
        banner.classList.remove('hidden');
        secEl.textContent = String(rem);
        submitBtn.disabled = true;
        anotherBtn.disabled = true;
        anotherBtn.textContent = `Tunggu ${rem} detik...`;
      } else {
        banner.classList.add('hidden');
        submitBtn.disabled = false;
        anotherBtn.disabled = false;
        anotherBtn.textContent = 'Isi Aspirasi Lagi';
        if (cooldownTimer) {
          clearInterval(cooldownTimer);
          cooldownTimer = null;
        }
      }
    };

    update();
    if (getRemainingCooldown() > 0) {
      cooldownTimer = setInterval(update, 1000);
    }
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    if (getRemainingCooldown() > 0) {
      showToast(`Tunggu ${getRemainingCooldown()} detik lagi sebelum mengirim ulang.`, 'error');
      return;
    }
    if (!validateStep(3)) return;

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
      evaluated: false
    };

    aspirations.unshift(newEntry);
    saveAspirations();
    startCooldown();

    const avg = (
      (newEntry.ratings.cleanliness +
        newEntry.ratings.price +
        newEntry.ratings.taste +
        newEntry.ratings.service) /
      4
    ).toFixed(1);

    document.getElementById('successSummary').innerHTML = `
      <div><strong>Jurusan:</strong> ${escapeHtml(newEntry.major)} (${escapeHtml(newEntry.authorName)})</div>
      <div><strong>Waktu:</strong> ${escapeHtml(newEntry.time)}</div>
      <div><strong>Rata-rata Penilaian:</strong> ${getEmojiForScore(Number(avg))} ${avg} / 5.0</div>
      <div><strong>Favorit:</strong> ${newEntry.categories.map(escapeHtml).join(', ')}</div>
      ${newEntry.menuSuggestion ? `<div><strong>Usulan Menu:</strong> ${escapeHtml(newEntry.menuSuggestion)}</div>` : ''}
    `;

    document.getElementById('wizardCard').classList.add('hidden');
    document.getElementById('studentSuccess').classList.remove('hidden');
    showToast('Aspirasi berhasil dikirim! Terima kasih 🙌', 'success');
  }

  // ==================== TEACHER PIN AUTH ====================
  function isTeacherUnlocked() {
    return sessionStorage.getItem(PIN_SESSION_KEY) === '1';
  }

  function checkTeacherAuth() {
    const unlocked = isTeacherUnlocked();
    document.getElementById('pinGate').classList.toggle('hidden', unlocked);
    document.getElementById('dashboardContent').classList.toggle('hidden', !unlocked);
    if (unlocked) {
      renderDashboard();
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

  function handlePinInput(key) {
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
      if (pinBuffer === TEACHER_PIN) {
        sessionStorage.setItem(PIN_SESSION_KEY, '1');
        showToast('Akses guru terbuka!', 'success');
        checkTeacherAuth();
      } else {
        errorEl.textContent = 'PIN salah. Coba lagi (Default: 2020).';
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

  // ==================== TEACHER DASHBOARD ANALYTICS ====================
  function computeAnalytics() {
    const total = aspirations.length;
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

    aspirations.forEach((item) => {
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
    const stats = computeAnalytics();
    if (!stats) {
      document.getElementById('kpiGrid').innerHTML = '<div class="empty-feed">Belum ada data aspirasi siswa.</div>';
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
    const filtered = aspirations.filter((item) => {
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
                <span class="author-name">${escapeHtml(item.authorName || 'Anonim')}</span>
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

            ${chipsHtml ? `<div class="review-chips">${chipsHtml}</div>` : ''}

            ${
              item.menuSuggestion
                ? `<div class="review-menu-req"><strong>Usulan Menu:</strong> ${escapeHtml(item.menuSuggestion)}</div>`
                : ''
            }

            ${item.notes ? `<p class="review-note">"${escapeHtml(item.notes)}"</p>` : ''}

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
    if (aspirations.length === 0) {
      showToast('Belum ada data untuk diekspor.', 'error');
      return;
    }
    const headers = [
      'ID',
      'Waktu_Kirim',
      'Jurusan',
      'Pengirim',
      'Waktu_Kejadian',
      'Kategori_Favorit',
      'Kebersihan',
      'Harga',
      'Cita_Rasa',
      'Layanan',
      'Keluhan',
      'Usulan_Menu',
      'Catatan',
      'Status_Evaluasi'
    ];
    const escapeCsv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = aspirations.map((a) => [
      a.id,
      new Date(a.createdAt).toLocaleString('id-ID'),
      a.major,
      a.authorName || 'Anonim',
      a.time,
      (a.categories || []).join('; '),
      a.ratings.cleanliness,
      a.ratings.price,
      a.ratings.taste,
      a.ratings.service,
      (a.complaints || []).join('; '),
      a.menuSuggestion || '',
      a.notes || '',
      a.evaluated ? 'Sudah Dievaluasi' : 'Belum Dievaluasi'
    ]);

    const csvContent =
      '\uFEFF' + [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `evaluasi-kantin-smkn20-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast('Rekap CSV berhasil diunduh!', 'success');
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

    if (hasWizard) {
      // Step 1: Major chips
      document.getElementById('majorChips').addEventListener('click', (e) => {
        const btn = e.target.closest('.pill-chip');
        if (!btn) return;
        wizardData.major = btn.dataset.major;
        syncStep1Selections();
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
      });

      // Step 2: Emoji Ratings
      document.getElementById('ratingCardsContainer').addEventListener('click', (e) => {
        const btn = e.target.closest('.emoji-btn');
        if (!btn) return;
        const ind = btn.dataset.indicator;
        const val = Number(btn.dataset.value);
        wizardData.ratings[ind] = val;
        renderRatingCards();
      });

      // Step 3: Time chips
      document.getElementById('timeChips').addEventListener('click', (e) => {
        const btn = e.target.closest('.time-chip');
        if (!btn) return;
        wizardData.time = btn.dataset.time;
        syncStep3Selections();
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
      });

      // Step 3: Menu preset tags
      document.querySelector('.menu-presets').addEventListener('click', (e) => {
        const tag = e.target.closest('.preset-tag');
        if (!tag) return;
        const input = document.getElementById('menuSuggestion');
        input.value = tag.dataset.preset;
        wizardData.menuSuggestion = input.value;
        input.focus();
      });

      // Step 3: Anonymous toggle
      document.getElementById('anonymousToggle').addEventListener('change', (e) => {
        wizardData.anonymous = e.target.checked;
        document.getElementById('identityWrap').classList.toggle('hidden', wizardData.anonymous);
      });

      // Wizard navigation
      document.getElementById('nextStepBtn').addEventListener('click', () => {
        if (!validateStep(currentStep)) return;
        if (currentStep < 3) {
          currentStep++;
          updateWizardUI();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });

      document.getElementById('prevStepBtn').addEventListener('click', () => {
        if (currentStep > 1) {
          currentStep--;
          updateWizardUI();
        }
      });

      document.getElementById('aspirationForm').addEventListener('submit', handleFormSubmit);
      document.getElementById('sendAnotherBtn').addEventListener('click', resetWizard);
    }

    if (hasDashboard) {
      // Teacher PIN Keypad
      document.querySelector('.keypad').addEventListener('click', (e) => {
        const keyBtn = e.target.closest('.key-btn');
        if (!keyBtn) return;
        handlePinInput(keyBtn.dataset.key);
      });

      // Teacher Dashboard actions
      document.getElementById('lockDashBtn').addEventListener('click', () => {
        sessionStorage.removeItem(PIN_SESSION_KEY);
        checkTeacherAuth();
        showToast('Dashboard dikunci kembali.');
      });

      document.getElementById('exportCsvBtn').addEventListener('click', exportCsv);

      document.getElementById('resetDemoBtn').addEventListener('click', () => {
        if (confirm('Kembalikan data ke contoh demo awal? Data baru yang belum diekspor akan diganti.')) {
          aspirations = [...SEED_ASPIRATIONS];
          saveAspirations();
          renderDashboard();
          showToast('Data demo berhasil dipulihkan.', 'success');
        }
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
      document.getElementById('aspirationsFeed').addEventListener('click', (e) => {
        const evalBtn = e.target.closest('[data-eval-id]');
        if (!evalBtn) return;
        const id = evalBtn.dataset.evalId;
        const target = aspirations.find((item) => item.id === id);
        if (!target) return;
        target.evaluated = !target.evaluated;
        saveAspirations();
        renderDashboard();
        showToast(
          target.evaluated ? 'Ditandai sudah dievaluasi ✓' : 'Dikembalikan ke belum dievaluasi',
          target.evaluated ? 'success' : 'default'
        );
      });
    }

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

    // PWA Install Prompt
    const installBtn = document.getElementById('installPwaBtn');
    if (installBtn) {
      window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredInstallPrompt = e;
        installBtn.classList.remove('hidden');
      });

      installBtn.addEventListener('click', async () => {
        if (!deferredInstallPrompt) return;
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          showToast('Aplikasi sedang diinstal! 🎉', 'success');
        }
        deferredInstallPrompt = null;
        installBtn.classList.add('hidden');
      });
    }
  }

  // ==================== SERVICE WORKER ====================
  function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {
          // Silently ignore SW registration errors in unsupported contexts (e.g. file://)
        });
      });
    }
  }

  // ==================== INIT ====================
  function init() {
    if (document.getElementById('wizardCard')) {
      renderRatingCards();
      updateWizardUI();
      refreshCooldownUI();
    }
    bindEvents();
    if (document.getElementById('teacherView') && window.location.hash === '#guru') {
      switchTab('teacher');
    }
    registerServiceWorker();
  }

  document.addEventListener('DOMContentLoaded', init);
})();

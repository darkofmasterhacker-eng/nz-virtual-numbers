// NZ Virtual Numbers - Main App Logic
// Developer: Nawab Zada Hacker

(function () {
  'use strict';

  // ---------- State ----------
  let currentUser = null;
  let selectedService = null;
  let selectedCountry = null;
  let servicesCache = [];
  let countriesCache = [];
  let otpPollTimer = null;
  let userHistory = [];

  // ---------- DOM ----------
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  // ---------- Toast ----------
  function toast(msg, type = 'success') {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'toast show ' + type;
    setTimeout(() => el.classList.remove('show'), 3000);
  }

  // ---------- Lock Gate ----------
  function initLockGate() {
    const unlocked = localStorage.getItem('nz_unlocked') === '1';
    if (unlocked) {
      unlockSite();
      return;
    }
    $('#lock-gate').style.display = 'flex';
    $('#main-app').classList.remove('unlocked');

    const verifyBtn = $('#verify-btn');
    if (verifyBtn) {
      verifyBtn.addEventListener('click', () => {
        // Soft check: user should have opened channels
        localStorage.setItem('nz_unlocked', '1');
        unlockSite();
        toast('Tool unlocked! Welcome to NZ Virtual Numbers');
      });
    }
  }

  function unlockSite() {
    const gate = $('#lock-gate');
    if (gate) {
      gate.style.opacity = '0';
      setTimeout(() => {
        gate.style.display = 'none';
      }, 300);
    }
    $('#main-app').classList.add('unlocked');
  }

  // ---------- Auth ----------
  function initAuth() {
    auth.onAuthStateChanged(async (user) => {
      currentUser = user;
      updateNav();
      if (user) {
        await loadUserHistory();
        logVisitor(user);
      }
    });

    $('#btn-login')?.addEventListener('click', () => openModal('login'));
    $('#btn-register')?.addEventListener('click', () => openModal('register'));
    $('#btn-logout')?.addEventListener('click', () => {
      auth.signOut().then(() => toast('Logged out'));
    });

    $('#login-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = $('#login-email').value.trim();
      const pass = $('#login-pass').value;
      const errEl = $('#login-error');
      errEl.classList.remove('show');
      try {
        await auth.signInWithEmailAndPassword(email, pass);
        closeModal('login');
        toast('Welcome back!');
      } catch (err) {
        errEl.textContent = err.message || 'Login failed';
        errEl.classList.add('show');
      }
    });

    $('#register-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = $('#reg-email').value.trim();
      const pass = $('#reg-pass').value;
      const name = $('#reg-name').value.trim() || email.split('@')[0];
      const errEl = $('#reg-error');
      errEl.classList.remove('show');
      try {
        const cred = await auth.createUserWithEmailAndPassword(email, pass);
        await cred.user.updateProfile({ displayName: name });
        // Save user profile
        await db.ref('users/' + cred.user.uid).set({
          email,
          name,
          createdAt: Date.now(),
          numbersUsed: 0
        });
        closeModal('register');
        toast('Account created!');
      } catch (err) {
        errEl.textContent = err.message || 'Registration failed';
        errEl.classList.add('show');
      }
    });
  }

  function updateNav() {
    const loginBtn = $('#btn-login');
    const regBtn = $('#btn-register');
    const logoutBtn = $('#btn-logout');
    const userInfo = $('#user-info');
    if (currentUser) {
      loginBtn && (loginBtn.style.display = 'none');
      regBtn && (regBtn.style.display = 'none');
      logoutBtn && (logoutBtn.style.display = 'inline-flex');
      if (userInfo) {
        userInfo.style.display = 'inline';
        userInfo.textContent = currentUser.displayName || currentUser.email;
      }
    } else {
      loginBtn && (loginBtn.style.display = 'inline-flex');
      regBtn && (regBtn.style.display = 'inline-flex');
      logoutBtn && (logoutBtn.style.display = 'none');
      if (userInfo) userInfo.style.display = 'none';
    }
  }

  function openModal(type) {
    const overlay = $(`#modal-${type}`);
    if (overlay) overlay.classList.add('show');
  }
  function closeModal(type) {
    const overlay = $(`#modal-${type}`);
    if (overlay) overlay.classList.remove('show');
  }
  window.closeModal = closeModal;

  // ---------- Visitor / Admin logging ----------
  async function logVisitor(user) {
    try {
      let ip = 'unknown';
      try {
        const controller = new AbortController();
        const t = setTimeout(() => controller.abort(), 2500);
        const r = await fetch('https://api.ipify.org?format=json', { signal: controller.signal });
        clearTimeout(t);
        const d = await r.json();
        ip = d.ip || 'unknown';
      } catch (_) {
        try {
          const r2 = await fetch('https://ipapi.co/json/');
          const d2 = await r2.json();
          ip = d2.ip || 'unknown';
        } catch (__) {}
      }

      const ref = db.ref('visitors').push();
      await ref.set({
        uid: user ? user.uid : null,
        email: user ? user.email : null,
        name: user ? (user.displayName || user.email) : 'Guest',
        ip,
        userAgent: navigator.userAgent,
        ts: Date.now()
      });

      if (user) {
        await db.ref('users/' + user.uid).update({
          lastIp: ip,
          lastSeen: Date.now()
        });
      }
    } catch (e) {
      console.warn('Visitor log failed', e);
    }
  }

  // ---------- Services & Countries ----------
  async function loadServices() {
    try {
      const res = await fetch('/api/proxy?action=services');
      const json = await res.json();
      servicesCache = json.data || [];
      renderServices();
    } catch (e) {
      console.error(e);
      toast('Failed to load services', 'error');
    }
  }

  async function loadCountries() {
    try {
      const res = await fetch('/api/proxy?action=countries');
      const json = await res.json();
      countriesCache = json.data || [];
      const sel = $('#country-select');
      if (!sel) return;
      sel.innerHTML = '<option value="">Select Country</option>';
      countriesCache.forEach((c) => {
        const opt = document.createElement('option');
        opt.value = c.code || c.id || c.iso || '';
        const flag = c.flag || '';
        const name = c.name || c.eng || c.country || opt.value;
        const dial = c.dial || c.dial_code || '';
        opt.textContent = `${flag} ${name}${dial ? ' (' + dial + ')' : ''}`.trim();
        sel.appendChild(opt);
      });
    } catch (e) {
      console.error(e);
    }
  }

  function renderServices() {
    const grid = $('#service-grid');
    if (!grid) return;
    grid.innerHTML = '';
    servicesCache.forEach((s) => {
      const div = document.createElement('div');
      div.className = 'service-item';
      div.dataset.id = s.id;
      div.innerHTML = `<i class="${s.icon}" style="color:${s.color}"></i><span class="name">${s.name}</span>`;
      div.addEventListener('click', () => {
        $$('.service-item').forEach((el) => el.classList.remove('active'));
        div.classList.add('active');
        selectedService = s.id;
        fetchNumbers();
      });
      grid.appendChild(div);
    });
  }

  // ---------- Numbers ----------
  async function fetchNumbers() {
    const list = $('#numbers-list');
    if (!list) return;
    if (!selectedService) {
      list.innerHTML = '<div class="empty-state"><i class="fas fa-hand-pointer"></i><p>Select a service first</p></div>';
      return;
    }
    list.innerHTML = '<div class="empty-state"><i class="fas fa-spinner fa-spin"></i><p>Loading numbers...</p></div>';

    const country = $('#country-select')?.value || '';
    selectedCountry = country;

    try {
      const params = new URLSearchParams({ action: 'numbers', service: selectedService });
      if (country) params.set('country', country);
      const res = await fetch('/api/proxy?' + params.toString());
      const json = await res.json();
      const numbers = json.data || [];

      if (!numbers.length) {
        list.innerHTML = `
          <div class="empty-state">
            <i class="fas fa-phone-slash"></i>
            <p>As country ka number available nahi hy.<br>Other countries try karen.</p>
          </div>`;
        return;
      }

      list.innerHTML = '';
      numbers.forEach((n) => {
        const phone = n.phone_number || n.number || n.phone || n;
        const range = n.range || n.country || selectedCountry || '';
        const card = document.createElement('div');
        card.className = 'number-card';
        card.innerHTML = `
          <div>
            <div class="phone">${phone}</div>
            <div class="meta">${range} · ${selectedService}</div>
          </div>
          <button class="copy-btn" data-phone="${phone}"><i class="fas fa-copy"></i> Copy</button>
        `;
        card.querySelector('.copy-btn').addEventListener('click', () => {
          navigator.clipboard.writeText(phone).then(() => {
            toast('Number copied: ' + phone);
            saveNumberToHistory(phone, selectedService, range);
          });
        });
        list.appendChild(card);
      });
    } catch (e) {
      console.error(e);
      list.innerHTML = '<div class="empty-state"><i class="fas fa-exclamation-triangle"></i><p>Error loading numbers</p></div>';
    }
  }

  async function saveNumberToHistory(phone, service, country) {
    if (!currentUser) return;
    try {
      const entry = {
        phone,
        service,
        country: country || '',
        ts: Date.now()
      };
      await db.ref('users/' + currentUser.uid + '/history').push(entry);
      await db.ref('users/' + currentUser.uid).update({
        numbersUsed: firebase.database.ServerValue.increment(1)
      });
      // Also global log for admin
      await db.ref('numberLogs').push({
        uid: currentUser.uid,
        email: currentUser.email,
        name: currentUser.displayName || currentUser.email,
        phone,
        service,
        country: country || '',
        ts: Date.now()
      });
      userHistory.unshift(entry);
      renderHistory();
    } catch (e) {
      console.warn('History save failed', e);
    }
  }

  async function loadUserHistory() {
    if (!currentUser) return;
    try {
      const snap = await db.ref('users/' + currentUser.uid + '/history').orderByChild('ts').limitToLast(50).once('value');
      const val = snap.val() || {};
      userHistory = Object.values(val).sort((a, b) => b.ts - a.ts);
      renderHistory();
    } catch (e) {
      console.warn(e);
    }
  }

  function renderHistory() {
    const list = $('#history-list');
    if (!list) return;
    if (!userHistory.length) {
      list.innerHTML = '<div class="empty-state" style="padding:20px"><p>No numbers used yet</p></div>';
      return;
    }
    list.innerHTML = '';
    userHistory.slice(0, 20).forEach((h) => {
      const div = document.createElement('div');
      div.className = 'history-item';
      const time = new Date(h.ts).toLocaleString();
      div.innerHTML = `
        <span class="phone">${h.phone}</span>
        <span style="color:var(--text-muted);font-size:0.75rem">${h.service} · ${time}</span>
      `;
      list.appendChild(div);
    });
  }

  // ---------- Live OTPs ----------
  async function fetchLiveOtps() {
    const panel = $('#live-otp-list');
    if (!panel) return;
    try {
      const res = await fetch('/api/proxy?action=liveOtps&limit=30');
      const json = await res.json();
      const otps = json.data || [];
      if (!otps.length) {
        if (!panel.dataset.hasData) {
          panel.innerHTML = '<div class="empty-state" style="padding:20px"><p>Waiting for live OTPs...</p></div>';
        }
        return;
      }
      panel.dataset.hasData = '1';
      panel.innerHTML = '';
      otps.slice(0, 25).forEach((o) => {
        const phone = o.phone_number || o.phone || o.number || '—';
        const msg = o.otp_message || o.message || o.sms || JSON.stringify(o);
        // Try extract code
        const codeMatch = String(msg).match(/\b(\d{4,8})\b/);
        const code = codeMatch ? codeMatch[1] : '—';
        const div = document.createElement('div');
        div.className = 'otp-item';
        div.innerHTML = `
          <div class="otp-code">${code}</div>
          <div class="otp-msg">${msg}</div>
          <div class="otp-meta">
            <span>${phone}</span>
            <span>Live</span>
          </div>
        `;
        panel.appendChild(div);
      });
    } catch (e) {
      console.warn('OTP poll error', e);
    }
  }

  function startOtpPolling() {
    fetchLiveOtps();
    if (otpPollTimer) clearInterval(otpPollTimer);
    otpPollTimer = setInterval(fetchLiveOtps, 8000);
  }

  // ---------- Country change ----------
  function initCountrySelect() {
    $('#country-select')?.addEventListener('change', () => {
      if (selectedService) fetchNumbers();
    });
  }

  // ---------- Mobile nav ----------
  function initMobileNav() {
    $('#hamburger')?.addEventListener('click', () => {
      $('#nav-links')?.classList.toggle('open');
    });
  }

  // ---------- Init ----------
  document.addEventListener('DOMContentLoaded', () => {
    initLockGate();
    initAuth();
    loadServices();
    loadCountries();
    initCountrySelect();
    initMobileNav();
    startOtpPolling();
    // Log guest visitor
    logVisitor(null);
  });
})();

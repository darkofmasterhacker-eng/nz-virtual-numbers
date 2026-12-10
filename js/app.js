import {
  db, auth, ref, set, get, push, update, onValue, query, orderByChild, limitToLast,
  createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged
} from './firebase-config.js';

const API = '/api/proxy';
let currentUser = null;
let currentOrder = null;
let pollTimer = null;
let selectedService = { id: 'all', name: 'All Services' };
let selectedCountry = 'all';

const LOCK_KEY = 'nz_tool_unlocked_v1';

function isUnlocked() {
  return localStorage.getItem(LOCK_KEY) === '1';
}

function unlockTool() {
  localStorage.setItem(LOCK_KEY, '1');
  document.getElementById('lockGate').classList.add('hidden');
  document.getElementById('mainSite').classList.remove('hidden');
  initApp();
}

function showLock() {
  document.getElementById('lockGate').classList.remove('hidden');
  document.getElementById('mainSite').classList.add('hidden');
}

const verifyBtn = document.getElementById('verifyBtn');
if (verifyBtn) {
  verifyBtn.addEventListener('click', () => {
    unlockTool();
    toast('Tool unlocked! Welcome 🦅');
  });
}

if (isUnlocked()) {
  unlockTool();
} else {
  showLock();
}

// ===== TOAST =====
function toast(msg, ms = 2800) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), ms);
}

// ===== AUTH =====
function initApp() {
  const authBtn = document.getElementById('authBtn');
  const logoutBtn = document.getElementById('logoutBtn');
  const profileLink = document.getElementById('profileLink');
  const historyCard = document.getElementById('historyCard');

  if (!authBtn) return;

  authBtn.addEventListener('click', () => {
    document.getElementById('authModal').classList.add('show');
  });

  window.closeAuth = () => {
    document.getElementById('authModal').classList.remove('show');
  };

  document.querySelectorAll('.tabs button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tabs button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const tab = btn.dataset.tab;
      document.getElementById('loginForm').classList.toggle('hidden', tab !== 'login');
      document.getElementById('registerForm').classList.toggle('hidden', tab !== 'register');
    });
  });

  document.getElementById('doLogin').addEventListener('click', async () => {
    const email = document.getElementById('loginEmail').value.trim();
    const pass = document.getElementById('loginPass').value;
    if (!email || !pass) return toast('Fill all fields');
    try {
      await signInWithEmailAndPassword(auth, email, pass);
      closeAuth();
      toast('Logged in');
    } catch (e) {
      toast(e.message);
    }
  });

  document.getElementById('doRegister').addEventListener('click', async () => {
    const username = document.getElementById('regUser').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const pass = document.getElementById('regPass').value;
    if (!username || !email || !pass) return toast('Fill all fields');
    if (pass.length < 6) return toast('Password min 6 chars');
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, pass);
      const uid = cred.user.uid;
      const ip = await fetchIp();
      await set(ref(db, 'users/' + uid), {
        username, email, createdAt: Date.now(), lastIp: ip, numbersUsed: 0, role: 'user'
      });
      await push(ref(db, 'logins'), { uid, username, email, ip, time: Date.now() });
      closeAuth();
      toast('Account created');
    } catch (e) {
      toast(e.message);
    }
  });

  logoutBtn.addEventListener('click', () => signOut(auth));

  onAuthStateChanged(auth, async (user) => {
    currentUser = user;
    if (user) {
      authBtn.classList.add('hidden');
      logoutBtn.classList.remove('hidden');
      profileLink.classList.remove('hidden');
      historyCard.classList.remove('hidden');
      loadUserHistory(user.uid);
      const ip = await fetchIp();
      update(ref(db, 'users/' + user.uid), { lastIp: ip, lastSeen: Date.now() });
    } else {
      authBtn.classList.remove('hidden');
      logoutBtn.classList.add('hidden');
      profileLink.classList.add('hidden');
      historyCard.classList.add('hidden');
    }
  });

  const countrySelect = document.getElementById('countrySelect');
  if (countrySelect) {
    countrySelect.addEventListener('change', (e) => {
      selectedCountry = e.target.value;
      loadAvailableNumbers(selectedService.id, selectedService.name, selectedCountry);
    });
  }

  loadServices();
  loadAvailableNumbers('all', 'All Services', 'all');
  loadLiveOtps();
  setInterval(loadLiveOtps, 30000);

  const balanceBtn = document.getElementById('balanceBtn');
  if (balanceBtn) {
    balanceBtn.addEventListener('click', async () => {
      try {
        const r = await fetch(`${API}?action=balance`);
        const j = await r.json();
        toast('Balance: ' + (j.data?.balance || '—'));
      } catch {
        toast('Balance check failed');
      }
    });
  }

  // visitor log
  (async () => {
    const ip = await fetchIp();
    push(ref(db, 'visitors'), { ip, ua: navigator.userAgent, time: Date.now(), path: location.pathname });
  })();
}

async function fetchIp() {
  try {
    const r = await fetch('https://api.ipify.org?format=json');
    const j = await r.json();
    return j.ip || 'unknown';
  } catch {
    return 'unknown';
  }
}

async function loadServices() {
  const grid = document.getElementById('servicesGrid');
  if (!grid) return;
  try {
    const r = await fetch(`${API}?action=services`);
    const j = await r.json();
    const list = j.data || [];
    grid.innerHTML = list.map((s, idx) => `
      <div class="service-card ${idx === 0 ? 'active' : ''}" data-id="${s.id}" data-name="${s.name}">
        <div class="icon">${s.icon || '📱'}</div>
        <div class="name">${s.name}</div>
      </div>
    `).join('');
    grid.querySelectorAll('.service-card').forEach(card => {
      card.addEventListener('click', () => selectService(card));
    });
  } catch (e) {
    grid.innerHTML = '<p class="text-muted">Failed to load services</p>';
  }
}

function selectService(card) {
  document.querySelectorAll('.service-card').forEach(c => c.classList.remove('active'));
  card.classList.add('active');
  selectedService = { id: card.dataset.id, name: card.dataset.name };
  loadAvailableNumbers(selectedService.id, selectedService.name, selectedCountry);
}

function populateCountries(countries = []) {
  const sel = document.getElementById('countrySelect');
  if (!sel) return;
  const prev = selectedCountry;
  const unique = Array.from(new Set(countries.filter(Boolean)));
  sel.innerHTML = `<option value="all">All Countries / Ranges</option>` +
    unique.map(c => `<option value="${c}">${c}</option>`).join('');
  if (prev && Array.from(sel.options).some(o => o.value === prev)) {
    sel.value = prev;
  } else {
    sel.value = 'all';
    selectedCountry = 'all';
  }
}

function renderNumbers(numbers = []) {
  const listEl = document.getElementById('numbersList');
  const badgeEl = document.getElementById('numbersCountBadge');
  if (badgeEl) badgeEl.textContent = `${numbers.length} available`;
  if (!listEl) return;

  if (!numbers.length) {
    listEl.innerHTML = '<p class="text-muted">No numbers available right now. Try another service.</p>';
    return;
  }

  listEl.innerHTML = numbers.map(n => `
    <div class="service-card" data-id="${n.id}" data-number="${n.number}" data-range="${n.range_name || ''}" style="cursor:pointer;">
      <div class="name">${n.number}</div>
      <div class="text-muted" style="font-size:0.78rem;">${n.range_name || 'Range'}${n.rate ? ' · ' + n.rate : ''}</div>
    </div>
  `).join('');

  listEl.querySelectorAll('.service-card').forEach(card => {
    card.addEventListener('click', () => {
      selectNumber({
        id: card.dataset.id,
        number: card.dataset.number,
        range_name: card.dataset.range
      });
    });
  });
}

async function loadAvailableNumbers(service, name, country) {
  const listEl = document.getElementById('numbersList');
  if (listEl) listEl.innerHTML = '<p class="text-muted">Loading numbers…</p>';
  try {
    const r = await fetch(`${API}?action=getNumber&service=${encodeURIComponent(service)}&country=${encodeURIComponent(country)}`);
    const j = await r.json();
    if (!j.success) {
      renderNumbers([]);
      toast(j.message || 'No number available right now. Try another service.');
      return;
    }

    populateCountries(j.data?.countries || []);
    const numbers = Array.isArray(j.data?.numbers) && j.data.numbers.length
      ? j.data.numbers
      : (j.data?.number ? [{ id: j.data.id, number: j.data.number, range_name: j.data.range_name || '' }] : []);

    renderNumbers(numbers);
  } catch (e) {
    renderNumbers([]);
    toast(e.message || 'Failed to load numbers');
  }
}

async function selectNumber(item) {
  if (!currentUser) {
    toast('Please login first');
    document.getElementById('authModal').classList.add('show');
    return;
  }

  const { id, number, range_name } = item;
  const service = selectedService.id;
  const name = selectedService.name;

  currentOrder = { id, number, service, name };
  document.getElementById('activeBox').classList.remove('hidden');
  document.getElementById('activeNumber').textContent = number;
  document.getElementById('activeService').textContent = `${name}${range_name ? ' (' + range_name + ')' : ''}`;
  document.getElementById('otpStatus').classList.remove('hidden');
  document.getElementById('otpStatus').innerHTML = '<span class="pulse"></span> Waiting for OTP…';
  document.getElementById('otpCode').classList.add('hidden');

  const histRef = push(ref(db, 'users/' + currentUser.uid + '/numbers'));
  await set(histRef, { id, number, service, name, otp: null, status: 'waiting', createdAt: Date.now() });
  currentOrder.histKey = histRef.key;

  const userSnap = await get(ref(db, 'users/' + currentUser.uid));
  const used = (userSnap.val()?.numbersUsed || 0) + 1;
  await update(ref(db, 'users/' + currentUser.uid), { numbersUsed: used });

  await push(ref(db, 'orders'), {
    uid: currentUser.uid,
    username: userSnap.val()?.username || currentUser.email,
    id, number, service, name, createdAt: Date.now()
  });

  startPolling(number);
  toast('Number ready: ' + number);
}

function startPolling(id) {
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = setInterval(async () => {
    try {
      const r = await fetch(`${API}?action=getStatus&id=${encodeURIComponent(id)}`);
      const j = await r.json();
      if (j.data && j.data.status === 'received' && j.data.otp) {
        clearInterval(pollTimer);
        document.getElementById('otpStatus').classList.add('hidden');
        const codeEl = document.getElementById('otpCode');
        codeEl.textContent = j.data.otp;
        codeEl.classList.remove('hidden');
        toast('OTP received!');
        if (currentOrder?.histKey) {
          await update(ref(db, 'users/' + currentUser.uid + '/numbers/' + currentOrder.histKey), {
            otp: j.data.otp, status: 'received', receivedAt: Date.now()
          });
        }
        loadUserHistory(currentUser.uid);
      }
    } catch (e) { console.warn(e); }
  }, 15000);
}

document.getElementById('copyNumBtn')?.addEventListener('click', () => {
  if (currentOrder?.number) {
    navigator.clipboard.writeText(currentOrder.number);
    toast('Number copied');
  }
});

document.getElementById('cancelBtn')?.addEventListener('click', async () => {
  if (!currentOrder) return;
  try {
    await fetch(`${API}?action=cancel&id=${encodeURIComponent(currentOrder.id)}`);
    if (pollTimer) clearInterval(pollTimer);
    document.getElementById('activeBox').classList.add('hidden');
    currentOrder = null;
    toast('Cancelled');
  } catch { toast('Cancel failed'); }
});

function loadUserHistory(uid) {
  const list = document.getElementById('historyList');
  if (!list) return;
  const q = query(ref(db, 'users/' + uid + '/numbers'), orderByChild('createdAt'), limitToLast(50));
  onValue(q, (snap) => {
    const items = [];
    snap.forEach(c => items.push({ key: c.key, ...c.val() }));
    items.reverse();
    if (!items.length) {
      list.innerHTML = '<p class="text-muted">No numbers yet</p>';
      return;
    }
    list.innerHTML = items.map(i => `
      <div class="history-item">
        <div class="left">
          <strong>${i.number || '—'}</strong>
          <span class="text-muted">${i.name || i.service}</span>
        </div>
        <div class="otp">${i.otp || (i.status === 'waiting' ? '…' : '—')}</div>
      </div>
    `).join('');
  });
}

async function loadLiveOtps() {
  const feed = document.getElementById('liveFeed');
  if (!feed) return;
  try {
    const r = await fetch(`${API}?action=liveOtps`);
    const j = await r.json();
    const msgs = j.data?.otp_messages || j.data?.data || [];
    if (!msgs.length) {
      feed.innerHTML = '<p class="text-muted">No live OTPs yet. They appear here when received.</p>';
      return;
    }
    feed.innerHTML = msgs.slice(0, 25).map(m => `
      <div class="otp-item">
        <div class="num">${m.phone_number || m.number || '—'}</div>
        <div class="msg">${m.otp_message || m.message || m.otp || '—'}</div>
        <div class="time">${m.range || ''}</div>
      </div>
    `).join('');
  } catch {
    feed.innerHTML = '<p class="text-muted">Live feed unavailable</p>';
  }
}

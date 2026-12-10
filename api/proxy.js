const IVASMS_API_KEY = process.env.IVASMS_API_KEY || '';
const IVASMS_COOKIE = process.env.IVASMS_COOKIE || '';
const BASE = (process.env.IVASMS_BASE_URL || 'https://www.ivasms.com').replace(/\/+$/, '');

const DEFAULT_SERVICES = [
  { id: 'all', name: 'All Services', icon: '🌐' },
  { id: 'tg', name: 'Telegram', icon: '✈️' },
  { id: 'wa', name: 'WhatsApp', icon: '💬' },
  { id: 'fb', name: 'Facebook', icon: '📘' },
  { id: 'ig', name: 'Instagram', icon: '📷' },
  { id: 'go', name: 'Google', icon: '🔍' },
  { id: 'tw', name: 'Twitter / X', icon: '🐦' },
  { id: 'ds', name: 'Discord', icon: '🎮' },
  { id: 'tt', name: 'TikTok', icon: '🎵' },
  { id: 'ms', name: 'Microsoft', icon: '🪟' },
  { id: 'am', name: 'Amazon', icon: '📦' },
  { id: 'ub', name: 'Uber', icon: '🚗' },
  { id: 'nf', name: 'Netflix', icon: '🎬' },
  { id: 'sp', name: 'Spotify', icon: '🎧' },
  { id: 'vi', name: 'Viber', icon: '📞' },
  { id: 'li', name: 'LinkedIn', icon: '💼' },
  { id: 'ot', name: 'Other / Custom', icon: '🔧' }
];

const SERVICE_ALIASES = {
  all: ['all', 'any', 'general', 'global', 'other'],
  tg: ['tg', 'telegram'],
  wa: ['wa', 'whatsapp', 'whats app'],
  fb: ['fb', 'facebook'],
  ig: ['ig', 'insta', 'instagram'],
  go: ['go', 'google', 'gmail', 'youtube'],
  tw: ['tw', 'twitter', 'x'],
  ds: ['ds', 'discord'],
  tt: ['tt', 'tiktok', 'tik tok'],
  ms: ['ms', 'microsoft', 'hotmail', 'outlook'],
  am: ['am', 'amazon'],
  ub: ['ub', 'uber'],
  nf: ['nf', 'netflix'],
  sp: ['sp', 'spotify'],
  vi: ['vi', 'viber'],
  li: ['li', 'linkedin', 'linked in'],
  ot: ['ot', 'other', 'custom', 'misc']
};

function isHtml(str) {
  return /<\s*(!doctype|html|body|head|center|h1|title)/i.test(String(str || ''));
}

function safeJsonParse(text) {
  if (!text || typeof text !== 'string') return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function findFirstArray(obj, depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 5) return [];
  if (Array.isArray(obj)) return obj;

  const priorityKeys = [
    'data',
    'numbers',
    'services',
    'countries',
    'ranges',
    'messages',
    'otp_messages',
    'items',
    'list',
    'results',
    'result'
  ];

  for (const key of priorityKeys) {
    if (Array.isArray(obj[key]) && obj[key].length > 0) return obj[key];
  }
  for (const key of priorityKeys) {
    if (obj[key] && typeof obj[key] === 'object') {
      const found = findFirstArray(obj[key], depth + 1);
      if (found.length > 0) return found;
    }
  }
  for (const val of Object.values(obj)) {
    if (Array.isArray(val) && val.length > 0) return val;
    if (val && typeof val === 'object') {
      const found = findFirstArray(val, depth + 1);
      if (found.length > 0) return found;
    }
  }
  return [];
}

function extractNumberValue(item) {
  if (!item || typeof item !== 'object') return '';
  const raw =
    item.number ??
    item.phone_number ??
    item.phoneNumber ??
    item.phone ??
    item.msisdn ??
    item.did ??
    item.test_number ??
    item.to ??
    item.mobile ??
    '';
  return String(raw).trim();
}

function extractCountryLabel(item) {
  if (!item || typeof item !== 'object') return 'General';
  const raw =
    item.country_name ??
    item.countryName ??
    item.country ??
    item.range_name ??
    item.rangeName ??
    item.range ??
    item.prefix_name ??
    item.source ??
    'General';
  return String(raw).trim() || 'General';
}

function extractServiceValue(item) {
  if (!item || typeof item !== 'object') return '';
  const raw =
    item.service ??
    item.service_name ??
    item.serviceName ??
    item.app ??
    item.platform ??
    item.category ??
    item.sms_service ??
    '';
  return String(raw).trim();
}

function normalizeServiceKey(input) {
  const clean = String(input || '').toLowerCase().trim();
  if (!clean || clean === 'all' || clean === '0') return 'all';

  for (const [key, aliases] of Object.entries(SERVICE_ALIASES)) {
    if (aliases.includes(clean)) return key;
  }

  for (const svc of DEFAULT_SERVICES) {
    if (svc.id === clean || svc.name.toLowerCase() === clean) return svc.id;
  }

  return clean;
}

function matchesService(itemServiceRaw, requestedServiceRaw) {
  const reqNorm = normalizeServiceKey(requestedServiceRaw);
  if (reqNorm === 'all') return true;

  const itemNorm = normalizeServiceKey(itemServiceRaw);
  const itemLower = String(itemServiceRaw || '').toLowerCase().trim();
  const reqLower = String(requestedServiceRaw || '').toLowerCase().trim();

  if (!itemLower || itemNorm === 'all') {
    return true;
  }

  if (itemNorm === reqNorm) return true;

  const reqAliases = SERVICE_ALIASES[reqNorm] || [reqNorm, reqLower];
  return reqAliases.some(
    alias => itemLower === alias || itemLower.includes(alias) || alias.includes(itemLower)
  );
}

function normalizeServiceItem(rawService, index = 0) {
  if (typeof rawService === 'string') {
    const clean = rawService.trim();
    if (!clean) return null;
    const id = normalizeServiceKey(clean) || `svc_${index}`;
    return { id, name: clean, icon: '📱' };
  }
  if (!rawService || typeof rawService !== 'object') return null;

  const name = String(
    rawService.name ??
    rawService.service_name ??
    rawService.serviceName ??
    rawService.title ??
    rawService.label ??
    rawService.service ??
    ''
  ).trim();

  if (!name) return null;

  const rawId = String(
    rawService.id ??
    rawService.code ??
    rawService.slug ??
    rawService.service_id ??
    name
  ).trim();

  const normalizedId = normalizeServiceKey(rawId) !== 'all'
    ? normalizeServiceKey(rawId)
    : (rawId.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || `svc_${index}`);

  const icon = String(rawService.icon || rawService.emoji || '📱').trim() || '📱';
  return { id: normalizedId, name, icon };
}

function mergeServices(dynamicList) {
  const map = new Map();
  for (const svc of DEFAULT_SERVICES) {
    map.set(svc.id.toLowerCase(), svc);
  }
  for (let i = 0; i < (dynamicList || []).length; i++) {
    const norm = normalizeServiceItem(dynamicList[i], i);
    if (!norm) continue;
    const key = norm.id.toLowerCase();
    const existingByName = Array.from(map.values()).find(
      s => s.name.toLowerCase() === norm.name.toLowerCase()
    );
    if (!map.has(key) && !existingByName) {
      map.set(key, norm);
    }
  }
  return Array.from(map.values());
}

function buildAuthHeaders() {
  const headers = {
    'Accept': 'application/json, text/plain, */*',
    'User-Agent': 'Mozilla/5.0 (compatible; IVASMS-Proxy/1.0)'
  };
  if (IVASMS_API_KEY) {
    headers['Authorization'] = `Bearer ${IVASMS_API_KEY}`;
    headers['X-API-Key'] = IVASMS_API_KEY;
  }
  if (IVASMS_COOKIE) {
    headers['Cookie'] = IVASMS_COOKIE;
  }
  return headers;
}

function appendApiKeyIfNeeded(fullUrl) {
  if (!IVASMS_API_KEY) return fullUrl;
  const parsed = new URL(fullUrl);
  if (!parsed.searchParams.has('api_key') && !parsed.searchParams.has('token')) {
    parsed.searchParams.set('api_key', IVASMS_API_KEY);
  }
  return parsed.toString();
}

async function requestJson(url, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const r = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        ...buildAuthHeaders(),
        ...(options.headers || {})
      }
    });
    const text = await r.text();
    const json = safeJsonParse(text);
    const html = isHtml(text);
    return {
      ok: r.ok && !html && json !== null,
      httpOk: r.ok,
      status: r.status,
      html,
      text,
      json
    };
  } catch (err) {
    return {
      ok: false,
      httpOk: false,
      status: 502,
      html: false,
      text: '',
      json: null,
      error: err.message || 'Network error'
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchFromCandidates(candidatePaths) {
  let lastResp = null;
  for (const relPath of candidatePaths) {
    const baseUrl = `${BASE}${relPath.startsWith('/') ? '' : '/'}${relPath}`;
    const resp = await requestJson(baseUrl);
    lastResp = resp;
    if (resp.ok) return { ...resp, matchedPath: relPath };

    const withKeyUrl = appendApiKeyIfNeeded(baseUrl);
    if (withKeyUrl !== baseUrl) {
      const respWithKey = await requestJson(withKeyUrl);
      lastResp = respWithKey;
      if (respWithKey.ok) return { ...respWithKey, matchedPath: `${relPath} (?api_key)` };
    }
  }
  return lastResp || { ok: false, status: 404, json: null, text: '' };
}

async function fetchDynamicServices() {
  const resp = await fetchFromCandidates([
    '/api/v1/services',
    '/api/services',
    '/services'
  ]);
  if (!resp.ok || !resp.json) return [];

  const arr = findFirstArray(resp.json);
  if (arr.length > 0) return arr;

  if (resp.json.services && typeof resp.json.services === 'object') {
    return Object.entries(resp.json.services).map(([k, v]) =>
      typeof v === 'object' ? { id: k, ...v } : { id: k, name: String(v) }
    );
  }
  return [];
}

async function fetchAllNumbersPages() {
  const combined = [];
  const seen = new Set();
  let lastFailure = null;

  for (let page = 1; page <= 15; page++) {
    const candidates = [
      `/api/v1/numbers?per_page=100&page=${page}`,
      `/api/numbers?per_page=100&page=${page}`,
      page === 1 ? '/api/v1/numbers' : `/api/v1/numbers?page=${page}`,
      page === 1 ? '/numbers' : `/numbers?page=${page}`
    ];

    const resp = await fetchFromCandidates(candidates);
    if (!resp.ok || !resp.json) {
      if (page === 1) {
        lastFailure = resp;
      }
      break;
    }

    const list = findFirstArray(resp.json).filter(item => Boolean(extractNumberValue(item)));
    if (!list.length) break;

    let addedThisPage = 0;
    for (const item of list) {
      const num = extractNumberValue(item);
      const svc = extractServiceValue(item).toLowerCase();
      const ctry = extractCountryLabel(item).toLowerCase();
      const key = `${String(item.id || '')}__${num}__${svc}__${ctry}`;
      if (!seen.has(key)) {
        seen.add(key);
        combined.push(item);
        addedThisPage++;
      }
    }

    if (addedThisPage === 0 || list.length < 100) break;
  }

  if (!combined.length && lastFailure) {
    return { items: [], failure: lastFailure };
  }
  return { items: combined, failure: null };
}

async function fetchFallbackNumbersFromMessages() {
  const resp = await fetchFromCandidates([
    '/api/v1/messages?per_page=100',
    '/api/messages?per_page=100',
    '/messages?per_page=100'
  ]);
  if (!resp.ok || !resp.json) return [];

  const msgs = findFirstArray(resp.json);
  const map = new Map();

  msgs.forEach((m, idx) => {
    const num = extractNumberValue(m);
    if (!num) return;
    const svc = extractServiceValue(m).toLowerCase() || 'all';
    const ctry = extractCountryLabel(m);
    const key = `${num}__${svc}__${ctry.toLowerCase()}`;
    if (!map.has(key)) {
      map.set(key, {
        id: String(m.id || num || idx),
        number: num,
        range_name: ctry,
        service: svc,
        rate: ''
      });
    }
  });

  return Array.from(map.values());
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Admin-Secret');
  if (req.method === 'OPTIONS') return res.status(200).end();

  if (!IVASMS_API_KEY && !IVASMS_COOKIE) {
    return res.status(500).json({
      success: false,
      message: 'Server misconfigured: IVASMS_API_KEY or IVASMS_COOKIE is missing'
    });
  }

  const action = String(req.query?.action || req.body?.action || '').trim();

  try {
    if (action === 'services') {
      const dynamicServices = await fetchDynamicServices();
      let extraFromNumbers = [];
      if (!dynamicServices.length) {
        const paged = await fetchAllNumbersPages();
        extraFromNumbers = (paged.items || [])
          .map(extractServiceValue)
          .filter(Boolean);
      }
      const merged = mergeServices([...dynamicServices, ...extraFromNumbers]);
      return res.status(200).json({ success: true, data: merged });
    }

    if (action === 'getNumber' || action === 'getNumbers') {
      const params = req.method === 'POST' ? req.body : req.query;
      const service = String(params?.service || 'all').trim();
      const country = String(params?.country || 'all').trim();
      const serviceNorm = normalizeServiceKey(service);

      const paged = await fetchAllNumbersPages();
      let normalizedAll = (paged.items || []).map((item, idx) => {
        const num = extractNumberValue(item);
        const countryLabel = extractCountryLabel(item);
        const svcRaw = extractServiceValue(item).toLowerCase();
        const rate = item.a2p_rate ?? item.rate ?? item.price ?? '';
        const currency = item.currency || '';
        return {
          id: String(item.id || num || idx),
          number: num,
          range_name: countryLabel,
          service: svcRaw || 'all',
          rate: rate !== '' ? `${rate} ${currency}`.trim() : ''
        };
      });

      if (!normalizedAll.length) {
        const fromMsgs = await fetchFallbackNumbersFromMessages();
        normalizedAll = fromMsgs.map((item, idx) => ({
          id: String(item.id || item.number || idx),
          number: extractNumberValue(item),
          range_name: extractCountryLabel(item),
          service: String(item.service || 'all').toLowerCase(),
          rate: ''
        }));
      }

      const allCountries = Array.from(
        new Set(normalizedAll.map(n => n.range_name).filter(Boolean))
      );

      // Step 1: Filter by selected service
      const byService =
        serviceNorm === 'all'
          ? normalizedAll
          : normalizedAll.filter(n => matchesService(n.service, service));

      // Countries available for the selected service (fallback to allCountries if empty)
      const serviceCountries = Array.from(
        new Set(byService.map(n => n.range_name).filter(Boolean))
      );
      const countries = serviceCountries.length > 0 ? serviceCountries : allCountries;

      // Step 2: Filter by selected country within that service
      let filtered = byService;
      if (country && country.toLowerCase() !== 'all' && country !== '0') {
        const cLower = country.toLowerCase().trim();
        filtered = byService.filter(
          n =>
            n.range_name.toLowerCase() === cLower ||
            n.range_name.toLowerCase().includes(cLower)
        );
      }

      const first = filtered[0] || null;
      const diagMessage =
        !normalizedAll.length && paged.failure
          ? `Upstream API returned ${paged.failure.status}${paged.failure.html ? ' (HTML/Login page instead of JSON)' : ''}. Check IVASMS_BASE_URL, API key/cookie, or endpoint format.`
          : undefined;

      return res.status(200).json({
        success: true,
        ...(diagMessage ? { message: diagMessage } : {}),
        data: {
          id: first ? first.id : '',
          number: first ? first.number : '',
          range_name: first ? first.range_name : '',
          service: serviceNorm,
          status: first ? 'waiting' : 'empty',
          total: filtered.length,
          countries,
          allCountries,
          numbers: filtered
        }
      });
    }

    if (action === 'getStatus' || action === 'getOtp') {
      const id = String((req.method === 'POST' ? req.body?.id : req.query?.id) || '').trim();
      if (!id) {
        return res.status(400).json({ success: false, message: 'id required' });
      }

      const resp = await fetchFromCandidates([
        `/api/v1/messages?number=${encodeURIComponent(id)}&per_page=20`,
        `/api/messages?number=${encodeURIComponent(id)}&per_page=20`,
        `/messages?number=${encodeURIComponent(id)}&per_page=20`
      ]);

      if (!resp.ok || !resp.json) {
        return res.status(200).json({
          success: true,
          data: { id, status: 'waiting', otp: null }
        });
      }

      const items = findFirstArray(resp.json);
      const match =
        items.find(
          m =>
            String(m.id || '') === id ||
            extractNumberValue(m) === id
        ) || items[0];

      let otp = null;
      let status = 'waiting';
      if (match) {
        const msgText = String(
          match.otp ??
          match.otp_code ??
          match.code ??
          match.message ??
          match.otp_message ??
          match.sms ??
          match.body ??
          ''
        );
        const codeMatch = msgText.match(/\b\d{4,8}\b/);
        if (match.otp || codeMatch) {
          otp = match.otp ? String(match.otp).trim() : codeMatch[0];
          status = 'received';
        }
      }

      return res.status(200).json({
        success: true,
        data: { id, status, otp }
      });
    }

    if (action === 'cancel') {
      const id = String((req.method === 'POST' ? req.body?.id : req.query?.id) || '').trim();
      if (!id) {
        return res.status(400).json({ success: false, message: 'id required' });
      }
      return res.status(200).json({ success: true, data: { id, status: 'cancelled' } });
    }

    if (action === 'balance') {
      const resp = await fetchFromCandidates([
        '/api/v1/statistics',
        '/api/v1/balance',
        '/api/statistics',
        '/statistics'
      ]);

      if (!resp.ok || !resp.json) {
        return res.status(200).json({
          success: false,
          message: `API error (${resp.status}) — check IVASMS_API_KEY / IVASMS_COOKIE in Vercel`
        });
      }

      const earnings = resp.json?.summary?.earnings || resp.json?.data?.summary?.earnings;
      const bal =
        earnings && typeof earnings === 'object'
          ? Object.entries(earnings)
              .map(([cur, val]) => `${val} ${cur}`)
              .join(', ')
          : (resp.json?.balance ?? resp.json?.data?.balance ?? '0.00 USD');

      return res.status(200).json({ success: true, data: { balance: bal } });
    }

    if (action === 'liveOtps') {
      const today = new Date();
      const yyyy = today.getFullYear();
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      const dd = String(today.getDate()).padStart(2, '0');
      const startDate = `${yyyy}-${mm}-${dd}`;

      const resp = await fetchFromCandidates([
        `/api/v1/messages?per_page=50&start_date=${startDate}`,
        `/api/messages?per_page=50&start_date=${startDate}`,
        `/messages?per_page=50&start_date=${startDate}`
      ]);

      if (!resp.ok || !resp.json) {
        return res.status(200).json({
          success: true,
          data: { otp_messages: [] }
        });
      }

      const items = findFirstArray(resp.json);
      const mapped = items.map(m => ({
        phone_number: extractNumberValue(m) || '—',
        otp_message:
          m.message ??
          m.otp_message ??
          m.otp ??
          m.sms ??
          m.body ??
          '—',
        range: extractCountryLabel(m)
      }));

      return res.status(200).json({
        success: true,
        data: { otp_messages: mapped }
      });
    }

    return res.status(400).json({ success: false, message: 'Unknown action' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: err.message || 'Proxy error' });
  }
}

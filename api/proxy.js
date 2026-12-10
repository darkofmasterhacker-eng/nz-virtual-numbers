const IVASMS_API_KEY = process.env.IVASMS_API_KEY || '';
const BASE = (process.env.IVASMS_BASE_URL || 'https://www.ivasms.com').replace(/\/+$/, '');

const SERVICES = [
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

function isHtml(str) {
  return /<\s*(!doctype|html|body|head|center|h1)/i.test(String(str || ''));
}

function extractList(payload) {
  if (!payload || typeof payload !== 'object') return [];
  const options = [
    payload.data,
    payload.numbers,
    payload.messages,
    payload.data?.data,
    payload.data?.numbers,
    payload.data?.messages
  ];
  return options.find(Array.isArray) || [];
}

function extractNumberValue(item) {
  if (!item || typeof item !== 'object') return '';
  return String(
    item.number ||
    item.phone_number ||
    item.phone ||
    item.msisdn ||
    item.did ||
    ''
  ).trim();
}

function extractCountryLabel(item) {
  if (!item || typeof item !== 'object') return 'General';
  const raw =
    item.country_name ||
    item.country ||
    item.range_name ||
    item.range ||
    item.source ||
    'General';
  return String(raw).trim() || 'General';
}

async function fetchIvasV1(pathWithQuery) {
  const url = `${BASE}/api/v1${pathWithQuery}`;
  const r = await fetch(url, {
    method: 'GET',
    headers: {
      'Accept': 'application/json',
      'Authorization': `Bearer ${IVASMS_API_KEY}`,
      'X-API-Key': IVASMS_API_KEY
    }
  });
  const text = await r.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { ok: r.ok, status: r.status, text, json };
}

async function fetchAllNumbersPages() {
  const combined = [];
  const seen = new Set();

  for (let page = 1; page <= 10; page++) {
    const resp = await fetchIvasV1(`/numbers?per_page=100&page=${page}`);
    if (!resp.ok || isHtml(resp.text)) {
      if (page === 1) return { error: resp };
      break;
    }

    const list = extractList(resp.json).filter(item => Boolean(extractNumberValue(item)));
    if (!list.length) break;

    let addedThisPage = 0;
    for (const item of list) {
      const num = extractNumberValue(item);
      const key = `${String(item.id || '')}__${num}`;
      if (!seen.has(key)) {
        seen.add(key);
        combined.push(item);
        addedThisPage++;
      }
    }

    if (addedThisPage === 0 || list.length < 100) break;
  }

  return { items: combined };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Admin-Secret');
  if (req.method === 'OPTIONS') return res.status(200).end();

  if (!IVASMS_API_KEY) {
    return res.status(500).json({ success: false, message: 'Server misconfigured: API key missing' });
  }

  const { action } = req.query;

  try {
    if (action === 'services') {
      return res.status(200).json({ success: true, data: SERVICES });
    }

    if (action === 'getNumber' || action === 'getNumbers') {
      const params = req.method === 'POST' ? req.body : req.query;
      const service = String(params?.service || 'all').toLowerCase().trim();
      const country = String(params?.country || 'all').trim();

      const paged = await fetchAllNumbersPages();
      if (paged.error) {
        return res.status(200).json({
          success: false,
          message: `IVASMS API returned ${paged.error.status}. Verify endpoint & API key permissions.`
        });
      }

      const normalizedAll = (paged.items || []).map((item, idx) => {
        const num = extractNumberValue(item);
        const countryLabel = extractCountryLabel(item);
        const rate = item.a2p_rate ?? item.rate ?? '';
        const currency = item.currency || '';
        return {
          id: String(item.id || num || idx),
          number: num,
          range_name: countryLabel,
          rate: rate !== '' ? `${rate} ${currency}`.trim() : '',
          raw: item
        };
      });

      let serviceScoped = normalizedAll;
      if (service && service !== 'all' && service !== 'ot') {
        const svcObj = SERVICES.find(s => s.id === service);
        const keywords = [service, svcObj?.name?.toLowerCase()].filter(Boolean);
        const svcMatched = normalizedAll.filter(n => {
          const textBlob = JSON.stringify(n.raw || {}).toLowerCase();
          return keywords.some(k => textBlob.includes(k));
        });
        if (svcMatched.length > 0) {
          serviceScoped = svcMatched;
        }
      }

      const countries = Array.from(
        new Set(serviceScoped.map(n => n.range_name).filter(Boolean))
      );

      let filtered = serviceScoped;
      if (country && country !== 'all' && country !== '0') {
        const cLower = country.toLowerCase();
        filtered = serviceScoped.filter(n => n.range_name.toLowerCase() === cLower || n.range_name.toLowerCase().includes(cLower));
      }

      const first = filtered[0] || null;

      return res.status(200).json({
        success: true,
        data: {
          id: first ? first.id : '',
          number: first ? first.number : '',
          range_name: first ? first.range_name : '',
          status: 'waiting',
          total: filtered.length,
          countries,
          numbers: filtered.map(n => ({
            id: n.id,
            number: n.number,
            range_name: n.range_name,
            rate: n.rate
          }))
        }
      });
    }

    if (action === 'getStatus' || action === 'getOtp') {
      const { id } = req.method === 'POST' ? req.body : req.query;
      if (!id) return res.status(400).json({ success: false, message: 'id required' });

      const resp = await fetchIvasV1(`/messages?number=${encodeURIComponent(id)}&per_page=20`);
      if (!resp.ok || isHtml(resp.text)) {
        return res.status(200).json({
          success: true,
          data: { id, status: 'waiting', otp: null }
        });
      }

      const items = extractList(resp.json);
      const match = items.find(m =>
        String(m.id || '') === String(id) ||
        extractNumberValue(m) === String(id)
      ) || items[0];

      let otp = null;
      let status = 'waiting';
      if (match) {
        const msgText = String(match.otp || match.message || match.otp_message || '');
        const codeMatch = msgText.match(/\b\d{4,8}\b/);
        if (codeMatch || match.otp) {
          otp = match.otp || codeMatch[0];
          status = 'received';
        }
      }

      return res.status(200).json({
        success: true,
        data: { id, status, otp }
      });
    }

    if (action === 'cancel') {
      const { id } = req.method === 'POST' ? req.body : req.query;
      if (!id) return res.status(400).json({ success: false, message: 'id required' });
      return res.status(200).json({ success: true, data: { id, status: 'cancelled' } });
    }

    if (action === 'balance') {
      const resp = await fetchIvasV1('/statistics');
      if (!resp.ok || isHtml(resp.text)) {
        return res.status(200).json({
          success: false,
          message: `API error (${resp.status}) — check IVASMS_API_KEY in Vercel`
        });
      }
      const earnings = resp.json?.summary?.earnings;
      const bal = earnings && typeof earnings === 'object'
        ? Object.entries(earnings).map(([cur, val]) => `${val} ${cur}`).join(', ')
        : (resp.json?.balance ?? resp.json?.data?.balance ?? '0.00 USD');
      return res.status(200).json({ success: true, data: { balance: bal } });
    }

    if (action === 'liveOtps') {
      const today = new Date();
      const yyyy = today.getFullYear();
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      const dd = String(today.getDate()).padStart(2, '0');
      const startDate = `${yyyy}-${mm}-${dd}`;

      const resp = await fetchIvasV1(`/messages?per_page=50&start_date=${startDate}`);
      if (!resp.ok || isHtml(resp.text)) {
        return res.status(200).json({
          success: true,
          data: { otp_messages: [] }
        });
      }

      const items = extractList(resp.json);
      const mapped = items.map(m => ({
        phone_number: extractNumberValue(m) || '—',
        otp_message: m.message || m.otp_message || m.otp || '—',
        range: m.range_name || m.source || ''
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

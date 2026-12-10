const DEMO_SERVICES = [
  { id: 'whatsapp', name: 'WhatsApp', icon: 'fab fa-whatsapp', color: '#25D366' },
  { id: 'telegram', name: 'Telegram', icon: 'fab fa-telegram', color: '#0088cc' },
  { id: 'google', name: 'Google', icon: 'fab fa-google', color: '#EA4335' },
  { id: 'facebook', name: 'Facebook', icon: 'fab fa-facebook', color: '#1877F2' },
  { id: 'instagram', name: 'Instagram', icon: 'fab fa-instagram', color: '#E4405F' },
  { id: 'twitter', name: 'Twitter / X', icon: 'fab fa-twitter', color: '#1DA1F2' },
  { id: 'tiktok', name: 'TikTok', icon: 'fab fa-tiktok', color: '#000000' },
  { id: 'snapchat', name: 'Snapchat', icon: 'fab fa-snapchat', color: '#FFFC00' },
  { id: 'discord', name: 'Discord', icon: 'fab fa-discord', color: '#5865F2' },
  { id: 'amazon', name: 'Amazon', icon: 'fab fa-amazon', color: '#FF9900' },
  { id: 'microsoft', name: 'Microsoft', icon: 'fab fa-microsoft', color: '#00A4EF' },
  { id: 'apple', name: 'Apple', icon: 'fab fa-apple', color: '#A2AAAD' },
  { id: 'uber', name: 'Uber', icon: 'fas fa-car', color: '#000000' },
  { id: 'paypal', name: 'PayPal', icon: 'fab fa-paypal', color: '#003087' },
  { id: 'netflix', name: 'Netflix', icon: 'fas fa-film', color: '#E50914' },
  { id: 'spotify', name: 'Spotify', icon: 'fab fa-spotify', color: '#1DB954' },
  { id: 'linkedin', name: 'LinkedIn', icon: 'fab fa-linkedin', color: '#0A66C2' },
  { id: 'yahoo', name: 'Yahoo', icon: 'fab fa-yahoo', color: '#6001D2' },
  { id: 'viber', name: 'Viber', icon: 'fab fa-viber', color: '#7360F2' },
  { id: 'signal', name: 'Signal', icon: 'fas fa-comment-dots', color: '#3A76F0' },
  { id: 'other', name: 'Other / Custom', icon: 'fas fa-sms', color: '#6c757d' }
];

const DEMO_COUNTRIES = [
  { code: 'US', name: 'United States', dial: '+1', flag: '🇺🇸' },
  { code: 'UK', name: 'United Kingdom', dial: '+44', flag: '🇬🇧' },
  { code: 'CA', name: 'Canada', dial: '+1', flag: '🇨🇦' },
  { code: 'AU', name: 'Australia', dial: '+61', flag: '🇦🇺' },
  { code: 'IN', name: 'India', dial: '+91', flag: '🇮🇳' },
  { code: 'PK', name: 'Pakistan', dial: '+92', flag: '🇵🇰' },
  { code: 'BD', name: 'Bangladesh', dial: '+880', flag: '🇧🇩' },
  { code: 'RU', name: 'Russia', dial: '+7', flag: '🇷🇺' },
  { code: 'UA', name: 'Ukraine', dial: '+380', flag: '🇺🇦' },
  { code: 'DE', name: 'Germany', dial: '+49', flag: '🇩🇪' },
  { code: 'FR', name: 'France', dial: '+33', flag: '🇫🇷' },
  { code: 'BR', name: 'Brazil', dial: '+55', flag: '🇧🇷' },
  { code: 'ID', name: 'Indonesia', dial: '+62', flag: '🇮🇩' },
  { code: 'PH', name: 'Philippines', dial: '+63', flag: '🇵🇭' },
  { code: 'AE', name: 'United Arab Emirates', dial: '+971', flag: '🇦🇪' },
  { code: 'SA', name: 'Saudi Arabia', dial: '+966', flag: '🇸🇦' },
  { code: 'TR', name: 'Turkey', dial: '+90', flag: '🇹🇷' },
  { code: 'NG', name: 'Nigeria', dial: '+234', flag: '🇳🇬' },
  { code: 'ZA', name: 'South Africa', dial: '+27', flag: '🇿🇦' },
  { code: 'CN', name: 'China', dial: '+86', flag: '🇨🇳' },
  { code: 'JP', name: 'Japan', dial: '+81', flag: '🇯🇵' },
  { code: 'KR', name: 'South Korea', dial: '+82', flag: '🇰🇷' }
];

function parseBody(rawBody) {
  if (!rawBody) return {};
  if (typeof rawBody === 'object') return rawBody;
  try {
    return JSON.parse(rawBody);
  } catch {
    return {};
  }
}

async function callUpstream(apiUrl, apiKey, path, query = {}) {
  if (!apiUrl || !apiKey) {
    return { ok: false, demo: true, status: 0, data: null };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);

  try {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    const url = new URL(`${apiUrl}${cleanPath}`);

    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && String(v) !== '') {
        url.searchParams.set(k, String(v));
      }
    }

    if (!url.searchParams.has('key') && !url.searchParams.has('api_key')) {
      url.searchParams.set('key', apiKey);
    }

    const resp = await fetch(url.toString(), {
      method: 'GET',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'X-API-Key': apiKey
      }
    });

    const text = await resp.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      json = { raw: text };
    }

    return { ok: resp.ok, demo: false, status: resp.status, data: json };
  } catch (err) {
    return {
      ok: false,
      demo: false,
      status: 502,
      error: err && err.name === 'AbortError' ? 'Upstream timeout' : String(err?.message || err),
      data: null
    };
  } finally {
    clearTimeout(timer);
  }
}

function extractArray(payload, keys = []) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];
  for (const key of keys) {
    if (Array.isArray(payload[key])) return payload[key];
  }
  return [];
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  const apiUrl = String(process.env.IVASMS_API_URL || '').replace(/\/+$/, '');
  const apiKey = String(process.env.IVASMS_API_KEY || '').trim();

  const q = req.query || {};
  const body = parseBody(req.body);
  const action = String(q.action || body.action || '').trim().toLowerCase();
  const service = String(q.service || body.service || '').trim();
  const country = String(q.country || body.country || '').trim();
  const phone = String(q.phone || body.phone || '').trim();
  const rawLimit = Number.parseInt(String(q.limit || body.limit || '50'), 10);
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 200) : 50;

  try {
    if (action === 'services' || action === 'service') {
      if (apiUrl && apiKey) {
        const r = await callUpstream(apiUrl, apiKey, '/services');
        const list = extractArray(r.data, ['data', 'services']);
        if (r.ok && list.length > 0) {
          return res.status(200).json({ success: true, data: list });
        }
      }
      return res.status(200).json({ success: true, data: DEMO_SERVICES, demo: !apiKey });
    }

    if (action === 'countries' || action === 'country') {
      if (apiUrl && apiKey) {
        const r = await callUpstream(apiUrl, apiKey, '/countries');
        const list = extractArray(r.data, ['data', 'countries']);
        if (r.ok && list.length > 0) {
          return res.status(200).json({ success: true, data: list });
        }
      }
      return res.status(200).json({ success: true, data: DEMO_COUNTRIES, demo: !apiKey });
    }

    if (action === 'numbers' || action === 'number' || action === 'getnumber' || action === 'get_number') {
      if (!apiUrl || !apiKey) {
        return res.status(200).json({
          success: true,
          demo: true,
          data: [],
          message: 'Set IVASMS_API_URL and IVASMS_API_KEY in Vercel Environment Variables'
        });
      }

      const params = { service, country };
      let r = await callUpstream(apiUrl, apiKey, '/numbers', params);
      if (!r.ok) r = await callUpstream(apiUrl, apiKey, '/getNumber', params);
      if (!r.ok) r = await callUpstream(apiUrl, apiKey, '/sms', params);

      const numbers = extractArray(r.data, ['data', 'numbers', 'otp_messages']);
      if (!r.ok && numbers.length === 0) {
        return res.status(r.status >= 400 ? r.status : 502).json({
          success: false,
          data: [],
          message: r.error || 'Upstream number request failed',
          upstreamStatus: r.status
        });
      }

      return res.status(200).json({
        success: true,
        data: numbers,
        message: numbers.length ? 'ok' : 'No numbers available for this service/country'
      });
    }

    if (action === 'liveotps' || action === 'liveotp' || action === 'otp' || action === 'sms') {
      if (!apiUrl || !apiKey) {
        return res.status(200).json({ success: true, demo: true, data: [] });
      }

      const today = new Date();
      const dd = String(today.getDate()).padStart(2, '0');
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      const yyyy = today.getFullYear();
      const dateStr = `${dd}/${mm}/${yyyy}`;

      let r = await callUpstream(apiUrl, apiKey, '/sms', { date: dateStr, limit, phone });
      if (!r.ok) r = await callUpstream(apiUrl, apiKey, '/otp', { limit, phone });
      if (!r.ok) r = await callUpstream(apiUrl, apiKey, '/messages', { limit, phone });

      const otps = extractArray(r.data, ['otp_messages', 'data', 'messages']);
      if (!r.ok && otps.length === 0) {
        return res.status(r.status >= 400 ? r.status : 502).json({
          success: false,
          data: [],
          message: r.error || 'Upstream OTP request failed',
          upstreamStatus: r.status
        });
      }

      return res.status(200).json({ success: true, data: otps });
    }

    if (action === 'balance') {
      if (!apiUrl || !apiKey) {
        return res.status(200).json({ success: true, demo: true, balance: null });
      }

      let r = await callUpstream(apiUrl, apiKey, '/balance');
      if (!r.ok) r = await callUpstream(apiUrl, apiKey, '/getBalance');

      const d = r.data && typeof r.data === 'object' ? r.data : {};
      const bal =
        d.balance ??
        (d.data && typeof d.data === 'object' ? d.data.balance : undefined) ??
        d.money ??
        null;

      if (!r.ok && bal === null) {
        return res.status(r.status >= 400 ? r.status : 502).json({
          success: false,
          balance: null,
          message: r.error || 'Upstream balance request failed',
          upstreamStatus: r.status
        });
      }

      return res.status(200).json({ success: true, balance: bal, data: d });
    }

    return res.status(400).json({
      success: false,
      message: 'Unknown action. Use: services, countries, numbers, getNumber, liveOtps, balance'
    });
  } catch (err) {
    console.error('Proxy error:', err);
    return res.status(500).json({
      success: false,
      message: `Proxy error: ${err?.message || 'unknown'}`
    });
  }
};

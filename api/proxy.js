// Unified proxy for IVASMS — keeps API key server-side only
// Supports: ?action=services | countries | numbers | liveOtps | balance | otp

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const apiUrl = (process.env.IVASMS_API_URL || '').replace(/\/$/, '');
  const apiKey = process.env.IVASMS_API_KEY || '';

  const action = (req.query.action || req.body?.action || '').toLowerCase();
  const service = req.query.service || req.body?.service || '';
  const country = req.query.country || req.body?.country || '';
  const phone = req.query.phone || req.body?.phone || '';
  const limit = req.query.limit || req.body?.limit || '50';

  // ---------- Helpers ----------
  function demoServices() {
    return [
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
  }

  function demoCountries() {
    return [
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
  }

  async function callIvasms(path, query = {}) {
    if (!apiUrl || !apiKey) {
      return { ok: false, demo: true, data: null };
    }
    const url = new URL(apiUrl + path);
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
    });
    // some panels accept key as query
    if (!url.searchParams.has('key') && !url.searchParams.has('api_key')) {
      url.searchParams.set('key', apiKey);
    }
    const resp = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'X-API-Key': apiKey
      }
    });
    const text = await resp.text();
    let json = null;
    try { json = JSON.parse(text); } catch (_) { json = { raw: text }; }
    return { ok: resp.ok, status: resp.status, data: json };
  }

  try {
    // ========== SERVICES ==========
    if (action === 'services' || action === 'service') {
      // Try upstream first, fallback to static list
      if (apiUrl && apiKey) {
        const r = await callIvasms('/services');
        if (r.ok && r.data) {
          let list = r.data.data || r.data.services || r.data || [];
          if (!Array.isArray(list)) list = [];
          if (list.length) {
            return res.status(200).json({ success: true, data: list });
          }
        }
      }
      return res.status(200).json({ success: true, data: demoServices(), demo: !apiKey });
    }

    // ========== COUNTRIES ==========
    if (action === 'countries' || action === 'country') {
      if (apiUrl && apiKey) {
        const r = await callIvasms('/countries');
        if (r.ok && r.data) {
          let list = r.data.data || r.data.countries || r.data || [];
          if (!Array.isArray(list)) list = [];
          if (list.length) {
            return res.status(200).json({ success: true, data: list });
          }
        }
      }
      return res.status(200).json({ success: true, data: demoCountries(), demo: !apiKey });
    }

    // ========== NUMBERS ==========
    if (action === 'numbers' || action === 'number' || action === 'getnumber') {
      if (!service) {
        return res.status(400).json({ success: false, message: 'service required' });
      }
      if (apiUrl && apiKey) {
        // Common IVASMS-style paths — try a few
        let r = await callIvasms('/numbers', { service, country });
        if (!r.ok) r = await callIvasms('/getNumber', { service, country });
        if (!r.ok) r = await callIvasms('/sms', { service, country });

        let numbers = [];
        const d = r.data || {};
        if (Array.isArray(d)) numbers = d;
        else if (Array.isArray(d.data)) numbers = d.data;
        else if (Array.isArray(d.numbers)) numbers = d.numbers;
        else if (Array.isArray(d.otp_messages)) numbers = d.otp_messages;

        return res.status(200).json({
          success: true,
          data: numbers,
          message: numbers.length ? 'ok' : 'No numbers available for this service/country'
        });
      }
      return res.status(200).json({
        success: true,
        demo: true,
        data: [],
        message: 'Set IVASMS_API_URL and IVASMS_API_KEY in Vercel env'
      });
    }

    // ========== LIVE OTPs ==========
    if (action === 'liveotps' || action === 'liveotp' || action === 'otp' || action === 'sms') {
      if (apiUrl && apiKey) {
        const today = new Date();
        const dd = String(today.getDate()).padStart(2, '0');
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const yyyy = today.getFullYear();
        const dateStr = `${dd}/${mm}/${yyyy}`;

        let r = await callIvasms('/sms', { date: dateStr, limit, phone });
        if (!r.ok) r = await callIvasms('/otp', { limit, phone });
        if (!r.ok) r = await callIvasms('/messages', { limit });

        let otps = [];
        const d = r.data || {};
        if (Array.isArray(d)) otps = d;
        else if (Array.isArray(d.otp_messages)) otps = d.otp_messages;
        else if (Array.isArray(d.data)) otps = d.data;
        else if (Array.isArray(d.messages)) otps = d.messages;

        return res.status(200).json({ success: true, data: otps });
      }
      return res.status(200).json({ success: true, demo: true, data: [] });
    }

    // ========== BALANCE ==========
    if (action === 'balance') {
      if (apiUrl && apiKey) {
        let r = await callIvasms('/balance');
        if (!r.ok) r = await callIvasms('/getBalance');
        const d = r.data || {};
        const bal = d.balance ?? d.data?.balance ?? d.money ?? null;
        return res.status(200).json({ success: true, balance: bal, data: d });
      }
      return res.status(200).json({ success: true, demo: true, balance: null });
    }

    // Unknown action
    return res.status(400).json({
      success: false,
      message: 'Unknown action. Use: services, countries, numbers, liveOtps, balance'
    });
  } catch (err) {
    console.error('Proxy error:', err);
    return res.status(500).json({
      success: false,
      message: 'Proxy error: ' + (err.message || 'unknown')
    });
  }
}

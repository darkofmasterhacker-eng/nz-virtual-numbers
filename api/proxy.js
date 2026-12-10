module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const apiUrl = String(process.env.IVASMS_API_URL || '').replace(/\/$/, '');
  const apiKey = String(process.env.IVASMS_API_KEY || '');

  const q = req.query || {};
  const body = req.body || {};
  const action = String(q.action || body.action || '').toLowerCase();
  const service = q.service || body.service || '';
  const country = q.country || body.country || '';
  const phone = q.phone || body.phone || '';
  const limit = q.limit || body.limit || '50';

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

  async function callIvasms(path, query) {
    if (!apiUrl || !apiKey) return { ok: false, demo: true, data: null };
    try {
      const url = new URL(apiUrl + path);
      Object.keys(query || {}).forEach(function (k) {
        var v = query[k];
        if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
      });
      if (!url.searchParams.has('key') && !url.searchParams.has('api_key')) {
        url.searchParams.set('key', apiKey);
      }
      var resp = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: 'Bearer ' + apiKey,
          'X-API-Key': apiKey
        }
      });
      var text = await resp.text();
      var json = null;
      try { json = JSON.parse(text); } catch (e) { json = { raw: text }; }
      return { ok: resp.ok, status: resp.status, data: json };
    } catch (e) {
      return { ok: false, error: String(e.message || e), data: null };
    }
  }

  try {
    if (action === 'services' || action === 'service') {
      if (apiUrl && apiKey) {
        var r = await callIvasms('/services', {});
        if (r.ok && r.data) {
          var list = r.data.data || r.data.services || r.data || [];
          if (!Array.isArray(list)) list = [];
          if (list.length) return res.status(200).json({ success: true, data: list });
        }
      }
      return res.status(200).json({ success: true, data: demoServices(), demo: !apiKey });
    }

    if (action === 'countries' || action === 'country') {
      if (apiUrl && apiKey) {
        var r2 = await callIvasms('/countries', {});
        if (r2.ok && r2.data) {
          var list2 = r2.data.data || r2.data.countries || r2.data || [];
          if (!Array.isArray(list2)) list2 = [];
          if (list2.length) return res.status(200).json({ success: true, data: list2 });
        }
      }
      return res.status(200).json({ success: true, data: demoCountries(), demo: !apiKey });
    }

    if (action === 'numbers' || action === 'number' || action === 'getnumber' || action === 'get_number') {
      if (apiUrl && apiKey) {
        var r3 = await callIvasms('/numbers', { service: service, country: country });
        if (!r3.ok) r3 = await callIvasms('/getNumber', { service: service, country: country });
        if (!r3.ok) r3 = await callIvasms('/sms', { service: service, country: country });

        var numbers = [];
        var d = r3.data || {};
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
        message: 'Set IVASMS_API_URL and IVASMS_API_KEY in Vercel Environment Variables'
      });
    }

    if (action === 'liveotps' || action === 'liveotp' || action === 'otp' || action === 'sms') {
      if (apiUrl && apiKey) {
        var today = new Date();
        var dd = String(today.getDate()).padStart(2, '0');
        var mm = String(today.getMonth() + 1).padStart(2, '0');
        var yyyy = today.getFullYear();
        var dateStr = dd + '/' + mm + '/' + yyyy;

        var r4 = await callIvasms('/sms', { date: dateStr, limit: limit, phone: phone });
        if (!r4.ok) r4 = await callIvasms('/otp', { limit: limit, phone: phone });
        if (!r4.ok) r4 = await callIvasms('/messages', { limit: limit });

        var otps = [];
        var d4 = r4.data || {};
        if (Array.isArray(d4)) otps = d4;
        else if (Array.isArray(d4.otp_messages)) otps = d4.otp_messages;
        else if (Array.isArray(d4.data)) otps = d4.data;
        else if (Array.isArray(d4.messages)) otps = d4.messages;

        return res.status(200).json({ success: true, data: otps });
      }
      return res.status(200).json({ success: true, demo: true, data: [] });
    }

    if (action === 'balance') {
      if (apiUrl && apiKey) {
        var r5 = await callIvasms('/balance', {});
        if (!r5.ok) r5 = await callIvasms('/getBalance', {});
        var d5 = r5.data || {};
        var bal = d5.balance != null ? d5.balance : (d5.data && d5.data.balance != null ? d5.data.balance : (d5.money != null ? d5.money : null));
        return res.status(200).json({ success: true, balance: bal, data: d5 });
      }
      return res.status(200).json({ success: true, demo: true, balance: null });
    }

    return res.status(400).json({
      success: false,
      message: 'Unknown action. Use: services, countries, numbers, getNumber, liveOtps, balance'
    });
  } catch (err) {
    console.error('Proxy error:', err);
    return res.status(500).json({
      success: false,
      message: 'Proxy error: ' + (err && err.message ? err.message : 'unknown')
    });
  }
};

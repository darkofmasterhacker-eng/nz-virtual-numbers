const IVASMS_API_KEY = process.env.IVASMS_API_KEY || '';
const BASE = process.env.IVASMS_BASE_URL || 'https://www.ivasms.com';

const SERVICES = [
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

export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Admin-Secret');
  if (req.method === 'OPTIONS') return res.status(200).end();

  if (!IVASMS_API_KEY) {
    return res.status(500).json({ success: false, message: 'Server misconfigured: API key missing' });
  }

  const { action } = req.query;

  try {
    // List services (local, no external call)
    if (action === 'services') {
      return res.status(200).json({ success: true, data: SERVICES });
    }

    // Get number for service
    if (action === 'getNumber') {
      const { service, country } = req.method === 'POST' ? req.body : req.query;
      if (!service) return res.status(400).json({ success: false, message: 'service required' });

      // Try common ivasms / sms-activate style endpoints
      // Adjust base path after you test your exact panel API
      const url = `${BASE}/stubs/handler_api.php?api_key=${IVASMS_API_KEY}&action=getNumber&service=${encodeURIComponent(service)}&country=${encodeURIComponent(country || '0')}`;

      const r = await fetch(url, { method: 'GET', headers: { 'Accept': 'application/json' } });
      const text = await r.text();
      let data;
      try { data = JSON.parse(text); } catch { data = { raw: text }; }

      // Fallback parse for ACCESS_NUMBER:id:number style
      if (typeof data === 'string' || data.raw) {
        const raw = data.raw || data;
        if (String(raw).startsWith('ACCESS_NUMBER')) {
          const parts = String(raw).split(':');
          return res.status(200).json({
            success: true,
            data: { id: parts[1], number: parts[2], service, status: 'waiting' }
          });
        }
      }

      return res.status(200).json({ success: true, data });
    }

    // Poll status / get OTP
    if (action === 'getStatus' || action === 'getOtp') {
      const { id } = req.method === 'POST' ? req.body : req.query;
      if (!id) return res.status(400).json({ success: false, message: 'id required' });

      const url = `${BASE}/stubs/handler_api.php?api_key=${IVASMS_API_KEY}&action=getStatus&id=${encodeURIComponent(id)}`;
      const r = await fetch(url, { method: 'GET' });
      const text = await r.text();

      let otp = null;
      let status = 'waiting';
      if (String(text).startsWith('STATUS_OK')) {
        otp = String(text).split(':')[1];
        status = 'received';
      } else if (String(text).includes('STATUS_WAIT')) {
        status = 'waiting';
      } else if (String(text).includes('STATUS_CANCEL')) {
        status = 'cancelled';
      }

      return res.status(200).json({
        success: true,
        data: { id, status, otp, raw: text }
      });
    }

    // Cancel number
    if (action === 'cancel') {
      const { id } = req.method === 'POST' ? req.body : req.query;
      if (!id) return res.status(400).json({ success: false, message: 'id required' });
      const url = `${BASE}/stubs/handler_api.php?api_key=${IVASMS_API_KEY}&action=setStatus&id=${encodeURIComponent(id)}&status=8`;
      const r = await fetch(url);
      const text = await r.text();
      return res.status(200).json({ success: true, data: { raw: text } });
    }

    // Balance check
    if (action === 'balance') {
      const url = `${BASE}/stubs/handler_api.php?api_key=${IVASMS_API_KEY}&action=getBalance`;
      const r = await fetch(url);
      const text = await r.text();
      return res.status(200).json({ success: true, data: { balance: text } });
    }

    // Live OTPs (today) — uses legacy scrape style if available
    if (action === 'liveOtps') {
      const today = new Date();
      const dd = String(today.getDate()).padStart(2, '0');
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      const yyyy = today.getFullYear();
      const dateStr = `${dd}/${mm}/${yyyy}`;

      // Try common path; if your panel has different endpoint change here
      const url = `${BASE}/api/sms?date=${dateStr}&limit=30`;
      try {
        const r = await fetch(url, {
          headers: {
            'Authorization': `Bearer ${IVASMS_API_KEY}`,
            'X-API-Key': IVASMS_API_KEY
          }
        });
        const data = await r.json();
        return res.status(200).json({ success: true, data });
      } catch (e) {
        return res.status(200).json({ success: true, data: { otp_messages: [], note: 'Live feed endpoint adjust required' } });
      }
    }

    return res.status(400).json({ success: false, message: 'Unknown action' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: err.message || 'Proxy error' });
  }
}

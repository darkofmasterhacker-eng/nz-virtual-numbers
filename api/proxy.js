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

function isHtml(str) {
  return /<\s*(!doctype|html|body|head|center|h1)/i.test(String(str || ''));
}

async function fetchIvasV1(pathWithQuery) {
  const url = `${BASE}${pathWithQuery}`;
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

    if (action === 'getNumber') {
      const { service, country } = req.method === 'POST' ? req.body : req.query;
      if (!service) return res.status(400).json({ success: false, message: 'service required' });

      const queryStr = `/api/v1/messages?per_page=20&service=${encodeURIComponent(service)}&country=${encodeURIComponent(country || '0')}`;
      const resp = await fetchIvasV1(queryStr);

      if (!resp.ok || isHtml(resp.text)) {
        return res.status(resp.status === 200 ? 502 : resp.status).json({
          success: false,
          message: `IVASMS API returned ${resp.status}. Verify endpoint & API key permissions.`
        });
      }

      const list = resp.json?.data || resp.json?.messages || [];
      if (Array.isArray(list) && list.length > 0) {
        const first = list[0];
        return res.status(200).json({
          success: true,
          data: {
            id: first.id || first.number || String(Date.now()),
            number: first.number || first.phone_number || '',
            service,
            status: 'waiting'
          }
        });
      }

      return res.status(200).json({
        success: false,
        message: resp.json?.message || 'No number available right now. Try another service.'
      });
    }

    if (action === 'getStatus' || action === 'getOtp') {
      const { id } = req.method === 'POST' ? req.body : req.query;
      if (!id) return res.status(400).json({ success: false, message: 'id required' });

      const resp = await fetchIvasV1('/api/v1/messages?per_page=50');
      if (!resp.ok || isHtml(resp.text)) {
        return res.status(200).json({
          success: true,
          data: { id, status: 'waiting', otp: null }
        });
      }

      const items = resp.json?.data || resp.json?.messages || [];
      const match = Array.isArray(items)
        ? items.find(m => String(m.id || '') === String(id) || String(m.number || m.phone_number || '') === String(id))
        : null;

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
      const resp = await fetchIvasV1('/api/v1/messages?per_page=1');
      if (!resp.ok || isHtml(resp.text)) {
        return res.status(200).json({
          success: false,
          message: `API error (${resp.status}) — check IVASMS_API_KEY in Vercel`
        });
      }
      const bal = resp.json?.balance ?? resp.json?.data?.balance ?? 'Connected (check IVASMS portal)';
      return res.status(200).json({ success: true, data: { balance: bal } });
    }

    if (action === 'liveOtps') {
      const today = new Date();
      const yyyy = today.getFullYear();
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      const dd = String(today.getDate()).padStart(2, '0');
      const startDate = `${yyyy}-${mm}-${dd}`;

      const resp = await fetchIvasV1(`/api/v1/messages?per_page=50&start_date=${startDate}`);
      if (!resp.ok || isHtml(resp.text)) {
        return res.status(200).json({
          success: true,
          data: { otp_messages: [] }
        });
      }

      const items = resp.json?.data || resp.json?.messages || [];
      return res.status(200).json({
        success: true,
        data: { otp_messages: Array.isArray(items) ? items : [] }
      });
    }

    return res.status(400).json({ success: false, message: 'Unknown action' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: err.message || 'Proxy error' });
  }
}

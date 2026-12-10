// Secure live OTP / SMS proxy
// Keeps IVASMS credentials server-side only

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const apiUrl = process.env.IVASMS_API_URL;
  const apiKey = process.env.IVASMS_API_KEY;

  if (!apiUrl || !apiKey) {
    return res.status(200).json({
      success: true,
      demo: true,
      data: [],
      message: 'Demo mode active'
    });
  }

  try {
    if (req.method === 'GET') {
      // Fetch recent / live OTPs
      // Adjust endpoint to match your IVASMS panel (common: /sms?date=DD/MM/YYYY or /otp)
      const today = new Date();
      const dd = String(today.getDate()).padStart(2, '0');
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      const yyyy = today.getFullYear();
      const dateStr = `${dd}/${mm}/${yyyy}`;

      const url = new URL(apiUrl.replace(/\/$/, '') + '/sms');
      url.searchParams.set('date', dateStr);
      url.searchParams.set('limit', req.query.limit || '50');
      if (req.query.phone) url.searchParams.set('phone', req.query.phone);
      if (req.query.number) url.searchParams.set('number', req.query.number);

      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'X-API-Key': apiKey,
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        return res.status(200).json({ success: true, data: [] });
      }

      const data = await response.json();
      let otps = [];
      if (data.otp_messages && Array.isArray(data.otp_messages)) {
        otps = data.otp_messages;
      } else if (data.data && Array.isArray(data.data)) {
        otps = data.data;
      } else if (Array.isArray(data)) {
        otps = data;
      }

      return res.status(200).json({
        success: true,
        data: otps
      });
    }

    // POST - request a specific number / start listening
    if (req.method === 'POST') {
      const body = req.body || {};
      const { phone, service, country } = body;

      // Forward to your IVASMS order / getNumber endpoint if available
      // Adjust according to your actual API
      const url = apiUrl.replace(/\/$/, '') + '/order';
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
          'X-API-Key': apiKey
        },
        body: JSON.stringify({ phone, service, country })
      });

      const data = await response.json().catch(() => ({}));
      return res.status(200).json({
        success: response.ok,
        data
      });
    }

    return res.status(405).json({ success: false, message: 'Method not allowed' });
  } catch (err) {
    console.error('OTP proxy error:', err);
    return res.status(500).json({
      success: false,
      message: 'OTP service temporarily unavailable'
    });
  }
}

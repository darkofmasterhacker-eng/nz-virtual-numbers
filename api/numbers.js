// Secure proxy for fetching available numbers from IVASMS
// API key stays on server only

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  const apiUrl = process.env.IVASMS_API_URL;
  const apiKey = process.env.IVASMS_API_KEY;

  if (!apiUrl || !apiKey) {
    // Fallback demo mode when env not set (for local testing)
    return res.status(200).json({
      success: true,
      demo: true,
      message: 'Demo mode - set IVASMS_API_URL and IVASMS_API_KEY in Vercel env',
      data: []
    });
  }

  try {
    const { service, country } = req.method === 'GET' ? req.query : (req.body || {});

    if (!service) {
      return res.status(400).json({ success: false, message: 'Service is required' });
    }

    // Call your IVASMS API. Adjust path/params according to your exact IVASMS endpoint.
    // Common patterns:
    // GET /numbers?service=whatsapp&country=US
    // or POST with body
    const url = new URL(apiUrl.replace(/\/$/, '') + '/numbers');
    if (service) url.searchParams.set('service', service);
    if (country) url.searchParams.set('country', country);
    url.searchParams.set('key', apiKey); // some panels use ?key=

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'X-API-Key': apiKey,
        'Accept': 'application/json'
      }
    });

    if (!response.ok) {
      const text = await response.text();
      console.error('IVASMS numbers error:', response.status, text);
      return res.status(200).json({
        success: true,
        data: [],
        message: 'No numbers available for this service/country right now'
      });
    }

    const data = await response.json();

    // Normalize response so frontend always gets array of numbers
    let numbers = [];
    if (Array.isArray(data)) {
      numbers = data;
    } else if (data.data && Array.isArray(data.data)) {
      numbers = data.data;
    } else if (data.numbers && Array.isArray(data.numbers)) {
      numbers = data.numbers;
    } else if (data.otp_messages) {
      numbers = data.otp_messages;
    }

    return res.status(200).json({
      success: true,
      data: numbers
    });
  } catch (err) {
    console.error('Numbers proxy error:', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch numbers. Please try again later.'
    });
  }
}

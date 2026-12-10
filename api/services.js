// Secure proxy - never expose IVASMS credentials to client
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  try {
    // Common services used by IVASMS / virtual number panels
    // You can expand this list or pull dynamically if your IVASMS supports it
    const services = [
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
      { id: 'wechat', name: 'WeChat', icon: 'fab fa-weixin', color: '#07C160' },
      { id: 'line', name: 'LINE', icon: 'fab fa-line', color: '#00C300' },
      { id: 'other', name: 'Other / Custom', icon: 'fas fa-sms', color: '#6c757d' }
    ];

    return res.status(200).json({
      success: true,
      data: services
    });
  } catch (err) {
    console.error('Services error:', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
}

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
    // Popular countries for virtual numbers
    const countries = [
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
      { code: 'IT', name: 'Italy', dial: '+39', flag: '🇮🇹' },
      { code: 'ES', name: 'Spain', dial: '+34', flag: '🇪🇸' },
      { code: 'NL', name: 'Netherlands', dial: '+31', flag: '🇳🇱' },
      { code: 'SE', name: 'Sweden', dial: '+46', flag: '🇸🇪' },
      { code: 'PL', name: 'Poland', dial: '+48', flag: '🇵🇱' },
      { code: 'BR', name: 'Brazil', dial: '+55', flag: '🇧🇷' },
      { code: 'MX', name: 'Mexico', dial: '+52', flag: '🇲🇽' },
      { code: 'AR', name: 'Argentina', dial: '+54', flag: '🇦🇷' },
      { code: 'ID', name: 'Indonesia', dial: '+62', flag: '🇮🇩' },
      { code: 'PH', name: 'Philippines', dial: '+63', flag: '🇵🇭' },
      { code: 'VN', name: 'Vietnam', dial: '+84', flag: '🇻🇳' },
      { code: 'TH', name: 'Thailand', dial: '+66', flag: '🇹🇭' },
      { code: 'MY', name: 'Malaysia', dial: '+60', flag: '🇲🇾' },
      { code: 'SG', name: 'Singapore', dial: '+65', flag: '🇸🇬' },
      { code: 'AE', name: 'United Arab Emirates', dial: '+971', flag: '🇦🇪' },
      { code: 'SA', name: 'Saudi Arabia', dial: '+966', flag: '🇸🇦' },
      { code: 'TR', name: 'Turkey', dial: '+90', flag: '🇹🇷' },
      { code: 'EG', name: 'Egypt', dial: '+20', flag: '🇪🇬' },
      { code: 'NG', name: 'Nigeria', dial: '+234', flag: '🇳🇬' },
      { code: 'ZA', name: 'South Africa', dial: '+27', flag: '🇿🇦' },
      { code: 'KE', name: 'Kenya', dial: '+254', flag: '🇰🇪' },
      { code: 'CN', name: 'China', dial: '+86', flag: '🇨🇳' },
      { code: 'JP', name: 'Japan', dial: '+81', flag: '🇯🇵' },
      { code: 'KR', name: 'South Korea', dial: '+82', flag: '🇰🇷' },
      { code: 'HK', name: 'Hong Kong', dial: '+852', flag: '🇭🇰' },
      { code: 'TW', name: 'Taiwan', dial: '+886', flag: '🇹🇼' }
    ];

    return res.status(200).json({
      success: true,
      data: countries
    });
  } catch (err) {
    console.error('Countries error:', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
}

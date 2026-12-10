# NZ Virtual Numbers

**Premium Virtual SMS / OTP Platform**  
Developer: **Nawab Zada Hacker ☠️🦅**

---

## Features

- 🔒 **WhatsApp Channel Lock Gate** — users must follow channels before using the tool
- 📱 **Service + Country selector** — WhatsApp, Telegram, Google, Facebook... 20+ services
- 🌍 **40+ Countries** list
- 📡 **Live OTP feed** (polls your IVASMS API every 8s)
- 👤 **User login / register** (Firebase Auth)
- 📋 **Per-user number history** saved in Firebase
- 🛡️ **Hidden Admin Panel** at `/admin-nzx7k9p2q/`
  - Users list + IP + numbers used count
  - Visitor IP log
  - Full number usage log
- 🔐 **IVASMS API key stays on server only** (Vercel serverless proxy)
- 🎨 **VIP dark theme** — fast on mobile & desktop
- 📈 **SEO ready** — meta tags, structured data, blog section

---

## Project Structure

```
nz-virtual-numbers/
├── index.html                 # Main site
├── css/style.css
├── js/
│   ├── firebase-config.js
│   └── app.js
├── api/
│   ├── services.js            # Service list (server)
│   ├── countries.js
│   ├── numbers.js             # Proxy → IVASMS (API key hidden)
│   └── otp.js                 # Live OTP proxy
├── admin-nzx7k9p2q/
│   └── index.html             # Hidden admin panel
├── package.json
├── vercel.json
├── .env.example
├── FIREBASE_RULES.md
└── README.md
```

---

## Deploy on Vercel (step by step)

### 1. Push to GitHub
```bash
cd nz-virtual-numbers
git init
git add .
git commit -m "NZ Virtual Numbers initial"
git branch -M main
git remote add origin https://github.com/YOUR_USER/nz-virtual-numbers.git
git push -u origin main
```

### 2. Import to Vercel
- Go to [vercel.com](https://vercel.com) → New Project → Import the repo
- Framework Preset: **Other**
- Root Directory: leave default

### 3. Environment Variables (IMPORTANT)
In Vercel → Project → Settings → Environment Variables add:

| Name             | Value                          |
|------------------|--------------------------------|
| `IVASMS_API_URL` | Your IVASMS API base URL       |
| `IVASMS_API_KEY` | Your secret API key / token    |

Example:
```
IVASMS_API_URL = https://your-ivasms-instance.com
IVASMS_API_KEY = xxxxx-secret-xxxxx
```

> Adjust the path inside `api/numbers.js` and `api/otp.js` if your IVASMS endpoint is different (e.g. `/sms`, `/getNumber`, etc.)

### 4. Firebase Setup
1. Open [Firebase Console](https://console.firebase.google.com) → project `nz-virtual-numbers`
2. **Authentication** → Sign-in method → enable **Email/Password**
3. **Realtime Database** → create database (start in locked mode)
4. Open **Rules** tab → paste the rules from `FIREBASE_RULES.md` → Publish
5. Create your admin user in Authentication (your Gmail + password)
6. Copy the admin UID → go to Database → Data → add:
   ```
   admins / <UID> = true
   ```

### 5. Admin Panel
Open: `https://YOUR_DOMAIN/admin-nzx7k9p2q/`

Login with the Gmail + password you created in Firebase Auth.

---

## Local testing

```bash
npm install -g vercel
vercel dev
```

Set env vars in Vercel dashboard or create `.env` (not committed).

---

## Customizing IVASMS integration

Your IVASMS panel API may differ slightly. Edit these two files:

- `api/numbers.js` — how available numbers are fetched
- `api/otp.js` — how live SMS / OTP list is fetched

Common patterns already handled:
- `/sms?date=DD/MM/YYYY`
- `/numbers?service=...&country=...`
- Response shapes: `otp_messages`, `data`, `numbers`, raw array

---

## Security checklist

- [x] API key only in Vercel env (never in frontend)
- [x] Admin path obfuscated
- [x] Admin page `noindex`
- [x] Firebase rules restrict data access
- [x] Auth required for history write
- [x] CORS + security headers in vercel.json

---

## Developer

**Nawab Zada Hacker ☠️🦅**  
NZ Virtual Numbers Site

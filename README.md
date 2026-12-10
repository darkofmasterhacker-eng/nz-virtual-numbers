# NZ Virtual Numbers Site
**Developer: Nawab Zada Hacker ☠️🦅**

## Features
- Tool lock screen → Follow 3 WhatsApp channels → Verify → Unlock
- User login / register (Firebase Auth)
- Services → Get number → Live OTP
- User number history
- Live OTP side feed
- Blog + About + Privacy (SEO)
- robots.txt + sitemap.xml
- Hidden admin (hard path + Firebase Gmail login only)
- API key server-side only (Vercel)

## Unlock gate
On first visit user sees:
- **Tool Locked 🔒**
- Follow my WhatsApp channels…
- 3 channel buttons
- Verify & Unlock Tool

After verify, unlock is saved in localStorage.

## Admin (hidden)
Path: `/nz-x7k9m2p/`  
Login: Firebase Email/Password (create admin user in Firebase Console).  
No password stored in code. Role `admin` in database.

## Deploy
1. Enable Firebase Auth Email/Password
2. Paste rules from FIREBASE_RULES.md
3. Vercel env: `IVASMS_API_KEY` = your sk_live key
4. Push to GitHub → Import on Vercel

## SEO
- Meta title, description, keywords
- Open Graph + Twitter cards
- JSON-LD schema
- Blog articles
- sitemap.xml + robots.txt

PRINCESS PAIRING SITE — PINK / BLACK GLASS EDITION

Files:
- index.html
- style.css
- app.js

IMPORTANT:
This is a separate website frontend. Do not put it inside your WhatsApp bot repository unless you deliberately want it there.
The site uses the existing Railway bot API endpoints:
  GET  /api/status
  POST /api/pair   body: {"number":"2348012345678"}

Before uploading:
1. Deploy the Princess Bot backend on Railway and make sure its API is running.
2. In app.js, replace:
   https://YOUR-RAILWAY-APP.up.railway.app
   with your real Railway public domain (no trailing slash).
3. Upload these site files to a static website host.

The pairing code is requested from the actual Railway bot backend. The 90-second on-page timer is only a helpful prompt to enter the code promptly; it does not guarantee WhatsApp's exact code expiration time.

LIVE COUNTER:
The page reads the actual API status. The current backend reports linked WhatsApp session/account count (typically 0 or 1 for a single-session bot), not website visitors or a fake count of people online. To support multiple separate WhatsApp sessions, the bot backend would need a multi-session architecture.

RAILWAY VOLUME:
Attach a Railway persistent volume to the bot service and mount it at /data, matching the bot's configured data/auth paths. The volume stores bot session files; it is not where the website frontend is deployed.

TERMUX QUICK PREVIEW:
1. Install Termux and unzip this ZIP.
2. Open Termux and navigate to the extracted folder, for example:
   cd /storage/emulated/0/Download/princess-pairing-site-pink-black
   (If Android storage is not accessible yet, run: termux-setup-storage)
3. Install a small local web server:
   pkg update
   pkg install python
4. Preview:
   python -m http.server 8080
5. On the same phone, open http://127.0.0.1:8080 in your browser.

Termux preview is local only. For a permanent public link, upload the site files to a static hosting provider such as GitHub Pages, Vercel, or Netlify. Then the website can call your Railway API domain.

SECURITY:
Do not share pairing codes. Keep Railway logs and credentials private. Configure PAIRING_SITE_ORIGIN on Railway to your final website origin once you know it; "*" is only a temporary permissive setting for testing.

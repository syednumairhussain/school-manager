# School Manager

A small, offline-friendly school app: **students, attendance and fees**.
Built with plain HTML/CSS/JS — no build step, no server, no accounts, and
**nothing is uploaded anywhere**.

## Live app

- Web app: **https://syednumairhussain.github.io/school-manager/**
- Android APK: **https://syednumairhussain.github.io/school-manager/SchoolManager.apk**

## Features

- 👥 Students — name, class, roll no, phone, monthly fee
- 📋 Attendance — mark Present / Absent / Leave per day and class
- 💳 Fees — record payments, see monthly totals
- 📊 Dashboard — student count, today’s attendance, this month’s collection
- 📱 Installable on a phone’s home screen (PWA)
- 💾 Data is saved in the browser on the device (`localStorage`)
- ⬇️ Export / ⬆️ Import a JSON backup (move data between devices)

## Open it on this laptop

Double-click `start-server.bat`, then open:

```
http://localhost:8080
```

(Or any static server: `py -m http.server 8080` in this folder.)

## Open it on your phone (same Wi-Fi)

1. Make sure the laptop is on and `start-server.bat` is running.
2. On the phone, open Chrome and go to:

   ```
   http://192.168.100.106:8080
   ```

   Find the laptop’s current IP with `ipconfig` if it changes.
3. Chrome menu → **Add to Home screen**.

> The `192.168.x.x` address is a local (not HTTPS) address, so the phone can
> only use the app while it can reach the laptop. For a truly offline install
> on the phone, host the folder on an HTTPS static host (optional).

## Files

```
school-app/
├─ index.html              app shell
├─ style.css               mobile-first styles (+ dark mode)
├─ app.js                  all logic and data handling
├─ manifest.webmanifest    PWA metadata
├─ sw.js                   offline cache (service worker)
├─ icons/                  app icons (SVG + 192/512 PNG)
└─ start-server.bat        quick local server for Windows
```

## Data & backup

All data lives in the browser storage of whichever device you use. Use
**Settings → Export backup** regularly. Importing a backup replaces the
current data.

To move from laptop to phone: export on the laptop, then open the app on the
phone and import the same JSON file.

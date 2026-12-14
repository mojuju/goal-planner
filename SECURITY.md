# Security notes — Goal Planner

A review of how the app and the AI server protect users, and what is still a known limit.

## App (docs/index.html)

| Area | What is in place |
|---|---|
| Data storage | A working copy stays on the device. When accounts are on, a backup goes to Firebase Firestore under the user's own ID. |
| Cross-site scripting | Every value from the user, backups, the AI or image search is escaped before it is shown (`esc()` / `textContent`). Tested with a malicious backup containing `<img onerror>` and `<script>` — nothing ran. |
| Content Security Policy | Scripts only from the app itself and cdnjs; images only from the app, `data:` and `blob:`; network requests only to the app, `*.workers.dev` (your AI server) and the Anthropic API; no plugins, no `<base>` changes, no form posts. |
| Restored backups | Checked and cleaned on import: photos must be real image data, numbers are forced to numbers, dates and units validated, text lengths capped. |
| AI keys | When the app ships with `AI_SERVER_DEFAULT`, the personal-key field is hidden, so no key is ever stored on users' phones. Keys live only on the server. |
| Referrer | `no-referrer`, so other sites never see the app's address. |
| Offline cache | The service worker caches only the app's own files and Google Fonts — never AI requests or images. |

### Known limits (be honest with users)

- **The PIN is a screen lock, not encryption.** It stops someone casually opening the app on an unlocked phone. Someone with full access to the device or a backup file can read the data. The PIN is stored as a SHA-256 hash, but a 4-digit PIN can be guessed offline.
- **Backup files are plain JSON.** Anyone who gets the file can read it. Tell users to keep it private.
- **`'unsafe-inline'`** is allowed for scripts and styles because the app is a single file. Moving the script and styles into separate files would allow a stricter policy later.
- **SheetJS 0.18.5** has published issues when *reading* untrusted spreadsheets. The app only *writes* spreadsheets, so those issues don't apply.
- If you put the AI server on your own domain instead of `*.workers.dev`, add that domain to `connect-src` in the Content-Security-Policy meta tag.

## Accounts and cloud backup (Firebase)

| Area | What is in place |
|---|---|
| Sign-in | Google, Apple and Facebook through Firebase Authentication. The app never sees passwords. Phone apps use the native sign-in sheets (Capacitor Firebase plugin). |
| Who reads what | `firestore.rules`: each person can read and write only their own profile and backup. Only the owner's verified email can read the user list. **Nobody, including the owner, can read other people's backups.** Everything else is denied. |
| Data checks | Profiles accept only known fields with length limits and server timestamps; `createdAt` can't be changed. Backups and photos have size limits; photos must be image data. |
| Dashboard | `admin.html` is `noindex`, requires Google sign-in with the owner email, and the rules enforce it on the server. The CSV export escapes formula characters (protects against CSV injection when opened in Excel). |
| Shared goals | `shared/{code}` in the rules: the 8-letter code (about 39 bits, random from the phone's secure generator) is the invitation. Signed-in people with the code can open and join (max 6). Codes can't be listed or searched. Each person can only change their own line (first name + amount saved); only the creator can rename, reprice or delete. People in a shared goal see each other's first name and amount for that goal only — nothing else from their plan. |
| Account deletion | Settings → Account → Delete account removes the backup, photos, profile and the sign-in account (asks to sign in again if needed). Required by both app stores. |
| Sign-out | Pushes a final backup, then clears the plan, PIN and settings from the device. |
| Firebase config | The web config in `firebase-config.js` is public by design; protection comes from the rules. |

### Recommended in the Firebase console

1. **App Check** (reCAPTCHA Enterprise for web, Play Integrity / App Attest for phones) so only your app can use your Firebase project.
2. **Authorized domains:** only `mojuju.github.io` (and `localhost` while testing).
3. **Budget alert** in Google Cloud billing (the free Spark plan has no charges, but alerts help if you upgrade).
4. Turn on **email enumeration protection** in Authentication settings.

## AI server (server/worker.js)

| Area | What is in place |
|---|---|
| Secrets | AI and search keys are Cloudflare secrets — never in the code, never sent to the app. |
| Who can call it | Browser requests are accepted only from `ALLOWED_ORIGINS` (your GitHub Pages site and the phone apps). |
| Request limits | Body capped at ~6 MB, last 4 messages only, output capped at 1,200 tokens, model fixed on the server (callers can't pick an expensive one). |
| Image proxy | `https://` only, follows only to real image types (jpeg/png/webp/gif/avif), 8 MB cap, `nosniff` header. Cloudflare Workers can't reach private networks, which limits SSRF. |
| Errors | Generic error messages — no stack traces, keys or upstream details leak to the app. |
| Logging | The server stores nothing. |

### You still need to do

1. **Rate limiting.** The origin check stops other websites, but a script can fake the `Origin` header. In Cloudflare → your worker → *Security → Rate limiting*, add a rule (for example 30 requests per minute per IP).
2. **Spending cap** in your AI company's console (or stay on Gemini's free tier).
3. **Rotate the key** if you ever paste it anywhere public by mistake: create a new one, `npx wrangler secret put …`, delete the old one.
4. Optional: turn on Cloudflare **Bot Fight Mode** for the worker's zone.

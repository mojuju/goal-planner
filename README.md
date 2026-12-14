# Goal Planner

A salary and savings-goal app for phones, tablets and computers, in English and Arabic.

Set a goal (a car, a laptop, a wedding), and the app works out what to save each month, what you can spend, and tracks it every month with a month-end check-in.

## Features

**Planning**
- **Split my salary:** decide where every riyal goes (savings for each goal, money sent home, each spending category), in amounts or percentages, with "left to assign". If you choose a monthly saving amount, the app works out when you reach the goal.
- **Shared goals:** save for one goal together with up to 6 people (needs accounts). Share an 8-letter code; each person adds their own savings and everyone sees the total and their share.
- **Goal reached celebration** and an **Achieved** shelf for finished goals
- Several goals at once, each with its own photo, price and timeframe (weeks, months or years)
- The goal photo starts in black and white and colours in as you save
- "Where your salary goes": salary → goals → bills & seasons → family → money to spend
- Salary-day countdown: days left, money left, and how much you can spend per day
- Wishlist with a clear Yes / Tight / Not this month answer, the price in hours of your work, and how many days it delays your goal

**Tracking**
- Monthly Excel sheet (Summary, By category, Expenses, Plans, Monthly bills) offered automatically when the month ends
- Month-end check-in: how much you spent, how much you saved for each goal, and any amounts due (several, each with a category)
- Monthly chart, per-month results, ahead/behind plan, finish date at your current pace
- Tap a month to view its sheet inside the app; swipe it right to download the Excel file
- Monthly report you can save as a PDF
- Saving streak and 10 badges (first check-in, 3 and 6 months in a row, under budget, halfway, goal reached and more)

**Budget**
- Spending categories, with planned vs spent this month
- Add expenses by hand, or scan a receipt with AI
- Monthly bills & subscriptions (Spotify, phone, rent…) added to expenses automatically each month

**Plan ahead**
- Yearly bills (Istimara, insurance, QID renewal…) split into monthly amounts
- Plans: dinners, gifts, trips, Ramadan, Eid, Umrah. Each plan has a limit; small ones are put aside from a budget category, big ones are saved for monthly. After the date the app asks what it really cost, and if you went over, where the extra comes from (same category, money left over, emergency buffer, or goal savings).
- **Debts:** money you owe and money people owe you, with due dates, reminders on the home screen and "mark as paid"
- Zakat calculator (gold or silver nisab, karat, debts, lunar-year due date with a reminder)

**App**
- English and Arabic, with full right-to-left layout
- Hijri dates next to normal dates (can be turned off)
- 3-step welcome setup
- PIN lock
- Reminders (in the phone app version)
- Six colour themes, light and dark mode
- Works offline; installable on any phone
- Backup and restore
- Optional AI (photo price check, receipt scan, budget split, monthly coach) using the user's own Anthropic API key

## Folder layout

| Path | What it is |
|---|---|
| `docs/` | The app itself (the web version, also used inside the phone apps) |
| `docs/index.html` | The whole app |
| `docs/privacy.html` | Privacy policy, needed for the app stores |
| `docs/admin.html` | Owner dashboard: live list of everyone who signed up, with search and CSV export. Only your email can open it. |
| `docs/firebase-config.js` | Where you paste your Firebase settings and owner email. |
| `firestore.rules` | Database security rules — paste into the Firebase console. |
| `docs/demo.html` | Demo version that opens with a month of sample data in every tab. It stores its data separately, so it never touches the real app's data. Share `…/demo.html` to show people the app. |
| `docs/manifest.webmanifest`, `docs/sw.js`, `docs/icons/` | Install and offline support, icons |
| `docs/vendor/xlsx.mini.min.js` | SheetJS library used to create the Excel files (Apache 2.0 licence) |
| `package.json`, `capacitor.config.json` | Settings to build the iPhone and Android apps |

## Before you publish

1. Open `docs/privacy.html` and replace `[your email address]` (in both the English and Arabic parts) with your contact email.
2. Open `capacitor.config.json` and change `com.yourname.goalplanner` to your own ID, for example `com.janazahran.goalplanner`. Once you publish to a store you can't change it.

## 1. Publish on the web (GitHub Pages)

1. Create a GitHub repository, for example `goal-planner`, and upload everything in this folder.
2. In the repository go to **Settings → Pages**. Set Source to **Deploy from a branch**, branch **main**, folder **/docs**, and Save.
3. A minute later the app is live at `https://YOUR-USERNAME.github.io/goal-planner/`.

People can install it from there:
- **iPhone (Safari):** Share → Add to Home Screen
- **Android (Chrome):** ⋮ → Install app
- **Computer (Chrome/Edge):** the install icon in the address bar

**Publishing an update:** upload the changed files, then in `docs/sw.js` change `goal-planner-v3` to `goal-planner-v4` (v5, v6… each time) so installed copies update.

## 2. Build the Android app (Google Play)

You need: [Node.js](https://nodejs.org) and [Android Studio](https://developer.android.com/studio).

```bash
npm install
npx cap add android
npx cap sync
npx cap open android
```

Android Studio opens the project. Use **Build → Generate Signed App Bundle** to create the `.aab` file, then upload it in the [Google Play Console](https://play.google.com/console). A developer account is a one-time fee.

## 3. Build the iPhone/iPad app (App Store)

You need: a **Mac** with [Xcode](https://developer.apple.com/xcode/), and an Apple Developer account (yearly fee).

```bash
npm install
npx cap add ios
npx cap sync
npx cap open ios
```

In Xcode, choose your team under **Signing & Capabilities**, then **Product → Archive** and upload it to App Store Connect.

After any change to the files in `docs/`, run `npx cap sync` again before building.

**Reminders** use the Local Notifications plugin. They only work in the Android and iPhone apps, where the user turns them on in Settings. The web version asks for the month-end check-in when the app is opened.

## Data and privacy

Everything is stored on the user's own device. There are no accounts and no server. Users move their data between devices with **Settings → Backup**.

## Accounts, cloud backup and the owner dashboard

People must sign in (Google, Apple or Facebook) before using the app. Their plan is backed up to the cloud and restored on a new phone. You see every user — name, email, sign-in method, join date, last active, language, currency, device — live in **`admin.html`** (for example `https://mojuju.github.io/goal-planner/admin.html`). You can search the list and download it as CSV. Users' money details stay private to them.

Until you fill in `docs/firebase-config.js`, the app runs without accounts (handy for testing). The demo page never asks to sign in.

### Set up Firebase (free Spark plan)

1. Go to [console.firebase.google.com](https://console.firebase.google.com) → **Add project** (for example `goal-planner`). Analytics is optional.
2. **Build → Authentication → Get started → Sign-in method**:
   - **Google:** enable, choose your support email. Done.
   - **Facebook:** create an app at [developers.facebook.com](https://developers.facebook.com) (type *Consumer*), add *Facebook Login*, copy its App ID and App secret into Firebase, and paste Firebase's OAuth redirect URI into Facebook's *Valid OAuth Redirect URIs*.
   - **Apple:** needs the Apple Developer Program. Create a *Services ID* and a *Sign in with Apple* key in your Apple developer account, then enter them in Firebase. Apple requires Sign in with Apple on iPhone if you offer Google or Facebook.
   - Authentication → **Settings → Authorized domains** → add `mojuju.github.io`.
3. **Build → Firestore Database → Create database** → *production mode* → choose a location close to Qatar.
4. Firestore → **Rules** → paste the contents of `firestore.rules`, replace `YOUR_ADMIN_EMAIL` with your Gmail, **Publish**.
5. **Project settings → General → Your apps → Web (</>)** → register the app → copy the `firebaseConfig` object.
6. Open `docs/firebase-config.js`: paste the config into `window.FIREBASE_CONFIG`, put your Gmail in `window.ADMIN_EMAIL`, and remove any sign-in method from `SIGNIN_METHODS` you haven't set up yet (for example keep only `'google'` at first).
7. Commit and push. Open the app → sign in → open `admin.html` and sign in with your Gmail to see the user list.

### Phone apps

The phone apps use the Capacitor Firebase Authentication plugin (already in `package.json` and `capacitor.config.json`). In Firebase, add an **Android** app and an **iOS** app, download `google-services.json` (put it in `android/app/`) and `GoogleService-Info.plist` (add it to the Xcode project), then follow the plugin's setup for Google, Facebook and Apple: [capawesome.io/plugins/firebase/authentication](https://capawesome.io/plugins/firebase/authentication/).

## AI features and the AI server

AI powers: **find the exact model and photo** for a goal (type "laptop" → pick Lenovo Legion 5 / HP Victus / MacBook Air… → name, Qatar price and a real photo are filled in), the photo price check, receipt scanning, the budget split and the monthly coach.

There are two ways to turn AI on:

1. **Your own AI server (recommended for publishing).** A small free Cloudflare Worker in `server/` holds your AI key and searches for product photos. **Users need nothing** — no Claude, no account, no key. They install the app and the AI just works, because their phone talks to your server, not to any AI company.
2. **A personal API key** in Settings (for testing only). Photo search does not work this way.

### Deploy the AI server (about 15 minutes)

You need a free [Cloudflare](https://dash.cloudflare.com/sign-up) account, Node.js, and an API key from **one** AI company:

| Company | Where to get the key | Set in `wrangler.toml` | Notes |
|---|---|---|---|
| Google Gemini | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) | `AI_PROVIDER = "gemini"` | Free tier — cheapest way to start |
| OpenAI (ChatGPT) | [platform.openai.com/api-keys](https://platform.openai.com/api-keys) | `AI_PROVIDER = "openai"` | Pay per use |
| Anthropic (Claude) | [console.anthropic.com](https://console.anthropic.com) | `AI_PROVIDER = "anthropic"` | Pay per use |

You can switch company later by changing `AI_PROVIDER` (and `MODEL`) and redeploying — the app doesn't change.

```bash
cd server
npx wrangler login
npx wrangler secret put GEMINI_API_KEY         # or OPENAI_API_KEY / ANTHROPIC_API_KEY — the one for your AI_PROVIDER
# Optional, for exact product photos (Google Programmable Search, 100 free searches/day):
npx wrangler secret put GOOGLE_API_KEY
npx wrangler secret put GOOGLE_CX              # search engine ID with "Image search" turned on
# Optional fallback stock photos:
npx wrangler secret put PEXELS_KEY
npx wrangler deploy
```

1. Before deploying, edit `server/wrangler.toml` and replace `YOUR-USERNAME` in `ALLOWED_ORIGINS` with your GitHub username. Only these addresses can use your server.
2. `deploy` prints your server address, like `https://goal-planner-ai.yourname.workers.dev`.
3. Open `docs/index.html`, find `const AI_SERVER_DEFAULT = '';` and put the address between the quotes. Publish. (To test without editing, paste it in **Settings → AI server address**.)

**Photo sources:** with Google keys you get real product photos of the exact model; with only Pexels you get general stock photos; with neither, models and prices still work and the user adds their own photo.

### Keep costs and abuse under control

- In your AI company's console, set a **monthly spend limit** (or stay on Gemini's free tier).
- In Cloudflare → your worker → **Security → Rate limiting**, add a rule such as 30 requests per minute per IP.
- The server only accepts requests from `ALLOWED_ORIGINS`, caps message size and output length, only proxies `https://` image files, and never exposes your keys to the app.
- Product photos found on the web belong to their owners; the app uses them only as the user's private goal picture.

## Security

See [SECURITY.md](SECURITY.md) for what protects users and the server, the known limits, and the two settings you must turn on in Cloudflare and your AI console.

## Ideas for later

- Accounts and cloud sync (needs a backend such as Firebase or Supabase)
- Face ID / fingerprint unlock (Capacitor biometric plugin)
- Live gold prices for zakat

# StudyWithBuddy — Complete Setup Guide (Windows Laptop)

## Is the app fully working?

**Honestly:** The app is a **real, testable MVP** — not a placeholder demo.

| Area | Status |
|------|--------|
| UI + navigation | ✅ Works |
| Email signup/login | ✅ Works (needs Firebase Auth enabled) |
| Onboarding | ✅ Works |
| Dashboard, session, schedule, doubts, papers | ✅ Works |
| Gemini AI (doubts, papers, schedule) | ✅ Works if API key is valid |
| Offline cache (profile + schedule) | ✅ Works |
| Google Sign-In | |
| Push notifications | ✅ Works on **physical phone**; limited on web |
| OCR (image → text) | enabled Cloud Function + Vision API |
| Community tab | 🔜 Placeholder |

You will hit bugs while testing — that’s normal before APK. Fix them during your friend-testing phase.

---

## Part 1 — Install tools on your laptop (one-time)

### 1. Node.js 20 LTS
Download: https://nodejs.org/  
Verify:
```powershell
node -v
npm -v
```

### 2. VS Code (or Cursor)
Open folder: `C:\Users\DILKASH\Desktop\STUDYWITHBUDDY PRO`

### 3. Git (optional)
https://git-scm.com/download/win

### 4. For phone testing — Expo Go
Install **Expo Go** from Play Store on your Android phone.

### 5. For APK later (not needed today)
- Android Studio (SDK)
- `npm install -g eas-cli`
- Expo account (free): https://expo.dev

---

## Part 2 — Firebase setup (15–20 min)

1. Go to https://console.firebase.google.com  
2. Open project **studywithbuddy-2** (or create a new one).  
3. **Authentication → Sign-in method:**
   - Enable **Email/Password**
   - Enable **Google** → save the **Web client ID** (ends with `.apps.googleusercontent.com`)
4. **Firestore Database → Create database** (production mode is fine for now).  
5. **Build → Firestore rules** — deploy from this repo:
   ```powershell
   cd "C:\Users\DILKASH\Desktop\STUDYWITHBUDDY PRO\backend"
   npm install -g firebase-tools
   firebase login
   firebase deploy --only firestore:rules,firestore:indexes
   ```

---

## Part 3 — Environment file

Edit: `frontend\.env`

You already have Firebase + Gemini. **Add Google Web Client ID:**

```env
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=YOUR_WEB_CLIENT_ID.apps.googleusercontent.com
```

Copy all values from Firebase **Project settings → Your apps → Web app**.

---

## Part 4 — Run on your laptop

```powershell
cd "C:\Users\DILKASH\Desktop\STUDYWITHBUDDY PRO\frontend"
npm install
npx expo start
```

### Option A — Browser (fastest on laptop)
Press **`w`** in the terminal → app opens in Chrome.  
Good for UI testing. Some features (notifications, Google redirect) work better on phone.

### Option B — Your Android phone (recommended)
1. Phone and laptop on **same Wi‑Fi**
2. Scan the **QR code** in terminal with Expo Go  
3. App loads on your phone

### Option C — Android emulator
Press **`a`** (requires Android Studio + emulator installed).

---

## Part 5 — First-time use flow

1. **Sign up** with email + password (or Google after Client ID is set).  
2. Complete **onboarding** (name, class, buddy personality).  
3. **Home** → explore schedule cards, Start session, Ask Buddy.  
4. **Schedule tab** → Build → Generate schedule.  
5. **Doubts** → type a math question → AI answer (needs internet + Gemini key).  

---

## Part 6 — Build shareable APK (when ready)

Not for day one — use after you’re happy with testing.

```powershell
cd frontend
npm install -g eas-cli
eas login
eas build:configure
eas build --platform android --profile preview
```

`preview` profile builds an **APK** you can send to friends (WhatsApp/Drive).  
You’ll need:
- Expo account  
- Google Android OAuth client with your app’s **SHA-1** fingerprint (EAS provides this after first build)

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `Firebase: Error (auth/...)` | Enable Email auth in Firebase Console |
| Google button disabled | Add `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` |
| Gemini error | Check API key at https://aistudio.google.com/apikey |
| Firestore permission denied | Deploy `backend/firestore.rules` |
| Metro bundler cache issues | `npx expo start -c` |
| Reanimated error | Restart with `npx expo start -c` after babel change |

---

## What you do NOT need yet

- Play Store developer account  
- Apple Developer account  
- Paid hosting (Firebase free tier is enough for testing)

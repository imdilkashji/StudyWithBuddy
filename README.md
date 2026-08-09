# StudyWithBuddy

AI-powered study discipline ecosystem for students — schedules, doubt solving, practice papers, gamification, and accountability.

## Architecture

```
STUDYWITHBUDDY PRO/
├── frontend/          # Expo React Native app (Expo Router)
│   ├── app/           # File-based routes (auth, tabs, modals)
│   └── src/
│       ├── ai/        # Gemini client & prompts
│       ├── scheduling/# Study block generation engine
│       ├── services/  # Firebase, AI, notifications
│       ├── stores/    # Zustand state
│       ├── components/# UI system (glass cards, neon theme)
│       └── ...
├── backend/           # Firebase (Firestore rules, Cloud Functions)
└── .env               # Root env (copy to frontend/.env)
```

## Tech Stack

| Layer | Stack |
|-------|--------|
| Mobile | React Native, Expo SDK 56, TypeScript, Expo Router |
| State | Zustand, TanStack Query |
| Backend | Firebase Auth, Firestore, Storage, Cloud Functions |
| AI | Google Gemini 2.0 Flash |
| OCR | Google Vision API (via Cloud Function) |
| Notifications | Expo Notifications + FCM-ready |

## Quick Start

### 1. Prerequisites

- Node.js 20+
- npm
- [Expo Go](https://expo.dev/go) on your phone OR Android Studio / Xcode
- Firebase project ([console](https://console.firebase.google.com))

### 2. Environment

Copy credentials into `frontend/.env`:

```bash
cp frontend/.env.example frontend/.env
# Edit with your Firebase + Gemini keys
```

Root `.env` is also supported — values are mirrored in `frontend/.env`.

### 3. Firebase Setup

1. Create project **studywithbuddy** (or use existing `studywithbuddy-2`)
2. Enable **Email/Password** and **Google** sign-in (Authentication)
3. Create **Firestore** database (production mode)
4. Enable **Storage**
5. Deploy rules & functions:

```bash
cd backend
npm install -g firebase-tools
firebase login
firebase use studywithbuddy-2
cd functions && npm install && npm run build
cd .. && firebase deploy
```

Set function secrets:

```bash
firebase functions:config:set gemini.key="YOUR_GEMINI_KEY"
firebase functions:config:set vision.key="YOUR_VISION_KEY"
```

### 4. Run the App

```bash
cd frontend
npm install
npx expo start
```

Press `a` for Android emulator, `i` for iOS, or scan QR with Expo Go.

## Features

| Feature | Status |
|---------|--------|
| Auth (email + Google-ready) | ✅ |
| Premium onboarding | ✅ |
| Dashboard (mockup-aligned UI) | ✅ |
| Smart schedule generator | ✅ Rule engine + Gemini |
| Session in progress | ✅ Timer, MCQ, hints |
| AI Doubt Solver | ✅ Gemini integration |
| Practice Paper Maker | ✅ AI + fallback questions |
| Push notification scheduling | ✅ Expo Notifications |
| Gamification (XP, streak) | ✅ Local + Firestore |
| Auto discipline Cloud Function | ✅ Hourly missed-session check |
| Community | 🔜 Placeholder |

## Firestore Collections

- `users` — profile, onboarding, buddy personality
- `schedules` — study blocks
- `doubts` — Q&A history
- `gamification` — XP, streaks, achievements
- `papers` — generated mock tests
- `sessions` — active study sessions
- `ai_memory` — personalized insights
- `analytics` — study metrics
- `uploads` — file metadata
- `notifications` — nudge queue

## Deployment

### Mobile (EAS)

```bash
cd frontend
npm install -g eas-cli
eas build:configure
eas build --platform android
eas submit --platform android
```

### Backend

```bash
cd backend
firebase deploy --only firestore:rules,storage,functions
```

## Security Notes

- Never commit real API keys to public repos
- Prefer Cloud Functions proxy for Gemini in production (`/ai/chat`)
- Firestore rules enforce per-user data isolation
- Rate limiting on Cloud Function endpoints (30 req/min/IP)

## Google Sign-In

Configure OAuth in Firebase Console → Authentication → Google.
Add `expo-auth-session` and your Web Client ID to `app.json` / auth flow for full Google login on device.

## License

Proprietary — StudyWithBuddy © 2025
<img width="1918" height="903" alt="Screenshot 2026-08-09 152848" src="https://github.com/user-attachments/assets/b147827e-a7c1-441d-8ac5-14fabf257f30" />
<img width="1919" height="910" alt="Screenshot 2026-08-09 152906" src="https://github.com/user-attachments/assets/b264d460-46dc-4256-ac59-64eedf8af6fa" />
<img width="1919" height="908" alt="Screenshot 2026-08-09 152921" src="https://github.com/user-attachments/assets/0bc68dd0-a70f-41ec-952f-7ef188aa3a44" />
<img width="1889" height="891" alt="Screenshot 2026-08-09 160630" src="https://github.com/user-attachments/assets/19ba71e8-9df0-4bc2-9d39-3c0eb8b155e8" />

# Prompt for Blackbox AI (VS Code)

Copy everything below into Blackbox chat with the workspace folder  
`C:\Users\DILKASH\Desktop\STUDYWITHBUDDY PRO` open.

---

```
You are helping me run StudyWithBuddy locally on Windows.

Project path: C:\Users\DILKASH\Desktop\STUDYWITHBUDDY PRO
App code is in: frontend/ (Expo React Native + TypeScript)

TASKS:
1. Verify Node.js 20+ is installed (node -v, npm -v).
2. cd frontend && npm install
3. Ensure frontend/.env exists with EXPO_PUBLIC_FIREBASE_* and EXPO_PUBLIC_GEMINI_API_KEY (read from parent .env if needed).
4. Tell me if EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID is missing — I must add it from Firebase Console → Auth → Google → Web client ID.
5. Run: npx expo start -c
6. Explain how to press 'w' for web browser or scan QR with Expo Go on Android.

DO NOT:
- Change unrelated code
- Commit .env to git
- Publish to Play Store

If Firebase auth fails, remind me to enable Email/Password in Firebase Console and deploy backend/firestore.rules using firebase deploy.

If user asks for APK later: eas build --platform android --profile preview

Read SETUP_GUIDE.md and CREDENTIALS_CHECKLIST.md in the repo for full context.
```

---

## Short version (quick ask)

```
Open terminal in STUDYWITHBUDDY PRO/frontend, run npm install && npx expo start -c, and help me fix any errors. Read SETUP_GUIDE.md first.
```

# Credentials Checklist — Send These to Finish Setup

Copy this list, fill in values, and share with your developer / AI assistant.  
**Never post these publicly** (Discord, public GitHub, etc.).

---

## ✅ Already in your project (from `.env`)

You already provided:

- [x] Firebase API Key  
- [x] Firebase Auth Domain  
- [x] Firebase Project ID  
- [x] Firebase Storage Bucket  
- [x] Firebase Messaging Sender ID  
- [x] Firebase App ID  
- [x] Gemini API Key  

---

## ❗ Still needed for full setup

### 1. Google Sign-In (required for “Continue with Google”)

| Item | Where to get it | Example format |
|------|-----------------|----------------|
| **Web Client ID** | Firebase → Authentication → Google → Web SDK configuration | `1035579454156-xxxxx.apps.googleusercontent.com` |

Optional (for APK on Android later):

| Item | Where to get it |
|------|-----------------|
| Android Client ID | Google Cloud Console → APIs → Credentials → OAuth Android |
| SHA-1 fingerprint | From `eas credentials` after first Android build |

---

### 2. Firebase Console toggles (not keys — confirm YES/NO)

- [ ] Email/Password auth **enabled**  
- [ ] Google auth **enabled**  
- [ ] Firestore database **created**  
- [ ] Storage **enabled** (for PDF/image uploads later)

---

### 3. Optional — production hardening

| Item | Purpose |
|------|---------|
| Google Vision API key | OCR on uploaded papers (`backend` Cloud Function) |
| Firebase Blaze plan | Only if you exceed free quotas (not needed for friend testing) |
| EAS Expo account email | Building APK in the cloud |

---

## Template to paste back

```
PROJECT: StudyWithBuddy

FIREBASE (confirm or update):
- Project ID: 
- Web API Key: 
- Auth Domain: 

GEMINI:
- API Key: 

GOOGLE SIGN-IN:
- Web Client ID: 

FIRESTORE:
- Rules deployed: YES / NO

TESTING:
- Will test on: Laptop browser / Phone Expo Go / APK
- Android phone model: 
```

---

## Security reminder

- `.env` is in `.gitignore` — do not commit it.  
- Rotate any key that was ever shared in a public chat.  
- For friend-testing APK, a **preview** build is enough; no Play Store keys needed.

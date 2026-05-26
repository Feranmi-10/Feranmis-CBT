# 🔧 Firebase Setup Troubleshooting Guide

## Your Error: `CONFIGURATION_NOT_FOUND` (400 Bad Request)

This means Firebase can't find a project matching your config. Here's how to fix it:

---

## ✅ Complete Firebase Setup Checklist

### 1. Create Firebase Project
- [ ] Go to https://console.firebase.google.com/
- [ ] Click "Create a project" or "Add project"
- [ ] Name it (e.g., `feranmi-quiz-cbt`)
- [ ] Wait for it to be created

### 2. Register a Web App
- [ ] In your project, click the **web icon** `</>` on the overview page
- [ ] Give it a nickname (e.g., `feranmi-quiz-web`)
- [ ] **DON'T** check "Firebase Hosting" (optional)
- [ ] Click **Register app**
- [ ] **COPY the entire `firebaseConfig` object** — you'll need it!

### 3. Enable Authentication
- [ ] Go to **Build → Authentication** in the sidebar
- [ ] Click **Get started**
- [ ] Go to **Sign-in method** tab
- [ ] Click **Email/Password**
- [ ] Toggle **Enable** ON
- [ ] Click **Save**

### 4. Create Firestore Database
- [ ] Go to **Build → Firestore Database** in the sidebar
- [ ] Click **Create database**
- [ ] Select **Start in test mode** ⚠️ (important for development!)
- [ ] Choose your closest region (e.g., `us-central1` or `europe-west1`)
- [ ] Click **Enable**

### 5. Enable Storage
- [ ] Go to **Build → Storage** in the sidebar
- [ ] Click **Get started**
- [ ] Select **Start in test mode**
- [ ] Click **Next** → **Done**

### 6. Paste Config into Code
- [ ] Open `js/firebase-config.js`
- [ ] Replace ALL placeholder values with your actual config
- [ ] Your config should look like this (with REAL values):

```javascript
const firebaseConfig = {
  apiKey: "AIzaSyB1234567890abcdefghijklmnop",
  authDomain: "feranmi-quiz-cbt.firebaseapp.com",
  projectId: "feranmi-quiz-cbt",
  storageBucket: "feranmi-quiz-cbt.firebasestorage.app",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef1234567890"
};
```

### 7. Run Setup
- [ ] Open your site in a browser (use Live Server extension in VS Code)
- [ ] Go to `register.html` → create your admin account
- [ ] Go to `setup.html` → click "Seed Default Data"
- [ ] Go to `admin.html` → you should see the dashboard!

---

## ❌ Common Mistakes

| Mistake | Fix |
|---------|-----|
| API key has quotes inside quotes `"'AIza...'"` | Use only one set of quotes: `"AIza..."` |
| Used wrong project's config | Go to correct project → Project Settings → Your apps |
| Didn't enable Authentication | Must enable Email/Password under Sign-in method |
| Firestore not created | Must click "Create database" in Firestore section |
| Firestore in production mode | Must be in "test mode" for development |
| Storage not enabled | Must click "Get started" in Storage section |
| `storageBucket` format wrong | Newer projects use `.firebasestorage.app`, older use `.appspot.com` |

---

## 🔍 How to Verify Your Config is Correct

1. Open your browser's DevTools (F12)
2. Go to Console tab
3. You should see: `🔥 Firebase initialized successfully!`
4. If you see the red warning banner, your config is still placeholder values
5. If you see `CONFIGURATION_NOT_FOUND`, one or more config values are wrong

---

## 🆘 Still Not Working?

Paste your Firebase config (it's safe — API keys for Firebase are meant to be client-side) and I'll help verify it's correct!

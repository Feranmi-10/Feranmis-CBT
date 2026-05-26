# 🧠 Feranmi Quiz CBT Platform

A full-featured Computer-Based Testing (CBT) platform for students with admin dashboard, auto-grading, timer, WhatsApp submission, leaderboard, and more.

![Platform](https://img.shields.io/badge/Platform-Web-blue) ![Firebase](https://img.shields.io/badge/Backend-Firebase-orange) ![Status](https://img.shields.io/badge/Status-Ready-green)

---

## 🚀 Quick Setup Guide

### Step 1: Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click **"Create a project"** → name it (e.g., `feranmi-quiz-cbt`)
3. Disable Google Analytics (optional) → **Create Project**

### Step 2: Enable Firebase Services

In your Firebase project, enable these:

#### 🔐 Authentication
- Go to **Build → Authentication → Get Started**
- Click **Sign-in method** tab
- Enable **Email/Password** provider

#### 🗄️ Firestore Database
- Go to **Build → Firestore Database → Create Database**
- Select **Start in test mode** (you can add security rules later)
- Choose your closest region → **Enable**

#### 📦 Storage
- Go to **Build → Storage → Get Started**
- Click **Start in test mode** → **Next** → **Done**

### Step 3: Get Your Firebase Config

1. Go to **Project Settings** (gear icon ⚙️)
2. Scroll down to **"Your apps"**
3. Click the **Web** icon (`</>`)
4. Register your app (name: `feranmi-quiz`)
5. Copy the `firebaseConfig` object

### Step 4: Add Your Config

Open `js/firebase-config.js` and replace the placeholder values:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_ACTUAL_API_KEY",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123"
};
```

### Step 5: Run Setup

1. Open the project in a browser (use Live Server or any local server)
2. Go to `register.html` → Create your admin account
3. Go to `setup.html` → Click **"Seed Default Data"**
4. Done! 🎉 You're now the admin with sample questions loaded.

---

## 📁 Project Structure

```
feranmi-quiz-cbt/
├── index.html          → Landing page
├── login.html          → Student login
├── register.html       → Student registration (with avatar upload)
├── categories.html     → Quiz category selection
├── quiz.html           → Quiz taking page (timed CBT)
├── result.html         → Result display + WhatsApp share
├── leaderboard.html    → Student rankings
├── profile.html        → User profile + quiz history
├── admin.html          → Admin dashboard
├── setup.html          → One-time setup & data seeder
├── css/
│   └── styles.css      → All styles (light/dark mode)
├── js/
│   ├── firebase-config.js  → 🔥 YOUR FIREBASE CONFIG (edit this!)
│   ├── utils.js            → Utility functions
│   ├── auth.js             → Authentication module
│   ├── quiz-engine.js      → Quiz logic engine
│   └── admin.js            → Admin dashboard logic
└── README.md
```

---

## ✨ Features

### 👨‍🎓 Student Features
| Feature | Description |
|---------|-------------|
| 🔐 Authentication | Register/Login with email, avatar upload |
| 📚 Categories | Select from multiple quiz categories |
| 🧠 Quiz Engine | Multiple choice with shuffled questions & options |
| ⏱️ Strict Timer | Countdown timer with auto-submit |
| 📊 Auto Grading | Grades A1 to F9 with feedback messages |
| 📋 Answer Review | See correct answers after quiz |
| 📱 WhatsApp Share | Send results to teacher via WhatsApp |
| 📄 Download Result | Save result as a text file |
| 🏆 Leaderboard | Compete with other students |
| 👤 Profile | View stats, quiz history, update avatar |
| 🌙 Dark Mode | Toggle dark/light theme |

### 👨‍🏫 Admin Features
| Feature | Description |
|---------|-------------|
| 📊 Dashboard | Overview stats (students, quizzes, scores) |
| ➕ Add Questions | Add questions with categories & difficulty |
| ✏️ Edit/Delete | Full CRUD for questions |
| 📂 Categories | Create, edit, delete quiz categories |
| ⏱️ Timer Control | Set different timers per category |
| 📥 Submissions | View all student results |
| 👥 User Management | View users, assign admin roles |

### 🔒 Anti-Cheat Features
- ⏱️ Timer cannot be paused
- 🔀 Questions & options randomized every attempt
- ⬅️ Back button disabled during quiz
- 📱 Tab-switch detection with warning
- 🖱️ Right-click disabled during quiz
- ⏰ Auto-submit when time expires

---

## 📝 Grading System

| Score | Grade | Message |
|-------|-------|---------|
| 90-100% | A1 | Excellent work! 🎉🏆 |
| 80-89% | B2 | Great job! 🌟 |
| 70-79% | B3 | Very good! 👏 |
| 60-69% | C4 | Good effort! 💪 |
| 50-59% | C5 | Fair performance 📖 |
| 40-49% | C6 | You can do better! 📚 |
| 30-39% | D7 | Need more practice 💪 |
| 20-29% | E8 | Keep studying! 📝 |
| 0-19% | F9 | Don't give up! 🔄 |

---

## 🔧 Firestore Security Rules (Production)

When going to production, update your Firestore rules:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can read/write their own profile
    match /users/{userId} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Questions: anyone can read, only admin can write
    match /questions/{questionId} {
      allow read: if true;
      allow write: if request.auth != null && 
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    
    // Categories: anyone can read, only admin can write
    match /categories/{categoryId} {
      allow read: if true;
      allow write: if request.auth != null && 
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    
    // Submissions: authenticated users can create, admin can read all
    match /submissions/{submissionId} {
      allow create: if request.auth != null;
      allow read: if request.auth != null;
    }
  }
}
```

---

## 📱 How to Deploy

### Option 1: Firebase Hosting (Recommended)
```bash
npm install -g firebase-tools
firebase login
firebase init hosting
firebase deploy
```

### Option 2: Netlify / Vercel
Just drag and drop the project folder!

### Option 3: GitHub Pages
Push to GitHub and enable Pages in repo settings.

---

## 💡 Tips

- **First user = Admin**: Use `setup.html` after registering to become admin
- **Add more questions**: Use the admin dashboard's "Add Question" feature
- **WhatsApp format**: Country code + number (e.g., 2348012345678)
- **Timer per category**: Set different timers for different difficulty levels
- **Sound effects**: Built-in audio feedback for correct/wrong answers

---

## 🎯 Built With

- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Backend**: Firebase (Auth, Firestore, Storage)
- **No frameworks needed** — pure, clean, fast code!

---

Made with ❤️ by Feranmi

// ============================================
// 🔥 FIREBASE CONFIGURATION — Feranmi Quiz CBT
// ============================================

const firebaseConfig = {
  apiKey: "AIzaSyDYEYBkBnVpW525ZAqbWujOegeoOCx_mhI",
  authDomain: "feranmi-quiz-app.firebaseapp.com",
  projectId: "feranmi-quiz-app",
  storageBucket: "feranmi-quiz-app.firebasestorage.app",
  messagingSenderId: "694647411791",
  appId: "1:694647411791:web:7a1d8c7839900a13c1c63a"
};

// ============================================
// 🔑 ADMIN EMAIL — Only this email can access the admin dashboard
// Change this to YOUR admin email address
// ============================================
var ADMIN_EMAIL = "feranmiadmin@gmail.com";

// ============================================
// ⛔ DO NOT EDIT ANYTHING BELOW THIS LINE
// ============================================

firebase.initializeApp(firebaseConfig);

var auth = firebase.auth();
var db = firebase.firestore();

var storage = null;
try {
  storage = firebase.storage();
} catch (e) {
  console.log('📦 Storage not available on Spark plan. Avatars will use initials.');
}

try {
  db.settings({
    cacheSizeBytes: firebase.firestore.CACHE_SIZE_UNLIMITED,
    merge: true
  });
} catch (e) {}

console.log('🔥 Firebase initialized successfully!');

// ============================================
// AUTHENTICATION MODULE
// ============================================

var Auth = {
  currentUser: null,
  userProfile: null,

  // Initialize auth state listener
  init: function() {
    auth.onAuthStateChanged(async function(user) {
      Auth.currentUser = user;
      if (user) {
        await Auth.loadUserProfile(user.uid);
        Auth.updateNavbar();
      } else {
        Auth.userProfile = null;
        Auth.updateNavbar();
      }
    });
  },

  // Register new student
  register: async function(email, password, displayName, avatarFile) {
    try {
      Utils.showLoading('Creating your account...');

      var userCredential = await auth.createUserWithEmailAndPassword(email, password);
      var user = userCredential.user;

      await user.updateProfile({ displayName: displayName });

      // Determine role based on email
      var role = (email.toLowerCase().trim() === ADMIN_EMAIL.toLowerCase().trim()) ? 'admin' : 'student';

      // Handle avatar
      var avatarURL = '';
      if (avatarFile) {
        avatarURL = await Auth.processAvatar(user.uid, avatarFile);
      }

      // Create user profile in Firestore
      await db.collection('users').doc(user.uid).set({
        uid: user.uid,
        displayName: displayName,
        email: email,
        avatar: avatarURL,
        role: role,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        totalQuizzes: 0,
        averageScore: 0,
        bestScore: 0
      });

      Utils.hideLoading();
      Utils.showToast('Account created successfully! 🎉', 'success');
      return user;
    } catch (error) {
      Utils.hideLoading();
      throw error;
    }
  },

  // Process avatar — uses Storage if available, otherwise data URL
  processAvatar: async function(uid, file) {
    if (storage) {
      try {
        var ref = storage.ref('avatars/' + uid + '/' + file.name);
        await ref.put(file);
        return await ref.getDownloadURL();
      } catch (e) {
        console.log('Storage not available, using data URL fallback');
      }
    }
    // Fallback: compress to small data URL
    return await Auth.fileToDataURL(file);
  },

  // Convert file to small data URL (for Spark plan without Storage)
  fileToDataURL: function(file) {
    return new Promise(function(resolve) {
      var reader = new FileReader();
      reader.onload = function(e) {
        var img = new Image();
        img.onload = function() {
          var canvas = document.createElement('canvas');
          var size = 80;
          canvas.width = size;
          canvas.height = size;
          var ctx = canvas.getContext('2d');
          var min = Math.min(img.width, img.height);
          var sx = (img.width - min) / 2;
          var sy = (img.height - min) / 2;
          ctx.drawImage(img, sx, sy, min, min, 0, 0, size, size);
          resolve(canvas.toDataURL('image/jpeg', 0.6));
        };
        img.onerror = function() { resolve(''); };
        img.src = e.target.result;
      };
      reader.onerror = function() { resolve(''); };
      reader.readAsDataURL(file);
    });
  },

  // Login user
  login: async function(email, password) {
    try {
      Utils.showLoading('Signing you in...');
      var userCredential = await auth.signInWithEmailAndPassword(email, password);
      Utils.hideLoading();
      Utils.showToast('Welcome back! 👋', 'success');
      return userCredential.user;
    } catch (error) {
      Utils.hideLoading();
      throw error;
    }
  },

  // Logout user
  logout: async function() {
    try {
      await auth.signOut();
      Auth.currentUser = null;
      Auth.userProfile = null;
      Utils.showToast('Logged out successfully', 'info');
      window.location.href = 'index.html';
    } catch (error) {
      Utils.showToast('Logout failed: ' + error.message, 'error');
    }
  },

  // Load user profile from Firestore
  loadUserProfile: async function(uid) {
    try {
      var doc = await db.collection('users').doc(uid).get();
      if (doc.exists) {
        Auth.userProfile = doc.data();

        // Auto-fix: ensure admin email always has admin role
        if (Auth.currentUser && Auth.currentUser.email &&
            Auth.currentUser.email.toLowerCase().trim() === ADMIN_EMAIL.toLowerCase().trim() &&
            Auth.userProfile.role !== 'admin') {
          await db.collection('users').doc(uid).update({ role: 'admin' });
          Auth.userProfile.role = 'admin';
        }
      } else {
        // Create profile if doesn't exist
        var role = (Auth.currentUser.email &&
                    Auth.currentUser.email.toLowerCase().trim() === ADMIN_EMAIL.toLowerCase().trim())
                    ? 'admin' : 'student';

        Auth.userProfile = {
          uid: uid,
          displayName: Auth.currentUser.displayName || 'Student',
          email: Auth.currentUser.email,
          avatar: '',
          role: role,
          totalQuizzes: 0,
          averageScore: 0,
          bestScore: 0
        };
        await db.collection('users').doc(uid).set(Auth.userProfile);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  },

  // Upload/update avatar
  uploadAvatar: async function(uid, file) {
    try {
      var url = await Auth.processAvatar(uid, file);
      await db.collection('users').doc(uid).update({ avatar: url });
      if (Auth.userProfile) Auth.userProfile.avatar = url;
      return url;
    } catch (error) {
      console.error('Avatar upload error:', error);
      return '';
    }
  },

  // Update user profile
  updateProfile: async function(data) {
    if (!Auth.currentUser) return;
    try {
      await db.collection('users').doc(Auth.currentUser.uid).update(data);
      Auth.userProfile = Object.assign({}, Auth.userProfile, data);
      Utils.showToast('Profile updated! ✨', 'success');
    } catch (error) {
      Utils.showToast('Update failed: ' + error.message, 'error');
    }
  },

  // Save quiz result
  saveQuizResult: async function(resultData) {
    if (!Auth.currentUser) return;
    try {
      var userRef = db.collection('users').doc(Auth.currentUser.uid);
      var doc = await userRef.get();
      var userData = doc.data();

      var newTotal = (userData.totalQuizzes || 0) + 1;
      var currentAvg = userData.averageScore || 0;
      var newAvg = ((currentAvg * (newTotal - 1)) + resultData.percentage) / newTotal;
      var newBest = Math.max(userData.bestScore || 0, resultData.percentage);

      await userRef.update({
        totalQuizzes: newTotal,
        averageScore: Math.round(newAvg * 100) / 100,
        bestScore: newBest,
        lastQuizDate: firebase.firestore.FieldValue.serverTimestamp()
      });

      await db.collection('submissions').add({
        userId: Auth.currentUser.uid,
        userName: (Auth.userProfile && Auth.userProfile.displayName) || Auth.currentUser.displayName || 'Unknown',
        userEmail: Auth.currentUser.email,
        category: resultData.category,
        score: resultData.score,
        total: resultData.total,
        percentage: resultData.percentage,
        grade: resultData.grade,
        timeUsed: resultData.timeUsed,
        answers: resultData.answers || [],
        submittedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    } catch (error) {
      console.error('Error saving result:', error);
    }
  },

  // Check if current user is admin
  isAdmin: function() {
    if (!Auth.currentUser) return false;
    // Double check: must be the admin email AND have admin role
    var isAdminEmail = Auth.currentUser.email &&
      Auth.currentUser.email.toLowerCase().trim() === ADMIN_EMAIL.toLowerCase().trim();
    var hasAdminRole = Auth.userProfile && Auth.userProfile.role === 'admin';
    return isAdminEmail && hasAdminRole;
  },

  // Check if an email is the admin email
  isAdminEmail: function(email) {
    return email && email.toLowerCase().trim() === ADMIN_EMAIL.toLowerCase().trim();
  },

  // Update navbar based on auth state
  updateNavbar: function() {
    var navLinks = document.getElementById('nav-links');
    if (!navLinks) return;

    var user = Auth.currentUser;
    var profile = Auth.userProfile;

    if (user) {
      var displayName = (profile && profile.displayName) || user.displayName || 'Student';
      var email = user.email || '';
      var avatarHTML = '';

      if (profile && profile.avatar) {
        avatarHTML = '<img src="' + profile.avatar + '" alt="avatar">';
      } else {
        avatarHTML = '<div class="avatar-placeholder">' + Utils.getInitials(displayName) + '</div>';
      }

      var adminLink = Auth.isAdmin() ? '<a href="admin.html">⚙️ Admin</a>' : '';

      navLinks.innerHTML =
        '<a href="categories.html">📚 Categories</a>' +
        '<a href="leaderboard.html">🏆 Leaderboard</a>' +
        adminLink +
        '<button onclick="Utils.toggleDarkMode()" class="theme-toggle" id="theme-toggle">' +
          (document.body.classList.contains('dark-mode') ? '☀️' : '🌙') +
        '</button>' +
        '<div class="profile-dropdown">' +
          '<div class="user-avatar" onclick="Auth.toggleProfileMenu()">' +
            avatarHTML +
          '</div>' +
          '<div class="profile-dropdown-menu" id="profile-menu">' +
            '<div style="padding:12px 20px;border-bottom:1px solid var(--border);">' +
              '<div style="font-weight:600;">' + Utils.escapeHtml(displayName) + '</div>' +
              '<div style="font-size:12px;color:var(--text-muted);">' + Utils.escapeHtml(email) + '</div>' +
            '</div>' +
            '<a href="profile.html">👤 My Profile</a>' +
            '<a href="categories.html">📚 Take Quiz</a>' +
            '<a href="leaderboard.html">🏆 Leaderboard</a>' +
            '<button onclick="Auth.logout()">🚪 Logout</button>' +
          '</div>' +
        '</div>';
    } else {
      navLinks.innerHTML =
        '<a href="categories.html">📚 Categories</a>' +
        '<a href="leaderboard.html">🏆 Leaderboard</a>' +
        '<button onclick="Utils.toggleDarkMode()" class="theme-toggle" id="theme-toggle">' +
          (document.body.classList.contains('dark-mode') ? '☀️' : '🌙') +
        '</button>' +
        '<a href="login.html" class="btn btn-outline btn-sm">Login</a>' +
        '<a href="register.html" class="btn btn-primary btn-sm">Sign Up</a>';
    }
  },

  toggleProfileMenu: function() {
    var menu = document.getElementById('profile-menu');
    if (menu) menu.classList.toggle('show');

    document.addEventListener('click', function handler(e) {
      if (!e.target.closest('.profile-dropdown')) {
        if (menu) menu.classList.remove('show');
        document.removeEventListener('click', handler);
      }
    });
  },

  // Password reset
  resetPassword: async function(email) {
    try {
      Utils.showLoading('Sending reset email...');
      await auth.sendPasswordResetEmail(email);
      Utils.hideLoading();
      Utils.showToast('Password reset email sent! 📧', 'success');
    } catch (error) {
      Utils.hideLoading();
      throw error;
    }
  },

  // Get friendly error message
  getErrorMessage: function(code) {
    var messages = {
      'auth/email-already-in-use': 'This email is already registered. Try logging in instead.',
      'auth/weak-password': 'Password should be at least 6 characters.',
      'auth/invalid-email': 'Please enter a valid email address.',
      'auth/user-not-found': 'No account found with this email.',
      'auth/wrong-password': 'Incorrect password. Please try again.',
      'auth/too-many-requests': 'Too many attempts. Please wait a moment.',
      'auth/network-request-failed': 'Network error. Check your connection.',
      'auth/invalid-credential': 'Invalid email or password. Please check and try again.'
    };
    return messages[code] || 'An error occurred. Please try again.';
  }
};

// Initialize auth on load
document.addEventListener('DOMContentLoaded', function() {
  Auth.init();
});

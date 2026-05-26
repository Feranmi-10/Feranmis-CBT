// ============================================
// UTILITY FUNCTIONS
// ============================================

const Utils = {
  // Toast notification system
  showToast(message, type = 'info', duration = 3500) {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const icons = {
      success: '✅',
      error: '❌',
      warning: '⚠️',
      info: 'ℹ️'
    };

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<span>${icons[type] || ''}</span> ${message}`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'slideInRight 0.3s ease reverse';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  },

  // Show loading overlay
  showLoading(message = 'Loading...') {
    let overlay = document.getElementById('loading-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'loading-overlay';
      overlay.className = 'loading-overlay';
      overlay.innerHTML = `
        <div class="loading-card">
          <div class="spinner" style="margin:0 auto;"></div>
          <p id="loading-message">${message}</p>
        </div>
      `;
      document.body.appendChild(overlay);
    } else {
      document.getElementById('loading-message').textContent = message;
      overlay.style.display = 'flex';
    }
  },

  // Hide loading overlay
  hideLoading() {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) overlay.style.display = 'none';
  },

  // Shuffle array (Fisher-Yates)
  shuffleArray(array) {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  },

  // Grade calculator
  getGrade(percentage) {
    if (percentage >= 90) return { grade: 'A1', class: 'grade-a', message: 'Excellent work! 🎉🏆' };
    if (percentage >= 80) return { grade: 'B2', class: 'grade-b', message: 'Great job! 🌟' };
    if (percentage >= 70) return { grade: 'B3', class: 'grade-b', message: 'Very good! 👏' };
    if (percentage >= 60) return { grade: 'C4', class: 'grade-c', message: 'Good effort! 💪' };
    if (percentage >= 50) return { grade: 'C5', class: 'grade-c', message: 'Fair performance 📖' };
    if (percentage >= 40) return { grade: 'C6', class: 'grade-c', message: 'You can do better! 📚' };
    if (percentage >= 30) return { grade: 'D7', class: 'grade-d', message: 'Need more practice 💪' };
    if (percentage >= 20) return { grade: 'E8', class: 'grade-e', message: 'Keep studying! 📝' };
    return { grade: 'F9', class: 'grade-f', message: 'Don\'t give up! Try again 🔄' };
  },

  // Format time (seconds → MM:SS)
  formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  },

  // Generate WhatsApp link
  generateWhatsAppLink(phoneNumber, resultData) {
    const message = encodeURIComponent(
      `📝 *Feranmi Quiz CBT Result*\n\n` +
      `👤 *Name:* ${resultData.name}\n` +
      `📚 *Category:* ${resultData.category}\n` +
      `📊 *Score:* ${resultData.score}/${resultData.total}\n` +
      `📈 *Percentage:* ${resultData.percentage}%\n` +
      `🏆 *Grade:* ${resultData.grade}\n` +
      `⏱️ *Time Used:* ${resultData.timeUsed}\n` +
      `📅 *Date:* ${new Date().toLocaleDateString()}\n\n` +
      `✅ Submitted via Feranmi Quiz CBT Platform`
    );
    return `https://wa.me/${phoneNumber}?text=${message}`;
  },

  // Dark mode toggle
  initDarkMode() {
    const saved = localStorage.getItem('feranmi-dark-mode');
    if (saved === 'true') {
      document.body.classList.add('dark-mode');
    }
  },

  toggleDarkMode() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    localStorage.setItem('feranmi-dark-mode', isDark);
    const btn = document.getElementById('theme-toggle');
    if (btn) btn.textContent = isDark ? '☀️' : '🌙';
  },

  // Get user initials for avatar placeholder
  getInitials(name) {
    if (!name) return '?';
    return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  },

  // Confetti effect
  launchConfetti() {
    const canvas = document.createElement('canvas');
    canvas.id = 'confetti-canvas';
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles = [];
    const colors = ['#6C63FF', '#FF6584', '#43E97B', '#FF9A44', '#17A2B8', '#FFD700'];

    for (let i = 0; i < 150; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height - canvas.height,
        size: Math.random() * 8 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        speedX: Math.random() * 4 - 2,
        speedY: Math.random() * 5 + 3,
        rotation: Math.random() * 360,
        rotSpeed: Math.random() * 10 - 5
      });
    }

    let frame = 0;
    function animate() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
        p.x += p.speedX;
        p.y += p.speedY;
        p.rotation += p.rotSpeed;
        p.speedY += 0.1;
      });
      frame++;
      if (frame < 180) {
        requestAnimationFrame(animate);
      } else {
        canvas.remove();
      }
    }
    animate();
  },

  // Sound effects
  playSound(type) {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      gain.gain.value = 0.1;

      if (type === 'correct') {
        osc.frequency.value = 523.25;
        osc.type = 'sine';
        osc.start();
        setTimeout(() => { osc.frequency.value = 659.25; }, 100);
        setTimeout(() => { osc.frequency.value = 783.99; }, 200);
        setTimeout(() => { osc.stop(); audioCtx.close(); }, 400);
      } else if (type === 'wrong') {
        osc.frequency.value = 200;
        osc.type = 'sawtooth';
        gain.gain.value = 0.05;
        osc.start();
        setTimeout(() => { osc.stop(); audioCtx.close(); }, 300);
      } else if (type === 'tick') {
        osc.frequency.value = 800;
        osc.type = 'sine';
        gain.gain.value = 0.03;
        osc.start();
        setTimeout(() => { osc.stop(); audioCtx.close(); }, 50);
      } else if (type === 'complete') {
        osc.frequency.value = 392;
        osc.type = 'sine';
        osc.start();
        setTimeout(() => osc.frequency.value = 523.25, 150);
        setTimeout(() => osc.frequency.value = 659.25, 300);
        setTimeout(() => osc.frequency.value = 783.99, 450);
        setTimeout(() => { osc.stop(); audioCtx.close(); }, 700);
      }
    } catch(e) {
      // Audio not supported, silently fail
    }
  },

  // Generate PDF result
  downloadResultPDF(resultData) {
    const content = `
FERANMI QUIZ CBT PLATFORM - RESULT SLIP
========================================

Student Name:  ${resultData.name}
Category:      ${resultData.category}
Date:          ${new Date().toLocaleDateString()}
Time:          ${new Date().toLocaleTimeString()}

========================================
RESULTS
========================================

Score:         ${resultData.score} / ${resultData.total}
Percentage:    ${resultData.percentage}%
Grade:         ${resultData.grade}
Time Used:     ${resultData.timeUsed}

========================================
PERFORMANCE: ${resultData.message}
========================================

This result was generated by Feranmi Quiz CBT Platform.
    `;

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Quiz_Result_${resultData.name}_${resultData.category}_${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  },

  // Check if user is on mobile
  isMobile() {
    return window.innerWidth <= 768;
  },

  // Debounce function
  debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  },

  // Escape HTML to prevent XSS
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
};

// Initialize dark mode on load
Utils.initDarkMode();

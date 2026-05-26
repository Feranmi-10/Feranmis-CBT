// QUIZ ENGINE - Core quiz logic
// ============================================

// Number of questions to pick per quiz
var QUESTIONS_PER_QUIZ = 15;

var QuizEngine = {
  // State
  questions: [],
  currentIndex: 0,
  answers: [],
  score: 0,
  timer: null,
  timeLeft: 0,
  totalTime: 0,
  category: '',
  categoryId: '',
  isFinished: false,
  startTime: null,
  soundEnabled: true,

  // Initialize quiz
  init: async function(categoryId) {
    try {
      Utils.showLoading('Loading questions...');

      this.categoryId = categoryId;
      this.currentIndex = 0;
      this.answers = [];
      this.score = 0;
      this.isFinished = false;
      this.startTime = Date.now();

      // Load category info
      var catDoc = await db.collection('categories').doc(categoryId).get();
      if (!catDoc.exists) {
        Utils.hideLoading();
        Utils.showToast('Category not found!', 'error');
        return false;
      }

      var catData = catDoc.data();
      this.category = catData.name;
      this.totalTime = (catData.timer || 10) * 60; // Convert minutes to seconds
      this.timeLeft = this.totalTime;

      // Load ALL questions for this category from Firestore
      var snapshot = await db.collection('questions')
        .where('categoryId', '==', categoryId)
        .get();

      if (snapshot.empty) {
        Utils.hideLoading();
        Utils.showToast('No questions found for this category!', 'error');
        return false;
      }

      var allQuestions = [];
      snapshot.forEach(function(doc) {
        var data = doc.data();
        data.id = doc.id;
        allQuestions.push(data);
      });

      // ============================================
      // 🔀 RANDOMLY PICK 15 QUESTIONS from the pool
      // ============================================
      var shuffled = Utils.shuffleArray(allQuestions);
      var pickCount = Math.min(QUESTIONS_PER_QUIZ, shuffled.length);
      this.questions = shuffled.slice(0, pickCount);

      // Shuffle options for each selected question
      for (var i = 0; i < this.questions.length; i++) {
        var q = this.questions[i];
        if (q.options && q.options.length > 0) {
          var correctAnswer = q.options[q.correctIndex];
          q.options = Utils.shuffleArray(q.options);
          q.correctIndex = q.options.indexOf(correctAnswer);
        }
      }

      // Initialize answers array (15 slots, all null)
      this.answers = new Array(this.questions.length).fill(null);

      Utils.hideLoading();
      return true;
    } catch (error) {
      Utils.hideLoading();
      console.error('Quiz init error:', error);
      Utils.showToast('Failed to load quiz: ' + error.message, 'error');
      return false;
    }
  },

  // Start the timer
  startTimer: function(displayElement) {
    var self = this;
    if (this.timer) clearInterval(this.timer);

    this.updateTimerDisplay(displayElement);

    this.timer = setInterval(function() {
      self.timeLeft--;
      self.updateTimerDisplay(displayElement);

      if (self.timeLeft === 60) {
        displayElement.classList.add('warning');
        Utils.showToast('⚠️ Only 1 minute left!', 'warning');
        if (self.soundEnabled) Utils.playSound('tick');
      }

      if (self.timeLeft === 30) {
        Utils.showToast('⏰ 30 seconds remaining!', 'error');
      }

      if (self.timeLeft <= 0) {
        self.finishQuiz('timeout');
      }
    }, 1000);
  },

  // Update timer display
  updateTimerDisplay: function(element) {
    if (element) {
      element.innerHTML = '⏱️ ' + Utils.formatTime(this.timeLeft);
    }
  },

  // Stop timer
  stopTimer: function() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  },

  // Get current question
  getCurrentQuestion: function() {
    return this.questions[this.currentIndex];
  },

  // Select answer
  selectAnswer: function(optionIndex) {
    this.answers[this.currentIndex] = optionIndex;
  },

  // Check if current question is answered
  isCurrentAnswered: function() {
    return this.answers[this.currentIndex] !== null;
  },

  // Go to next question
  nextQuestion: function() {
    if (this.currentIndex < this.questions.length - 1) {
      this.currentIndex++;
      return true;
    }
    return false;
  },

  // Calculate score
  calculateScore: function() {
    this.score = 0;
    for (var i = 0; i < this.questions.length; i++) {
      if (this.answers[i] === this.questions[i].correctIndex) {
        this.score++;
      }
    }
    return this.score;
  },

  // Get time used string
  getTimeUsed: function() {
    var used = this.totalTime - this.timeLeft;
    return Utils.formatTime(used);
  },

  // Finish quiz
  finishQuiz: function(reason) {
    reason = reason || 'completed';
    if (this.isFinished) return;
    this.isFinished = true;
    this.stopTimer();

    this.calculateScore();
    var percentage = Math.round((this.score / this.questions.length) * 100);
    var gradeInfo = Utils.getGrade(percentage);

    var answersDetail = [];
    for (var i = 0; i < this.questions.length; i++) {
      var q = this.questions[i];
      var ans = this.answers[i];
      answersDetail.push({
        question: q.question,
        selected: ans !== null ? q.options[ans] : 'Not answered',
        correct: q.options[q.correctIndex],
        isCorrect: ans === q.correctIndex
      });
    }

    var studentName = 'Student';
    if (Auth.userProfile && Auth.userProfile.displayName) {
      studentName = Auth.userProfile.displayName;
    } else if (Auth.currentUser && Auth.currentUser.displayName) {
      studentName = Auth.currentUser.displayName;
    }

    var resultData = {
      name: studentName,
      category: this.category,
      categoryId: this.categoryId,
      score: this.score,
      total: this.questions.length,
      percentage: percentage,
      grade: gradeInfo.grade,
      gradeClass: gradeInfo.class,
      message: gradeInfo.message,
      timeUsed: this.getTimeUsed(),
      reason: reason,
      answers: answersDetail
    };

    // Save result
    if (Auth.currentUser) {
      Auth.saveQuizResult(resultData);
    }

    // Store in sessionStorage for result page
    sessionStorage.setItem('quizResult', JSON.stringify(resultData));

    // Play sound
    if (percentage >= 50) {
      Utils.playSound('complete');
    } else {
      Utils.playSound('wrong');
    }

    // Show timeout notice
    if (reason === 'timeout') {
      Utils.showToast('⏰ Time\'s up! Quiz auto-submitted.', 'warning', 4000);
    }

    // Redirect to result page
    setTimeout(function() {
      window.location.href = 'result.html';
    }, reason === 'timeout' ? 1500 : 500);
  },

  // Render question on page
  renderQuestion: function(container) {
    var q = this.getCurrentQuestion();
    if (!q) return;

    var letters = ['A', 'B', 'C', 'D', 'E', 'F'];
    var progress = ((this.currentIndex + 1) / this.questions.length) * 100;
    var isLast = this.currentIndex === this.questions.length - 1;

    var optionsHtml = '';
    for (var i = 0; i < q.options.length; i++) {
      var selectedClass = this.answers[this.currentIndex] === i ? 'selected' : '';
      optionsHtml +=
        '<div class="option-item ' + selectedClass + '" onclick="QuizEngine.handleOptionClick(' + i + ')" data-index="' + i + '">' +
          '<div class="option-letter">' + letters[i] + '</div>' +
          '<div class="option-text">' + Utils.escapeHtml(q.options[i]) + '</div>' +
        '</div>';
    }

    var disabledAttr = !this.isCurrentAnswered() ? 'disabled' : '';
    var actionBtn = '';
    if (isLast) {
      actionBtn = '<button class="btn btn-success btn-lg" onclick="QuizEngine.handleSubmit()" ' + disabledAttr + ' id="submit-btn">✅ Submit Quiz</button>';
    } else {
      actionBtn = '<button class="btn btn-primary btn-lg" onclick="QuizEngine.handleNext()" ' + disabledAttr + ' id="next-btn">Next →</button>';
    }

    container.innerHTML =
      '<div class="progress-bar-container">' +
        '<div class="progress-bar-fill" style="width:' + progress + '%;"></div>' +
      '</div>' +
      '<div class="question-card card fade-in">' +
        '<div class="question-number">Question ' + (this.currentIndex + 1) + ' of ' + this.questions.length + '</div>' +
        '<div class="question-text">' + Utils.escapeHtml(q.question) + '</div>' +
        '<div class="options-list">' + optionsHtml + '</div>' +
        '<div class="quiz-actions">' + actionBtn + '</div>' +
      '</div>';
  },

  // Handle option click
  handleOptionClick: function(index) {
    if (this.isFinished) return;

    this.selectAnswer(index);
    if (this.soundEnabled) Utils.playSound('tick');

    // Update UI
    var items = document.querySelectorAll('.option-item');
    for (var i = 0; i < items.length; i++) {
      if (i === index) {
        items[i].classList.add('selected');
      } else {
        items[i].classList.remove('selected');
      }
    }

    // Enable next/submit button
    var btn = document.getElementById('next-btn') || document.getElementById('submit-btn');
    if (btn) btn.disabled = false;
  },

  // Handle next button
  handleNext: function() {
    if (!this.isCurrentAnswered()) {
      Utils.showToast('Please select an answer!', 'warning');
      return;
    }

    if (this.nextQuestion()) {
      var container = document.getElementById('quiz-body');
      if (container) this.renderQuestion(container);
    }
  },

  // Handle submit
  handleSubmit: function() {
    if (!this.isCurrentAnswered()) {
      Utils.showToast('Please select an answer!', 'warning');
      return;
    }

    var unanswered = 0;
    for (var i = 0; i < this.answers.length; i++) {
      if (this.answers[i] === null) unanswered++;
    }

    if (unanswered > 0) {
      if (!confirm('You have ' + unanswered + ' unanswered question(s). Submit anyway?')) {
        return;
      }
    }

    this.finishQuiz('completed');
  }
};

// Anti-cheat: Prevent back button during quiz
window.addEventListener('popstate', function() {
  if (QuizEngine.questions.length > 0 && !QuizEngine.isFinished) {
    history.pushState(null, '', window.location.href);
    Utils.showToast('⚠️ You cannot go back during the quiz!', 'warning');
  }
});

// Anti-cheat: Warn on tab switch
document.addEventListener('visibilitychange', function() {
  if (document.hidden && QuizEngine.questions.length > 0 && !QuizEngine.isFinished) {
    Utils.showToast('⚠️ Tab switching detected! Stay focused.', 'warning');
  }
});

// Anti-cheat: Prevent right-click during quiz
document.addEventListener('contextmenu', function(e) {
  if (QuizEngine.questions.length > 0 && !QuizEngine.isFinished) {
    e.preventDefault();
    Utils.showToast('Right-click is disabled during quiz!', 'warning');
  }
});

// ============================================
// ADMIN DASHBOARD MODULE
// ============================================

var Admin = {
  currentSection: 'dashboard',
  categories: [],
  questions: [],
  submissions: [],

  // Initialize admin — called ONLY after admin access is confirmed
  init: function() {
    this.setupNavigation();
    this.showSection('dashboard');
  },

  // Setup sidebar navigation
  setupNavigation: function() {
    var items = document.querySelectorAll('.nav-item');
    for (var i = 0; i < items.length; i++) {
      (function(item) {
        item.addEventListener('click', function() {
          var section = item.dataset.section;
          if (!section) return; // skip non-section items like logout/back
          Admin.showSection(section);
          // Update active state
          var allItems = document.querySelectorAll('.nav-item');
          for (var j = 0; j < allItems.length; j++) allItems[j].classList.remove('active');
          item.classList.add('active');
        });
      })(items[i]);
    }
  },

  // Show a section
  showSection: async function(section) {
    this.currentSection = section;
    var content = document.getElementById('admin-content');

    switch (section) {
      case 'dashboard': await this.renderDashboard(content); break;
      case 'add-question': await this.renderAddQuestion(content); break;
      case 'manage-questions': await this.renderManageQuestions(content); break;
      case 'categories': await this.renderCategories(content); break;
      case 'submissions': await this.renderSubmissions(content); break;
      case 'timer': await this.renderTimerSettings(content); break;
      case 'users': await this.renderUsers(content); break;
    }

    // Close sidebar on mobile
    if (window.innerWidth <= 900) {
      var sidebar = document.getElementById('admin-sidebar');
      if (sidebar) sidebar.classList.remove('show');
    }
  },

  // ============ DASHBOARD ============
  renderDashboard: async function(container) {
    try {
      var results = await Promise.all([
        db.collection('users').get(),
        db.collection('submissions').get(),
        db.collection('questions').get(),
        db.collection('categories').get()
      ]);

      var usersSnap = results[0];
      var subsSnap = results[1];
      var questionsSnap = results[2];
      var catsSnap = results[3];

      var totalUsers = usersSnap.size;
      var totalQuizzes = subsSnap.size;
      var totalQuestions = questionsSnap.size;

      var totalScore = 0;
      subsSnap.forEach(function(doc) {
        totalScore += doc.data().percentage || 0;
      });
      var avgScore = totalQuizzes > 0 ? Math.round(totalScore / totalQuizzes) : 0;

      var recentSubs = [];
      subsSnap.forEach(function(doc) {
        recentSubs.push({ id: doc.id, data: doc.data() });
      });
      recentSubs.sort(function(a, b) {
        var aTime = a.data.submittedAt ? a.data.submittedAt.seconds : 0;
        var bTime = b.data.submittedAt ? b.data.submittedAt.seconds : 0;
        return bTime - aTime;
      });

      var recentHtml = '';
      var limit = Math.min(recentSubs.length, 10);
      for (var i = 0; i < limit; i++) {
        var sub = recentSubs[i].data;
        var badgeClass = sub.percentage >= 70 ? 'badge-easy' : sub.percentage >= 40 ? 'badge-medium' : 'badge-hard';
        var dateStr = sub.submittedAt ? new Date(sub.submittedAt.seconds * 1000).toLocaleDateString() : 'N/A';
        recentHtml +=
          '<tr>' +
            '<td><strong>' + Utils.escapeHtml(sub.userName || 'Unknown') + '</strong></td>' +
            '<td>' + Utils.escapeHtml(sub.category || '') + '</td>' +
            '<td>' + sub.score + '/' + sub.total + ' (' + sub.percentage + '%)</td>' +
            '<td><span class="badge ' + badgeClass + '">' + sub.grade + '</span></td>' +
            '<td>' + dateStr + '</td>' +
          '</tr>';
      }
      if (recentSubs.length === 0) {
        recentHtml = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:32px;">No submissions yet</td></tr>';
      }

      container.innerHTML =
        '<div class="admin-topbar">' +
          '<h1>📊 Dashboard</h1>' +
          '<button onclick="Utils.toggleDarkMode()" class="theme-toggle" id="theme-toggle">' +
            (document.body.classList.contains('dark-mode') ? '☀️' : '🌙') +
          '</button>' +
        '</div>' +
        '<div class="stats-grid">' +
          '<div class="card stat-card"><div class="stat-icon" style="background:rgba(108,99,255,0.15);color:var(--primary);">👥</div><div class="stat-info"><div class="stat-number">' + totalUsers + '</div><div class="stat-label">Total Students</div></div></div>' +
          '<div class="card stat-card"><div class="stat-icon" style="background:rgba(67,233,123,0.15);color:var(--accent);">📝</div><div class="stat-info"><div class="stat-number">' + totalQuizzes + '</div><div class="stat-label">Quizzes Taken</div></div></div>' +
          '<div class="card stat-card"><div class="stat-icon" style="background:rgba(255,101,132,0.15);color:var(--secondary);">📊</div><div class="stat-info"><div class="stat-number">' + avgScore + '%</div><div class="stat-label">Average Score</div></div></div>' +
          '<div class="card stat-card"><div class="stat-icon" style="background:rgba(255,154,68,0.15);color:var(--accent-orange);">❓</div><div class="stat-info"><div class="stat-number">' + totalQuestions + '</div><div class="stat-label">Total Questions</div></div></div>' +
        '</div>' +
        '<div class="card">' +
          '<h3 style="margin-bottom:16px;">📋 Recent Submissions</h3>' +
          '<div class="table-wrapper"><table class="data-table"><thead><tr><th>Student</th><th>Category</th><th>Score</th><th>Grade</th><th>Date</th></tr></thead>' +
          '<tbody>' + recentHtml + '</tbody></table></div>' +
        '</div>';
    } catch (error) {
      container.innerHTML = '<div class="card text-center" style="padding:48px;"><p>Error loading dashboard: ' + error.message + '</p></div>';
    }
  },

  // ============ ADD QUESTION ============
  renderAddQuestion: async function(container) {
    await this.loadCategories();

    var catOptions = '<option value="">Select Category</option>';
    for (var i = 0; i < this.categories.length; i++) {
      catOptions += '<option value="' + this.categories[i].id + '">' + Utils.escapeHtml(this.categories[i].name) + '</option>';
    }

    container.innerHTML =
      '<div class="admin-topbar"><h1>➕ Add Question</h1></div>' +
      '<div class="card" style="max-width:700px;">' +
        '<form id="add-question-form" onsubmit="Admin.handleAddQuestion(event)">' +
          '<div class="form-group"><label>Category *</label><select class="form-control" id="q-category" required>' + catOptions + '</select></div>' +
          '<div class="form-group"><label>Question *</label><textarea class="form-control" id="q-text" placeholder="Enter the question..." required></textarea></div>' +
          '<div class="form-group"><label>Option A *</label><input type="text" class="form-control" id="q-opt-a" placeholder="Option A" required></div>' +
          '<div class="form-group"><label>Option B *</label><input type="text" class="form-control" id="q-opt-b" placeholder="Option B" required></div>' +
          '<div class="form-group"><label>Option C *</label><input type="text" class="form-control" id="q-opt-c" placeholder="Option C" required></div>' +
          '<div class="form-group"><label>Option D *</label><input type="text" class="form-control" id="q-opt-d" placeholder="Option D" required></div>' +
          '<div class="form-group"><label>Correct Answer *</label><select class="form-control" id="q-correct" required><option value="">Select correct answer</option><option value="0">Option A</option><option value="1">Option B</option><option value="2">Option C</option><option value="3">Option D</option></select></div>' +
          '<div class="form-group"><label>Difficulty</label><select class="form-control" id="q-difficulty"><option value="easy">Easy</option><option value="medium" selected>Medium</option><option value="hard">Hard</option></select></div>' +
          '<button type="submit" class="btn btn-primary btn-block btn-lg">➕ Add Question</button>' +
        '</form>' +
      '</div>';
  },

  handleAddQuestion: async function(e) {
    e.preventDefault();
    var categoryId = document.getElementById('q-category').value;
    var question = document.getElementById('q-text').value.trim();
    var options = [
      document.getElementById('q-opt-a').value.trim(),
      document.getElementById('q-opt-b').value.trim(),
      document.getElementById('q-opt-c').value.trim(),
      document.getElementById('q-opt-d').value.trim()
    ];
    var correctIndex = parseInt(document.getElementById('q-correct').value);
    var difficulty = document.getElementById('q-difficulty').value;

    if (!categoryId || !question || options.some(function(o){return !o;}) || isNaN(correctIndex)) {
      Utils.showToast('Please fill in all fields!', 'error');
      return;
    }

    try {
      Utils.showLoading('Adding question...');
      var catDoc = await db.collection('categories').doc(categoryId).get();
      var categoryName = catDoc.exists ? catDoc.data().name : 'Unknown';

      await db.collection('questions').add({
        categoryId: categoryId,
        categoryName: categoryName,
        question: question,
        options: options,
        correctIndex: correctIndex,
        difficulty: difficulty,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        createdBy: Auth.currentUser.uid
      });

      await db.collection('categories').doc(categoryId).update({
        questionCount: firebase.firestore.FieldValue.increment(1)
      });

      Utils.hideLoading();
      Utils.showToast('Question added successfully! ✅', 'success');
      document.getElementById('add-question-form').reset();
    } catch (error) {
      Utils.hideLoading();
      Utils.showToast('Error: ' + error.message, 'error');
    }
  },

  // ============ MANAGE QUESTIONS ============
  renderManageQuestions: async function(container) {
    try {
      await this.loadCategories();
      Utils.showLoading('Loading questions...');

      var snapshot = await db.collection('questions').orderBy('createdAt', 'desc').get();
      this.questions = [];
      snapshot.forEach(function(doc) {
        Admin.questions.push({ id: doc.id, data: doc.data() });
      });
      Utils.hideLoading();

      var catFilter = '<option value="">All Categories</option>';
      for (var i = 0; i < this.categories.length; i++) {
        catFilter += '<option value="' + this.categories[i].id + '">' + Utils.escapeHtml(this.categories[i].name) + '</option>';
      }

      container.innerHTML =
        '<div class="admin-topbar"><h1>📝 Manage Questions (' + this.questions.length + ')</h1>' +
        '<select class="form-control" id="filter-category" onchange="Admin.filterQuestions()" style="width:auto;">' + catFilter + '</select></div>' +
        '<div class="card"><div class="table-wrapper"><table class="data-table"><thead><tr><th>#</th><th>Question</th><th>Category</th><th>Difficulty</th><th>Actions</th></tr></thead>' +
        '<tbody id="questions-tbody">' + this.renderQuestionsRows(this.questions) + '</tbody></table></div></div>';
    } catch (error) {
      Utils.hideLoading();
      container.innerHTML = '<div class="card text-center" style="padding:48px;"><p>Error: ' + error.message + '</p></div>';
    }
  },

  renderQuestionsRows: function(questions) {
    if (questions.length === 0) {
      return '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:32px;">No questions found</td></tr>';
    }
    var html = '';
    for (var i = 0; i < questions.length; i++) {
      var q = questions[i].data;
      html +=
        '<tr data-category="' + q.categoryId + '">' +
          '<td>' + (i+1) + '</td>' +
          '<td style="max-width:300px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + Utils.escapeHtml(q.question) + '</td>' +
          '<td>' + Utils.escapeHtml(q.categoryName || '') + '</td>' +
          '<td><span class="badge badge-' + (q.difficulty || 'medium') + '">' + (q.difficulty || 'medium') + '</span></td>' +
          '<td><div class="flex gap-1">' +
            '<button class="btn btn-outline btn-sm" onclick="Admin.editQuestion(\'' + questions[i].id + '\')">✏️</button>' +
            '<button class="btn btn-danger btn-sm" onclick="Admin.deleteQuestion(\'' + questions[i].id + '\')">🗑️</button>' +
          '</div></td>' +
        '</tr>';
    }
    return html;
  },

  filterQuestions: function() {
    var catId = document.getElementById('filter-category').value;
    var filtered = catId ? this.questions.filter(function(q) { return q.data.categoryId === catId; }) : this.questions;
    document.getElementById('questions-tbody').innerHTML = this.renderQuestionsRows(filtered);
  },

  editQuestion: async function(questionId) {
    var qItem = this.questions.find(function(q) { return q.id === questionId; });
    if (!qItem) return;
    var q = qItem.data;
    await this.loadCategories();

    var catOptions = '';
    for (var i = 0; i < this.categories.length; i++) {
      var sel = this.categories[i].id === q.categoryId ? ' selected' : '';
      catOptions += '<option value="' + this.categories[i].id + '"' + sel + '>' + Utils.escapeHtml(this.categories[i].name) + '</option>';
    }

    var overlay = document.createElement('div');
    overlay.className = 'modal-overlay active';
    overlay.id = 'edit-modal';
    overlay.innerHTML =
      '<div class="modal">' +
        '<div class="modal-header"><h3>✏️ Edit Question</h3><button class="modal-close" onclick="document.getElementById(\'edit-modal\').remove()">✕</button></div>' +
        '<form onsubmit="Admin.handleEditQuestion(event, \'' + questionId + '\')">' +
          '<div class="form-group"><label>Category</label><select class="form-control" id="edit-category" required>' + catOptions + '</select></div>' +
          '<div class="form-group"><label>Question</label><textarea class="form-control" id="edit-text" required>' + Utils.escapeHtml(q.question) + '</textarea></div>' +
          '<div class="form-group"><label>Option A</label><input type="text" class="form-control" id="edit-opt-a" value="' + Utils.escapeHtml(q.options[0]) + '" required></div>' +
          '<div class="form-group"><label>Option B</label><input type="text" class="form-control" id="edit-opt-b" value="' + Utils.escapeHtml(q.options[1]) + '" required></div>' +
          '<div class="form-group"><label>Option C</label><input type="text" class="form-control" id="edit-opt-c" value="' + Utils.escapeHtml(q.options[2]) + '" required></div>' +
          '<div class="form-group"><label>Option D</label><input type="text" class="form-control" id="edit-opt-d" value="' + Utils.escapeHtml(q.options[3]) + '" required></div>' +
          '<div class="form-group"><label>Correct Answer</label><select class="form-control" id="edit-correct" required>' +
            '<option value="0"' + (q.correctIndex===0?' selected':'') + '>Option A</option>' +
            '<option value="1"' + (q.correctIndex===1?' selected':'') + '>Option B</option>' +
            '<option value="2"' + (q.correctIndex===2?' selected':'') + '>Option C</option>' +
            '<option value="3"' + (q.correctIndex===3?' selected':'') + '>Option D</option>' +
          '</select></div>' +
          '<div class="form-group"><label>Difficulty</label><select class="form-control" id="edit-difficulty">' +
            '<option value="easy"' + (q.difficulty==='easy'?' selected':'') + '>Easy</option>' +
            '<option value="medium"' + (q.difficulty==='medium'?' selected':'') + '>Medium</option>' +
            '<option value="hard"' + (q.difficulty==='hard'?' selected':'') + '>Hard</option>' +
          '</select></div>' +
          '<button type="submit" class="btn btn-primary btn-block">💾 Save Changes</button>' +
        '</form>' +
      '</div>';
    document.body.appendChild(overlay);
  },

  handleEditQuestion: async function(e, questionId) {
    e.preventDefault();
    try {
      Utils.showLoading('Updating question...');
      var categoryId = document.getElementById('edit-category').value;
      var catDoc = await db.collection('categories').doc(categoryId).get();
      var categoryName = catDoc.exists ? catDoc.data().name : 'Unknown';

      await db.collection('questions').doc(questionId).update({
        categoryId: categoryId,
        categoryName: categoryName,
        question: document.getElementById('edit-text').value.trim(),
        options: [
          document.getElementById('edit-opt-a').value.trim(),
          document.getElementById('edit-opt-b').value.trim(),
          document.getElementById('edit-opt-c').value.trim(),
          document.getElementById('edit-opt-d').value.trim()
        ],
        correctIndex: parseInt(document.getElementById('edit-correct').value),
        difficulty: document.getElementById('edit-difficulty').value,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      Utils.hideLoading();
      Utils.showToast('Question updated! ✅', 'success');
      document.getElementById('edit-modal').remove();
      this.showSection('manage-questions');
    } catch (error) {
      Utils.hideLoading();
      Utils.showToast('Error: ' + error.message, 'error');
    }
  },

  deleteQuestion: async function(questionId) {
    if (!confirm('Are you sure you want to delete this question?')) return;
    try {
      var qItem = this.questions.find(function(q) { return q.id === questionId; });
      await db.collection('questions').doc(questionId).delete();

      if (qItem && qItem.data.categoryId) {
        await db.collection('categories').doc(qItem.data.categoryId).update({
          questionCount: firebase.firestore.FieldValue.increment(-1)
        });
      }
      Utils.showToast('Question deleted! 🗑️', 'success');
      this.showSection('manage-questions');
    } catch (error) {
      Utils.showToast('Error: ' + error.message, 'error');
    }
  },

  // ============ CATEGORIES ============
  renderCategories: async function(container) {
    try {
      await this.loadCategories();
      var colors = ['blue', 'pink', 'green', 'orange', 'info'];
      var icons = ['🌐', '🎨', '⚡', '⚛️', '📦', '🔧', '📱', '🗄️'];

      var cardsHtml = '';
      for (var i = 0; i < this.categories.length; i++) {
        var c = this.categories[i];
        cardsHtml +=
          '<div class="card category-card" data-color="' + (c.color || colors[i % colors.length]) + '">' +
            '<div class="cat-icon">' + (c.icon || icons[i % icons.length]) + '</div>' +
            '<h3>' + Utils.escapeHtml(c.name) + '</h3>' +
            '<p class="cat-desc">' + Utils.escapeHtml(c.description || 'No description') + '</p>' +
            '<div class="cat-meta"><span>❓ ' + (c.questionCount || 0) + ' questions</span><span>⏱️ ' + (c.timer || 10) + ' min</span></div>' +
            '<div class="flex gap-1" style="margin-top:16px;">' +
              '<button class="btn btn-outline btn-sm" onclick="Admin.editCategory(\'' + c.id + '\')">✏️ Edit</button>' +
              '<button class="btn btn-danger btn-sm" onclick="Admin.deleteCategory(\'' + c.id + '\')">🗑️ Delete</button>' +
            '</div>' +
          '</div>';
      }

      if (this.categories.length === 0) {
        cardsHtml = '<div class="card text-center" style="padding:48px;grid-column:1/-1;"><p style="font-size:48px;margin-bottom:16px;">📂</p><p style="color:var(--text-muted);">No categories yet. Create your first one!</p></div>';
      }

      container.innerHTML =
        '<div class="admin-topbar"><h1>📂 Manage Categories</h1>' +
        '<button class="btn btn-primary" onclick="Admin.showAddCategoryModal()">➕ Add Category</button></div>' +
        '<div class="categories-grid">' + cardsHtml + '</div>';
    } catch (error) {
      container.innerHTML = '<div class="card text-center" style="padding:48px;"><p>Error: ' + error.message + '</p></div>';
    }
  },

  showAddCategoryModal: function() {
    var overlay = document.createElement('div');
    overlay.className = 'modal-overlay active';
    overlay.id = 'cat-modal';
    overlay.innerHTML =
      '<div class="modal">' +
        '<div class="modal-header"><h3>➕ Add Category</h3><button class="modal-close" onclick="document.getElementById(\'cat-modal\').remove()">✕</button></div>' +
        '<form onsubmit="Admin.handleAddCategory(event)">' +
          '<div class="form-group"><label>Category Name *</label><input type="text" class="form-control" id="cat-name" placeholder="e.g. JavaScript" required></div>' +
          '<div class="form-group"><label>Description</label><textarea class="form-control" id="cat-desc" placeholder="Brief description..."></textarea></div>' +
          '<div class="form-group"><label>Icon (emoji)</label><input type="text" class="form-control" id="cat-icon" placeholder="e.g. ⚡" maxlength="4"></div>' +
          '<div class="form-group"><label>Timer (minutes)</label><input type="number" class="form-control" id="cat-timer" value="10" min="1" max="120"></div>' +
          '<div class="form-group"><label>Color Theme</label><select class="form-control" id="cat-color"><option value="blue">Blue</option><option value="pink">Pink</option><option value="green">Green</option><option value="orange">Orange</option><option value="info">Teal</option></select></div>' +
          '<button type="submit" class="btn btn-primary btn-block">➕ Create Category</button>' +
        '</form>' +
      '</div>';
    document.body.appendChild(overlay);
  },

  handleAddCategory: async function(e) {
    e.preventDefault();
    var name = document.getElementById('cat-name').value.trim();
    if (!name) { Utils.showToast('Please enter a category name!', 'error'); return; }

    try {
      Utils.showLoading('Creating category...');
      await db.collection('categories').add({
        name: name,
        description: document.getElementById('cat-desc').value.trim(),
        icon: document.getElementById('cat-icon').value.trim() || '📚',
        timer: parseInt(document.getElementById('cat-timer').value) || 10,
        color: document.getElementById('cat-color').value,
        questionCount: 0,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      Utils.hideLoading();
      Utils.showToast('Category created! ✅', 'success');
      document.getElementById('cat-modal').remove();
      this.showSection('categories');
    } catch (error) {
      Utils.hideLoading();
      Utils.showToast('Error: ' + error.message, 'error');
    }
  },

  editCategory: async function(catId) {
    var cat = this.categories.find(function(c) { return c.id === catId; });
    if (!cat) return;

    var overlay = document.createElement('div');
    overlay.className = 'modal-overlay active';
    overlay.id = 'cat-edit-modal';
    overlay.innerHTML =
      '<div class="modal">' +
        '<div class="modal-header"><h3>✏️ Edit Category</h3><button class="modal-close" onclick="document.getElementById(\'cat-edit-modal\').remove()">✕</button></div>' +
        '<form onsubmit="Admin.handleEditCategory(event, \'' + catId + '\')">' +
          '<div class="form-group"><label>Category Name *</label><input type="text" class="form-control" id="edit-cat-name" value="' + Utils.escapeHtml(cat.name) + '" required></div>' +
          '<div class="form-group"><label>Description</label><textarea class="form-control" id="edit-cat-desc">' + Utils.escapeHtml(cat.description || '') + '</textarea></div>' +
          '<div class="form-group"><label>Icon (emoji)</label><input type="text" class="form-control" id="edit-cat-icon" value="' + (cat.icon || '📚') + '" maxlength="4"></div>' +
          '<div class="form-group"><label>Timer (minutes)</label><input type="number" class="form-control" id="edit-cat-timer" value="' + (cat.timer || 10) + '" min="1" max="120"></div>' +
          '<div class="form-group"><label>Color</label><select class="form-control" id="edit-cat-color">' +
            '<option value="blue"' + (cat.color==='blue'?' selected':'') + '>Blue</option>' +
            '<option value="pink"' + (cat.color==='pink'?' selected':'') + '>Pink</option>' +
            '<option value="green"' + (cat.color==='green'?' selected':'') + '>Green</option>' +
            '<option value="orange"' + (cat.color==='orange'?' selected':'') + '>Orange</option>' +
            '<option value="info"' + (cat.color==='info'?' selected':'') + '>Teal</option>' +
          '</select></div>' +
          '<button type="submit" class="btn btn-primary btn-block">💾 Save Changes</button>' +
        '</form>' +
      '</div>';
    document.body.appendChild(overlay);
  },

  handleEditCategory: async function(e, catId) {
    e.preventDefault();
    try {
      Utils.showLoading('Updating category...');
      var newName = document.getElementById('edit-cat-name').value.trim();

      await db.collection('categories').doc(catId).update({
        name: newName,
        description: document.getElementById('edit-cat-desc').value.trim(),
        icon: document.getElementById('edit-cat-icon').value.trim() || '📚',
        timer: parseInt(document.getElementById('edit-cat-timer').value) || 10,
        color: document.getElementById('edit-cat-color').value,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      // Update name in all questions
      var questionsSnap = await db.collection('questions').where('categoryId', '==', catId).get();
      var batch = db.batch();
      questionsSnap.forEach(function(doc) { batch.update(doc.ref, { categoryName: newName }); });
      await batch.commit();

      Utils.hideLoading();
      Utils.showToast('Category updated! ✅', 'success');
      document.getElementById('cat-edit-modal').remove();
      this.showSection('categories');
    } catch (error) {
      Utils.hideLoading();
      Utils.showToast('Error: ' + error.message, 'error');
    }
  },

  deleteCategory: async function(catId) {
    if (!confirm('Delete this category? All its questions will also be deleted!')) return;
    try {
      Utils.showLoading('Deleting category...');
      var questions = await db.collection('questions').where('categoryId', '==', catId).get();
      var batch = db.batch();
      questions.forEach(function(doc) { batch.delete(doc.ref); });
      await batch.commit();
      await db.collection('categories').doc(catId).delete();
      Utils.hideLoading();
      Utils.showToast('Category deleted! 🗑️', 'success');
      this.showSection('categories');
    } catch (error) {
      Utils.hideLoading();
      Utils.showToast('Error: ' + error.message, 'error');
    }
  },

  // ============ SUBMISSIONS ============
  renderSubmissions: async function(container) {
    try {
      Utils.showLoading('Loading submissions...');
      await this.loadCategories();

      var snapshot = await db.collection('submissions').orderBy('submittedAt', 'desc').get();
      this.submissions = [];
      snapshot.forEach(function(doc) { Admin.submissions.push({ id: doc.id, data: doc.data() }); });
      Utils.hideLoading();

      var catFilter = '<option value="">All Categories</option>';
      for (var i = 0; i < this.categories.length; i++) {
        catFilter += '<option value="' + Utils.escapeHtml(this.categories[i].name) + '">' + Utils.escapeHtml(this.categories[i].name) + '</option>';
      }

      container.innerHTML =
        '<div class="admin-topbar"><h1>📥 Submissions (' + this.submissions.length + ')</h1>' +
        '<select class="form-control" id="sub-filter" onchange="Admin.filterSubmissions()" style="width:auto;">' + catFilter + '</select></div>' +
        '<div class="card"><div class="table-wrapper"><table class="data-table"><thead><tr><th>#</th><th>Student</th><th>Email</th><th>Category</th><th>Score</th><th>%</th><th>Grade</th><th>Time</th><th>Date</th></tr></thead>' +
        '<tbody id="submissions-tbody">' + this.renderSubmissionRows(this.submissions) + '</tbody></table></div></div>';
    } catch (error) {
      Utils.hideLoading();
      container.innerHTML = '<div class="card text-center" style="padding:48px;"><p>Error: ' + error.message + '</p></div>';
    }
  },

  renderSubmissionRows: function(subs) {
    if (subs.length === 0) return '<tr><td colspan="9" style="text-align:center;color:var(--text-muted);padding:32px;">No submissions found</td></tr>';
    var html = '';
    for (var i = 0; i < subs.length; i++) {
      var s = subs[i].data;
      var badge = s.percentage >= 70 ? 'badge-easy' : s.percentage >= 40 ? 'badge-medium' : 'badge-hard';
      var date = s.submittedAt ? new Date(s.submittedAt.seconds * 1000).toLocaleDateString() : 'N/A';
      html +=
        '<tr data-category="' + Utils.escapeHtml(s.category||'') + '">' +
          '<td>' + (i+1) + '</td>' +
          '<td><strong>' + Utils.escapeHtml(s.userName||'Unknown') + '</strong></td>' +
          '<td>' + Utils.escapeHtml(s.userEmail||'') + '</td>' +
          '<td>' + Utils.escapeHtml(s.category||'') + '</td>' +
          '<td>' + s.score + '/' + s.total + '</td>' +
          '<td>' + s.percentage + '%</td>' +
          '<td><span class="badge ' + badge + '">' + s.grade + '</span></td>' +
          '<td>' + (s.timeUsed||'N/A') + '</td>' +
          '<td>' + date + '</td>' +
        '</tr>';
    }
    return html;
  },

  filterSubmissions: function() {
    var cat = document.getElementById('sub-filter').value;
    var filtered = cat ? this.submissions.filter(function(s) { return s.data.category === cat; }) : this.submissions;
    document.getElementById('submissions-tbody').innerHTML = this.renderSubmissionRows(filtered);
  },

  // ============ TIMER SETTINGS ============
  renderTimerSettings: async function(container) {
    await this.loadCategories();
    var html = '';
    for (var i = 0; i < this.categories.length; i++) {
      var c = this.categories[i];
      html +=
        '<div class="flex-between" style="padding:16px 0;border-bottom:1px solid var(--border);">' +
          '<div><strong>' + (c.icon||'📚') + ' ' + Utils.escapeHtml(c.name) + '</strong>' +
          '<div style="font-size:13px;color:var(--text-muted);">' + (c.questionCount||0) + ' questions</div></div>' +
          '<div class="flex gap-1" style="align-items:center;">' +
            '<input type="number" class="form-control" id="timer-' + c.id + '" value="' + (c.timer||10) + '" min="1" max="120" style="width:80px;text-align:center;">' +
            '<span style="font-size:14px;color:var(--text-muted);">mins</span>' +
            '<button class="btn btn-primary btn-sm" onclick="Admin.updateTimer(\'' + c.id + '\')">Save</button>' +
          '</div>' +
        '</div>';
    }
    if (this.categories.length === 0) {
      html = '<div class="text-center" style="padding:32px;color:var(--text-muted);">No categories yet.</div>';
    }
    container.innerHTML =
      '<div class="admin-topbar"><h1>⏱️ Timer Settings</h1></div>' +
      '<div class="card" style="max-width:600px;"><p style="color:var(--text-muted);margin-bottom:24px;">Set quiz duration per category. Auto-submits when time runs out.</p>' + html + '</div>';
  },

  updateTimer: async function(catId) {
    var timer = parseInt(document.getElementById('timer-' + catId).value);
    if (!timer || timer < 1) { Utils.showToast('Invalid timer!', 'error'); return; }
    try {
      await db.collection('categories').doc(catId).update({ timer: timer });
      Utils.showToast('Timer updated! ⏱️', 'success');
    } catch (error) {
      Utils.showToast('Error: ' + error.message, 'error');
    }
  },

  // ============ USERS ============
  renderUsers: async function(container) {
    try {
      Utils.showLoading('Loading users...');
      var snapshot = await db.collection('users').get();
      var users = [];
      snapshot.forEach(function(doc) { users.push({ id: doc.id, data: doc.data() }); });
      Utils.hideLoading();

      var rowsHtml = '';
      for (var i = 0; i < users.length; i++) {
        var u = users[i].data;
        var roleBadge = u.role === 'admin' ? 'badge-hard' : 'badge-easy';
        rowsHtml +=
          '<tr>' +
            '<td>' + (i+1) + '</td>' +
            '<td><strong>' + Utils.escapeHtml(u.displayName||'Unknown') + '</strong></td>' +
            '<td>' + Utils.escapeHtml(u.email||'') + '</td>' +
            '<td><span class="badge ' + roleBadge + '">' + (u.role||'student') + '</span></td>' +
            '<td>' + (u.totalQuizzes||0) + '</td>' +
            '<td>' + (u.averageScore||0) + '%</td>' +
            '<td>' + (u.bestScore||0) + '%</td>' +
          '</tr>';
      }

      container.innerHTML =
        '<div class="admin-topbar"><h1>👥 Users (' + users.length + ')</h1></div>' +
        '<div class="card"><div class="table-wrapper"><table class="data-table"><thead><tr><th>#</th><th>Name</th><th>Email</th><th>Role</th><th>Quizzes</th><th>Avg</th><th>Best</th></tr></thead>' +
        '<tbody>' + rowsHtml + '</tbody></table></div></div>';
    } catch (error) {
      Utils.hideLoading();
      container.innerHTML = '<div class="card text-center" style="padding:48px;"><p>Error: ' + error.message + '</p></div>';
    }
  },

  // ============ HELPERS ============
  loadCategories: async function() {
    try {
      var snapshot = await db.collection('categories').orderBy('createdAt', 'asc').get();
      this.categories = [];
      snapshot.forEach(function(doc) {
        var data = doc.data();
        data.id = doc.id;
        Admin.categories.push(data);
      });
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  },

  toggleSidebar: function() {
    var sidebar = document.querySelector('.admin-sidebar');
    if (sidebar) sidebar.classList.toggle('show');
  }
};

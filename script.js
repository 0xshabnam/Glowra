// ==========================
// FRAMEWORK7 INITIALISATION
// ==========================

var app = new Framework7({
  el: '#app',
  name: 'Glowra',
  theme: 'ios'
});

// ---- Section navigation ----
var sections = ['goals', 'water', 'diet', 'workout', 'cycle'];
var currentSection = 'goals';

// Tab accent colors per section
var sectionColors = {
  goals:   '#E8547A',
  water:   '#3A9FD8',
  diet:    '#3E9A70',
  workout: '#7050C8',
  cycle:   '#9040E8'
};

function navigateTo(section) {
  // Hide all sections
  for (var i = 0; i < sections.length; i++) {
    var el = document.getElementById('section-' + sections[i]);
    if (el) el.style.display = 'none';
  }

  // Show target section
  var target = document.getElementById('section-' + section);
  if (target) target.style.display = 'block';
  currentSection = section;

  // Update bottom tabbar
  for (var j = 0; j < sections.length; j++) {
    var tab = document.getElementById('tabnav-' + sections[j]);
    if (tab) tab.classList.remove('glowra-tab-active');
  }
  var activeTab = document.getElementById('tabnav-' + section);
  if (activeTab) activeTab.classList.add('glowra-tab-active');

  // Update accent color
  document.documentElement.style.setProperty(
    '--tab-active', sectionColors[section] || '#E8547A'
  );

  // Scroll to top
  var pageContent = document.querySelector('.page-content');
  if (pageContent) pageContent.scrollTop = 0;

  // Re-render the tracker for this section
  setTimeout(function() {
    if (section === 'goals')   {
      renderGoals();
      updateProgress();
    }
    if (section === 'water')   { renderWater(); }
    if (section === 'diet')    {
      renderDiet();
      renderPastLog();
      renderDietChart();
    }
    if (section === 'workout') {
      renderExerciseList();
      renderCardioList();
      renderWorkoutChart();
      renderPastWorkouts();
      renderTemplateChips();
    }
    if (section === 'cycle')   { renderCycleMain(); }
  }, 50);

  return false;
}

// Re-render the tracker for this section
setTimeout(function() {
  if (section === 'goals')   { renderGoals(); updateProgress(); }
  if (section === 'water')   { renderWater(); }
  if (section === 'diet')    { renderDiet(); }
}, 50);

// ---- Theme toggle ----
function toggleTheme() {
  document.body.classList.toggle('dark');
  var isDark = document.body.classList.contains('dark');
  var icon = document.getElementById('navbar-theme-icon');
  if (icon) icon.textContent = isDark ? 'sun_max' : 'moon';
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
}

// Restore dark mode on load
if (localStorage.getItem('theme') === 'dark') {
  document.body.classList.add('dark');
  var themeIcon = document.getElementById('navbar-theme-icon');
  if (themeIcon) themeIcon.textContent = 'sun_max';
}

// ---- Show the auth overlay ----
function showAuthOverlay(tab) {
  var overlay = document.getElementById('auth-overlay');
  overlay.classList.add('active');
  switchAuthTab(tab || 'login');
  // Prevent scrolling while overlay is open
  document.body.style.overflow = 'hidden';
}

// ---- Hide the auth overlay ----
function hideAuthOverlay() {
  var overlay = document.getElementById('auth-overlay');
  overlay.classList.remove('active');
  document.body.style.overflow = '';
  // Clear errors
  document.getElementById('login-error').style.display  = 'none';
  document.getElementById('signup-error').style.display = 'none';
}

// ---- Switch between Login and Signup tabs ----
function switchAuthTab(tab) {
  var loginForm  = document.getElementById('login-form');
  var signupForm = document.getElementById('signup-form');
  var tabLogin   = document.getElementById('tab-login');
  var tabSignup  = document.getElementById('tab-signup');

  if (tab === 'login') {
    loginForm.style.display  = 'block';
    signupForm.style.display = 'none';
    tabLogin.classList.add('active');
    tabSignup.classList.remove('active');
  } else {
    loginForm.style.display  = 'none';
    signupForm.style.display = 'block';
    tabSignup.classList.add('active');
    tabLogin.classList.remove('active');
  }
}

// ---- Get all users from localStorage ----
function getUsers() {
  var saved = localStorage.getItem('glow-users');
  return saved ? JSON.parse(saved) : [];
}

// ---- Save all users to localStorage ----
function saveUsers(users) {
  localStorage.setItem('glow-users', JSON.stringify(users));
}

// ---- Get currently logged in user ----
function getCurrentUser() {
  var saved = localStorage.getItem('glow-current-user');
  return saved ? JSON.parse(saved) : null;
}

function clearInputErrors(ids) {
  for (var i = 0; i < ids.length; i++) {
    var el = document.getElementById(ids[i]);
    if (el) el.classList.remove('input-error');
  }
}

function showInputError(id, errorEl, msg) {
  var el = document.getElementById(id);
  if (el) el.classList.add('input-error');
  errorEl.textContent   = msg;
  errorEl.style.display = 'block';
}

// ---- Sign up a new user ----
function signupUser() {
  var name       = document.getElementById('signup-name').value.trim();
  var identifier = document.getElementById('signup-identifier').value.trim();
  var password   = document.getElementById('signup-password').value.trim();
  var errorEl    = document.getElementById('signup-error');

  clearInputErrors(['signup-name', 'signup-identifier', 'signup-password']);
  errorEl.style.display = 'none';

  if (!name) {
    showInputError('signup-name', errorEl, 'Please enter your name.');
    return;
  }
  if (!identifier) {
    showInputError('signup-identifier', errorEl, 'Please enter your email or phone.');
    return;
  }
  if (!password) {
    showInputError('signup-password', errorEl, 'Please create a password.');
    return;
  }
  if (password.length < 6) {
    showInputError('signup-password', errorEl, 'Password must be at least 6 characters.');
    return;
  }

  var users       = getUsers();
  var alreadyExists = false;
  for (var i = 0; i < users.length; i++) {
    if (users[i].identifier === identifier) {
      alreadyExists = true;
      break;
    }
  }

  if (alreadyExists) {
    showInputError('signup-identifier', errorEl, 'An account with this email/phone already exists.');
    return;
  }

  // Create new user object
  var newUser = {
    id:         Date.now(),
    name:       name,
    identifier: identifier,
    password:   password,
    createdAt:  new Date().toISOString()
  };

  users.push(newUser);
  saveUsers(users);

  // Automatically log them in after signup
  loginWithUser(newUser);
}

// ---- Log in an existing user ----
function loginUser() {
  var identifier = document.getElementById('login-identifier').value.trim();
  var password   = document.getElementById('login-password').value.trim();
  var errorEl    = document.getElementById('login-error');

  clearInputErrors(['login-identifier', 'login-password']);
  errorEl.style.display = 'none';

  if (!identifier) {
    showInputError('login-identifier', errorEl, 'Please enter your email or phone.');
    return;
  }
  if (!password) {
    showInputError('login-password', errorEl, 'Please enter your password.');
    return;
  }

  var users     = getUsers();
  var foundUser = null;

  for (var i = 0; i < users.length; i++) {
    if (users[i].identifier === identifier && users[i].password === password) {
      foundUser = users[i];
      break;
    }
  }

  if (!foundUser) {
    showInputError('login-identifier', errorEl, 'Incorrect email/phone or password.');
    showInputError('login-password', errorEl, 'Incorrect email/phone or password.');
    return;
  }

  loginWithUser(foundUser);
}

function loginWithUser(user) {
  // Save current user to localStorage
  localStorage.setItem('glow-current-user', JSON.stringify(user));

  updateAuthUI(user);
  reloadAllTrackers();
  hideAuthOverlay();
  // Clear all form inputs
  document.getElementById('login-identifier').value  = '';
  document.getElementById('login-password').value    = '';
  document.getElementById('signup-name').value       = '';
  document.getElementById('signup-identifier').value = '';
  document.getElementById('signup-password').value   = '';
}

function logoutUser() {
  localStorage.removeItem('glow-current-user');
  updateAuthUI(null);
  // Reload all trackers with guest data
  reloadAllTrackers();
}

// Reload every tracker when user switches
function reloadAllTrackers() {
  loadGoals();
  loadWater();
  loadDiet();
  loadWorkout();
  loadCycle();
}

// ---- Update the navbar to show logged in / logged out state ----
function updateAuthUI(user) {
  var authBtn   = document.getElementById('nav-auth-btn');
  var userBadge = document.getElementById('nav-user-badge');
  var navAvatar = document.getElementById('nav-avatar');

  if (user) {
    if (authBtn)   authBtn.style.display   = 'none';
    if (userBadge) userBadge.style.display = 'flex';
    if (navAvatar) navAvatar.textContent   = user.name.charAt(0).toUpperCase();
  } else {
    if (authBtn)   authBtn.style.display   = 'flex';
    if (userBadge) userBadge.style.display = 'none';
  }
  // Also update the settings sheet
  updateSheetAuthUI(user);
}

// ---- Toggle password visibility ----
function togglePassword(inputId, btn) {
  var input = document.getElementById(inputId);
  if (input.type === 'password') {
    input.type  = 'text';
    btn.textContent = '🙈';
  } else {
    input.type  = 'password';
    btn.textContent = '👁';
  }
}

// Clear red border as soon as user starts correcting a field
['login-identifier','login-password','signup-name','signup-identifier','signup-password']
  .forEach(function(id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('input', function() { el.classList.remove('input-error'); });
  });

// ---- Close overlay when clicking outside the box ----
document.getElementById('auth-overlay').addEventListener('click', function(e) {
  if (e.target === this) {
    hideAuthOverlay();
  }
});

// ---- Close overlay with Escape key ----
document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape') {
    hideAuthOverlay();
  }
});

// ---- Check login state on page load ----
function initAuth() {
  var user = getCurrentUser();
  if (user) {
    updateAuthUI(user);
  }
}

initAuth();

// ============================================================
// SETTINGS BOTTOM SHEET
// ============================================================

function openSettings() {
  document.getElementById('settings-overlay').classList.add('open');
  document.getElementById('settings-sheet').classList.add('open');
  document.body.style.overflow = 'hidden';

  // Sync toggle state with current theme
  var isDark   = document.body.classList.contains('dark');
  var toggle   = document.getElementById('sheet-toggle');
  var icon     = document.getElementById('sheet-theme-icon');
  var label    = document.getElementById('sheet-theme-label');
  if (toggle) toggle.classList.toggle('on', isDark);
  if (icon)   icon.textContent  = isDark ? 'sun_max' : 'moon';
  if (label)  label.textContent = isDark ? 'Light Mode' : 'Dark Mode';
}

function closeSettings() {
  document.getElementById('settings-overlay').classList.remove('open');
  document.getElementById('settings-sheet').classList.remove('open');
  document.body.style.overflow = '';
}

function toggleThemeFromSheet() {
  document.body.classList.toggle('dark');
  var isDark = document.body.classList.contains('dark');

  // Update toggle
  var toggle = document.getElementById('sheet-toggle');
  var icon   = document.getElementById('sheet-theme-icon');
  var label  = document.getElementById('sheet-theme-label');
  if (toggle) toggle.classList.toggle('on', isDark);
  if (icon)   icon.textContent  = isDark ? 'sun_max' : 'moon';
  if (label)  label.textContent = isDark ? 'Light Mode' : 'Dark Mode';

  // Also update navbar icon if it exists
  var navIcon = document.getElementById('navbar-theme-icon');
  if (navIcon) navIcon.textContent = isDark ? 'sun_max' : 'moon';

  localStorage.setItem('theme', isDark ? 'dark' : 'light');
}

function openAuthFromSheet(tab) {
  closeSettings();
  setTimeout(function() {
    showAuthOverlay(tab);
  }, 300);
}

function logoutFromSheet() {
  closeSettings();
  setTimeout(function() {
    logoutUser();
  }, 300);
}

// Update sheet UI when auth state changes
function updateSheetAuthUI(user) {
  var sheetUser      = document.getElementById('sheet-user');
  var sheetUserName  = document.getElementById('sheet-user-name');
  var sheetUserEmail = document.getElementById('sheet-user-email');
  var sheetAvatar    = document.getElementById('sheet-user-avatar');
  var loginRow       = document.getElementById('sheet-login-row');
  var signupRow      = document.getElementById('sheet-signup-row');
  var logoutRow      = document.getElementById('sheet-logout-row');

  if (user) {
    if (sheetUser)      sheetUser.style.display      = 'flex';
    if (sheetUserName)  sheetUserName.textContent     = user.name;
    if (sheetUserEmail) sheetUserEmail.textContent    = user.identifier;
    if (sheetAvatar)    sheetAvatar.textContent       = user.name.charAt(0).toUpperCase();
    if (loginRow)       loginRow.style.display        = 'none';
    if (signupRow)      signupRow.style.display       = 'none';
    if (logoutRow)      logoutRow.style.display       = 'flex';
  } else {
    if (sheetUser)  sheetUser.style.display  = 'none';
    if (loginRow)   loginRow.style.display   = 'flex';
    if (signupRow)  signupRow.style.display  = 'flex';
    if (logoutRow)  logoutRow.style.display  = 'none';
  }
}

function getUserPrefix() {
  var user = getCurrentUser();
  if (user && user.id) {
    return 'user-' + user.id + '-';
  }
  return 'guest-';
}

// Save a value to localStorage with user prefix
function userSet(key, value) {
  localStorage.setItem(getUserPrefix() + key, value);
}

// Get a value from localStorage with user prefix
function userGet(key) {
  return localStorage.getItem(getUserPrefix() + key);
}

// Remove a value from localStorage with user prefix
function userRemove(key) {
  localStorage.removeItem(getUserPrefix() + key);
}

// ===== DATE =====
var today  = new Date();
var dateOptions = {
  weekday: 'long',
  year:    'numeric',
  month:   'long',
  day:     'numeric'
};
var dateEl = document.getElementById('today-date');
if (dateEl) {
  dateEl.textContent = today.toLocaleDateString('en-US', dateOptions);
}
// Also update panel date
var panelDateEl = document.getElementById('panel-date');
if (panelDateEl) {
  panelDateEl.textContent = today.toLocaleDateString('en-US', dateOptions);
}

// ===== QUOTES =====
var quotes = [
  'She believed she could, so she did.',
  'Your only limit is your mind.',
  'Glow different. Glow you.',
  'Small steps every day = big change.',
  'You are becoming who you are meant to be.',
  'Progress, not perfection.',
  'Take care of your body. It is the only place you have to live.',
  'You have survived 100% of your bad days so far.'
];
var startOfYear = new Date(today.getFullYear(), 0, 0);
var diff        = today - startOfYear;
var dayOfYear   = Math.floor(diff / 86400000);
document.getElementById('quote-text').textContent = quotes[dayOfYear % quotes.length];


// ===== DAILY GOALS =====
var goals = [];

function saveGoals() {
  userSet('custom-goals', JSON.stringify(goals));
}

function updateProgress() {
  var total   = goals.length;
  var checked = 0;
  for (var i = 0; i < goals.length; i++) {
    if (goals[i].checked === true) checked++;
  }
  var percentage = total > 0 ? (checked / total) * 100 : 0;

  // Thin progress bar
  var bar = document.getElementById('goals-progress');
  if (bar) bar.style.width = percentage + '%';

  // Pill label "3 of 5"
  var label = document.getElementById('goals-hero-label');
  if (label) {
    label.textContent = total === 0
      ? 'No goals yet'
      : checked + ' of ' + total;
  }

  // Count badge
  var badge = document.getElementById('goals-count-badge');
  if (badge) badge.textContent = total;
}

function renderGoals() {
  var list     = document.getElementById('goals-list');
  var emptyMsg = document.getElementById('empty-msg');
  list.innerHTML = '';
  if (goals.length === 0) {
    emptyMsg.style.display = 'block';
    updateProgress();
    return;
  }
  emptyMsg.style.display = 'none';
  for (var i = 0; i < goals.length; i++) {
    var goal = goals[i];
    var li   = document.createElement('li');
    li.className = 'goal-item';
    li.setAttribute('data-id', goal.id);
    var checkDiv = document.createElement('div');
    checkDiv.className = goal.checked ? 'checkmark checked' : 'checkmark';
    checkDiv.setAttribute('onclick', 'toggleGoal(' + goal.id + ')');
    var textSpan = document.createElement('span');
    textSpan.className   = goal.checked ? 'goal-text done' : 'goal-text';
    textSpan.textContent = goal.text;
    textSpan.setAttribute('ondblclick', 'startEdit(' + goal.id + ')');
    var actionsDiv = document.createElement('div');
    actionsDiv.className = 'goal-actions';
    var editBtn = document.createElement('button');
    editBtn.className   = 'goal-action-btn';
    editBtn.textContent = 'Edit';
    editBtn.setAttribute('onclick', 'startEdit(' + goal.id + ')');
    var deleteBtn = document.createElement('button');
    deleteBtn.className   = 'goal-action-btn';
    deleteBtn.textContent = 'Del';
    deleteBtn.setAttribute('onclick', 'deleteGoal(' + goal.id + ')');
    actionsDiv.appendChild(editBtn);
    actionsDiv.appendChild(deleteBtn);
    li.appendChild(checkDiv);
    li.appendChild(textSpan);
    li.appendChild(actionsDiv);
    list.appendChild(li);
  }
  updateProgress();
}

function toggleGoal(id) {
  for (var i = 0; i < goals.length; i++) {
    if (goals[i].id === id) { goals[i].checked = !goals[i].checked; break; }
  }
  saveGoals();
  renderGoals();
}

function addGoal() {
  var input = document.getElementById('new-goal-input');
  var text  = input.value.trim();
  if (text === '') { input.focus(); return; }
  goals.push({ id: Date.now(), text: text, checked: false });
  saveGoals();
  renderGoals();
  input.value = '';
  input.focus();
}

function deleteGoal(id) {
  var newGoals = [];
  for (var i = 0; i < goals.length; i++) {
    if (goals[i].id !== id) newGoals.push(goals[i]);
  }
  goals = newGoals;
  saveGoals();
  renderGoals();
}

function startEdit(id) {
  var goal = null;
  for (var i = 0; i < goals.length; i++) {
    if (goals[i].id === id) { goal = goals[i]; break; }
  }
  if (!goal) return;
  var li = document.querySelector('[data-id="' + id + '"]');
  if (!li) return;
  li.innerHTML = '';
  var checkDiv = document.createElement('div');
  checkDiv.className = goal.checked ? 'checkmark checked' : 'checkmark';
  var editInput = document.createElement('input');
  editInput.className = 'goal-edit-input';
  editInput.type      = 'text';
  editInput.value     = goal.text;
  editInput.maxLength = 60;
  editInput.id        = 'edit-input-' + id;
  var saveBtn = document.createElement('button');
  saveBtn.className   = 'goal-save-btn';
  saveBtn.textContent = 'Save';
  saveBtn.setAttribute('onclick', 'saveEdit(' + id + ')');
  li.appendChild(checkDiv);
  li.appendChild(editInput);
  li.appendChild(saveBtn);
  editInput.focus();
  editInput.addEventListener('keydown', function(e) {
    if (e.key === 'Enter')  saveEdit(id);
    if (e.key === 'Escape') renderGoals();
  });
}

function saveEdit(id) {
  var editInput = document.getElementById('edit-input-' + id);
  if (!editInput) return;
  var newText = editInput.value.trim();
  if (newText === '') return;
  for (var i = 0; i < goals.length; i++) {
    if (goals[i].id === id) { goals[i].text = newText; break; }
  }
  saveGoals();
  renderGoals();
}

function checkGoalsDailyReset() {
  var todayStr = new Date().toISOString().split('T')[0];
  var lastDate = userGet('last-goals-date');
  if (lastDate !== todayStr) {
    for (var i = 0; i < goals.length; i++) goals[i].checked = false;
    saveGoals();
    userSet('last-goals-date', todayStr);
  }
}

function loadGoals() {
  var saved = userGet('custom-goals');
  if (saved) {
    goals = JSON.parse(saved);
  } else {
    goals = [
      { id: 1, text: 'Drink 8 glasses of water', checked: false },
      { id: 2, text: 'Move your body',            checked: false },
      { id: 3, text: 'Eat something nutritious',  checked: false },
      { id: 4, text: 'Get 7-8 hours of sleep',    checked: false },
      { id: 5, text: '10 minutes of self care',   checked: false }
    ];
    saveGoals();
  }
  checkGoalsDailyReset();
  renderGoals();
}

document.getElementById('add-goal-btn').addEventListener('click', addGoal);
document.getElementById('new-goal-input').addEventListener('keydown', function(e) {
  if (e.key === 'Enter') addGoal();
});

setTimeout(function() {
  loadGoals();
  loadWater();
  loadDiet();
  loadWorkout();
  loadCycle();
  navigateTo('goals');
}, 300);


// ===== WATER TRACKER =====
var waterMl   = 0;
var waterGoal = 3000;

var waterMessages = [
  'Stay hydrated bestie! 🌸',
  'Good start! Keep sipping 💧',
  'You are doing great! 💦',
  'Halfway there! Keep going 🌊',
  'More than halfway! Amazing 💪',
  'Almost there! You are glowing ✨',
  'Fully hydrated! You are glowing 🌟'
];

function loadWater() {
  var todayStr      = new Date().toISOString().split('T')[0];
  var lastWaterDate = userGet('last-water-date');
  if (lastWaterDate !== todayStr) {
    waterMl = 0;
    userSet('last-water-date', todayStr);
    saveWater();
  } else {
    var saved = userGet('water-ml');
    if (saved) waterMl = parseInt(saved);
  }
  renderWater();
}

function saveWater() {
  userSet('water-ml', waterMl);
}

function addWater(amount) {
  waterMl = waterMl + amount;
  if (waterMl > waterGoal) waterMl = waterGoal;
  saveWater();
  renderWater();
}

function removeWater(amount) {
  waterMl = waterMl - amount;
  if (waterMl < 0) waterMl = 0;
  saveWater();
  renderWater();
}
function renderWater() {
  var percent = Math.round((waterMl / waterGoal) * 100);

  // Bottle fill
  var fill = document.getElementById('bottle-fill');
  if (fill) fill.style.height = percent + '%';

  // Bottle percent text
  var pct = document.getElementById('bottle-percent');
  if (pct) pct.textContent = percent + '%';

  // Hero big number
  var heroMl = document.getElementById('water-hero-ml');
  if (heroMl) heroMl.textContent = waterMl;

  // Hero bar
  var heroBar = document.getElementById('water-hero-bar');
  if (heroBar) heroBar.style.width = percent + '%';

  // Message
  var msgIndex;
  if (percent === 0)       msgIndex = 0;
  else if (percent <= 25)  msgIndex = 1;
  else if (percent <= 50)  msgIndex = 2;
  else if (percent <= 51)  msgIndex = 3;
  else if (percent <= 75)  msgIndex = 4;
  else if (percent < 100)  msgIndex = 5;
  else                     msgIndex = 6;

  if (msgIndex < 0) msgIndex = 0;
  if (msgIndex > waterMessages.length - 1) msgIndex = waterMessages.length - 1;

  var msgEl = document.getElementById('water-msg');
  if (msgEl) msgEl.textContent = waterMessages[msgIndex];

  // Bottle border color when full
  var bottle = document.querySelector('.bottle');
  var cap    = document.querySelector('.bottle-cap');
  if (percent >= 100) {
    if (bottle) bottle.style.borderColor = '#3A9FD8';
    if (cap)    cap.style.background     = '#3A9FD8';
  } else {
    if (bottle) bottle.style.borderColor = '';
    if (cap)    cap.style.background     = '';
  }
}
  var percent = Math.round((waterMl / waterGoal) * 100);
  document.getElementById('bottle-fill').style.height = percent + '%';
  document.getElementById('bottle-percent').textContent = percent + '%';

  // Update hero banner
  var heroMl  = document.getElementById('water-hero-ml');
  var heroBar = document.getElementById('water-hero-bar');
  if (heroMl)  heroMl.textContent  = waterMl;
  if (heroBar) heroBar.style.width = percent + '%';
  var msgIndex;
  if (percent === 0)       msgIndex = 0;
  else if (percent <= 25)  msgIndex = 1;
  else if (percent <= 50)  msgIndex = 2;
  else if (percent <= 60)  msgIndex = 3;
  else if (percent <= 75)  msgIndex = 4;
  else if (percent < 100)  msgIndex = 5;
  else                     msgIndex = 6;
  var msgEl = document.getElementById('water-msg');
  if (msgEl) msgEl.textContent = waterMessages[msgIndex];
  var bottle = document.querySelector('.bottle');
  var cap    = document.querySelector('.bottle-cap');
  if (percent >= 100) {
    bottle.style.borderColor = '#3A9FD8';
    cap.style.background     = '#3A9FD8';
  } else {
    bottle.style.borderColor = '';
    cap.style.background     = '';
  }

loadWater();


// ===== DIET TRACKER =====
var meals      = ['breakfast', 'lunch', 'snack', 'dinner'];
var totalMeals = meals.length;

var todayMeals = {
  breakfast: { ticked: false, items: [] },
  lunch:     { ticked: false, items: [] },
  snack:     { ticked: false, items: [] },
  dinner:    { ticked: false, items: [] }
};

function getDietHistory() {
  var saved = userGet('diet-history');
  return saved ? JSON.parse(saved) : {};
}

function saveTodayMeals() {
  userSet('today-meals', JSON.stringify(todayMeals));
  var todayStr  = new Date().toISOString().split('T')[0];
  var history   = getDietHistory();
  var doneCount = 0;
  for (var i = 0; i < meals.length; i++) {
    if (todayMeals[meals[i]].ticked === true) doneCount++;
  }
  history[todayStr] = {
    count: doneCount,
    meals: JSON.parse(JSON.stringify(todayMeals))
  };
  userSet('diet-history', JSON.stringify(history));
  updateDietStreak();
}

function updateDietStreak() {
  var history = getDietHistory();
  var streak  = 0;
  var d       = new Date();
  d.setDate(d.getDate() - 1);
  for (var i = 0; i < 365; i++) {
    var dateStr = d.toISOString().split('T')[0];
    var entry   = history[dateStr];
    if (entry && entry.count > 0) {
      streak++;
      d.setDate(d.getDate() - 1);
    } else { break; }
  }
  var todayCount = 0;
  for (var j = 0; j < meals.length; j++) {
    if (todayMeals[meals[j]].ticked === true) todayCount++;
  }
  if (todayCount > 0) streak++;
  var el = document.getElementById('diet-streak');
  if (el) el.textContent = streak;
}

function loadDiet() {
  var todayStr     = new Date().toISOString().split('T')[0];
  var lastDietDate = userGet('last-diet-date');

  if (lastDietDate !== todayStr) {
    if (lastDietDate) {
      var yesterdaySaved = userGet('today-meals');
      if (yesterdaySaved) {
        var yesterdayMeals = JSON.parse(yesterdaySaved);
        var history        = getDietHistory();
        var doneCount      = 0;
        for (var i = 0; i < meals.length; i++) {
          if (yesterdayMeals[meals[i]] && yesterdayMeals[meals[i]].ticked === true) doneCount++;
        }
        history[lastDietDate] = { count: doneCount, meals: yesterdayMeals };
        userSet('diet-history', JSON.stringify(history));
      }
    }
    todayMeals = {
      breakfast: { ticked: false, items: [] },
      lunch:     { ticked: false, items: [] },
      snack:     { ticked: false, items: [] },
      dinner:    { ticked: false, items: [] }
    };
    userSet('last-diet-date', todayStr);
    userSet('today-meals', JSON.stringify(todayMeals));
  } else {
    var saved = userGet('today-meals');
    if (saved) {
      var parsed = JSON.parse(saved);
      todayMeals = {
        breakfast: parsed.breakfast || { ticked: false, items: [] },
        lunch:     parsed.lunch     || { ticked: false, items: [] },
        snack:     parsed.snack     || { ticked: false, items: [] },
        dinner:    parsed.dinner    || { ticked: false, items: [] }
      };
      for (var i = 0; i < meals.length; i++) {
        var m = meals[i];
        if (!todayMeals[m])        todayMeals[m]        = { ticked: false, items: [] };
        if (!todayMeals[m].items)  todayMeals[m].items  = [];
        if (!todayMeals[m].ticked) todayMeals[m].ticked = false;
      }
    }
  }
  renderDiet();
  updateDietStreak();
  renderPastLog();
  renderDietChart();
}

function toggleMeal(mealName) {
  if (!todayMeals[mealName]) return;
  todayMeals[mealName].ticked = !todayMeals[mealName].ticked;
  saveTodayMeals();
  renderDiet();
  renderDietChart();
}

function toggleExpand(mealName) {
  var body = document.getElementById('body-' + mealName);
  var btn  = document.querySelector('#meal-' + mealName + ' .meal-expand-btn');
  if (!body || !btn) return;
  if (body.style.display === 'none' || body.style.display === '') {
    body.style.display = 'block';
    btn.classList.add('open');
    renderFoodList(mealName);
    setTimeout(function() {
      var inp = document.getElementById('input-' + mealName);
      if (inp) inp.focus();
    }, 80);
  } else {
    body.style.display = 'none';
    btn.classList.remove('open');
  }
}

function addFoodItem(mealName) {
  var input = document.getElementById('input-' + mealName);
  if (!input) return;
  var text = input.value.trim();
  if (text === '') { input.focus(); return; }
  if (!todayMeals[mealName])       todayMeals[mealName]       = { ticked: false, items: [] };
  if (!todayMeals[mealName].items) todayMeals[mealName].items = [];
  todayMeals[mealName].items.push(text);
  saveTodayMeals();
  renderFoodList(mealName);
  input.value = '';
  input.focus();
}

function deleteFoodItem(mealName, index) {
  todayMeals[mealName].items.splice(index, 1);
  saveTodayMeals();
  renderFoodList(mealName);
}

function renderFoodList(mealName) {
  var listEl = document.getElementById('list-' + mealName);
  if (!listEl) return;
  listEl.innerHTML = '';
  if (!todayMeals[mealName] || !todayMeals[mealName].items) return;
  var items = todayMeals[mealName].items;
  for (var i = 0; i < items.length; i++) {
    var li   = document.createElement('li');
    li.className = 'food-item';
    var span = document.createElement('span');
    span.className   = 'food-item-text';
    span.textContent = items[i];
    var del  = document.createElement('button');
    del.className   = 'food-delete-btn';
    del.textContent = '✕';
    del.setAttribute('onclick', 'deleteFoodItem("' + mealName + '", ' + i + ')');
    li.appendChild(span);
    li.appendChild(del);
    listEl.appendChild(li);
  }
}

function renderDiet() {
  var doneCount = 0;
  for (var i = 0; i < meals.length; i++) {
    var mealName = meals[i];
    var row      = document.getElementById('meal-' + mealName);
    if (!row) continue;
    var check = row.querySelector('.meal-check');
    if (todayMeals[mealName] && todayMeals[mealName].ticked === true) {
      row.classList.add('ticked');
      check.classList.add('checked');
      doneCount++;
    } else {
      row.classList.remove('ticked');
      check.classList.remove('checked');
    }
    var body = document.getElementById('body-' + mealName);
    if (body && body.style.display !== 'none') renderFoodList(mealName);
  }
  document.getElementById('diet-done').textContent = doneCount;
}

function renderPastLog() {
  var container = document.getElementById('past-log-list');
  if (!container) return;
  container.innerHTML = '';
  var history  = getDietHistory();
  var todayStr = new Date().toISOString().split('T')[0];
  var dayNames = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  var mealLabels = {
    breakfast: '🌅 Breakfast',
    lunch:     '☀️ Lunch',
    snack:     '🍎 Snack',
    dinner:    '🌙 Dinner'
  };
  var dates     = Object.keys(history).sort().reverse();
  var pastDates = [];
  for (var i = 0; i < dates.length; i++) {
    if (dates[i] !== todayStr) pastDates.push(dates[i]);
  }
  if (pastDates.length === 0) {
    var msg = document.createElement('p');
    msg.className   = 'no-past-data';
    msg.textContent = 'No past data yet. Come back tomorrow! 🌸';
    container.appendChild(msg);
    return;
  }
  var limit = Math.min(pastDates.length, 7);
  for (var j = 0; j < limit; j++) {
    var dateStr  = pastDates[j];
    var entry    = history[dateStr];
    if (!entry) continue;
    var d        = new Date(dateStr + 'T00:00:00');
    var dayLabel = dayNames[d.getDay()] + ', ' + d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    var entryEl  = document.createElement('div');
    entryEl.className = 'past-day-entry';
    var mealEmoji = entry.count === totalMeals ? ' 🌟' : entry.count > 0 ? ' ✅' : ' ❌';
    var header    = document.createElement('div');
    header.className = 'past-day-header';
    header.innerHTML =
      '<span>' + dayLabel + mealEmoji + '</span>' +
      '<div style="display:flex;align-items:center;gap:8px">' +
        '<span class="past-day-badge">' + entry.count + '/' + totalMeals + ' meals</span>' +
        '<span class="past-chevron">›</span>' +
      '</div>';
    var body          = document.createElement('div');
    body.className     = 'past-day-body';
    body.style.display = 'none';
    var hasFood = false;
    for (var m = 0; m < meals.length; m++) {
      var mName    = meals[m];
      var mealData = entry.meals ? entry.meals[mName] : null;
      if (mealData && mealData.items && mealData.items.length > 0) {
        hasFood = true;
        var mDiv   = document.createElement('div');
        mDiv.className = 'past-meal-entry';
        var mTitle = document.createElement('div');
        mTitle.className   = 'past-meal-name';
        mTitle.textContent = mealLabels[mName];
        var mFoods = document.createElement('div');
        mFoods.className   = 'past-meal-foods';
        mFoods.textContent = mealData.items.join(' · ');
        mDiv.appendChild(mTitle);
        mDiv.appendChild(mFoods);
        body.appendChild(mDiv);
      }
    }
    if (!hasFood) {
      var noFood = document.createElement('p');
      noFood.className    = 'no-past-data';
      noFood.style.padding = '4px 0';
      noFood.textContent  = 'No food items logged this day.';
      body.appendChild(noFood);
    }
    header.addEventListener('click', (function(h) {
      return function() {
        var b = h.nextSibling;
        var isOpen = b.style.display !== 'none';
        b.style.display = isOpen ? 'none' : 'block';
        var chevron = h.querySelector('.past-chevron');
        if (chevron) chevron.style.transform = isOpen ? '' : 'rotate(90deg)';
      };
    })(header));
    entryEl.appendChild(header);
    entryEl.appendChild(body);
    container.appendChild(entryEl);
  }
}

function renderDietChart() {
  var barsEl   = document.getElementById('diet-bars');
  var labelsEl = document.getElementById('diet-bar-labels');
  if (!barsEl || !labelsEl) return;
  barsEl.innerHTML   = '';
  labelsEl.innerHTML = '';
  var history  = getDietHistory();
  var todayStr = new Date().toISOString().split('T')[0];
  var dayNames = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  for (var i = 6; i >= 0; i--) {
    var d         = new Date();
    d.setDate(d.getDate() - i);
    var dateStr   = d.toISOString().split('T')[0];
    var entry     = history[dateStr];
    var count     = entry ? entry.count : 0;
    var isToday   = dateStr === todayStr;
    var heightPct = (count / totalMeals) * 100;
    var col       = document.createElement('div');
    col.className  = 'diet-bar-col';
    var countEl    = document.createElement('div');
    countEl.className   = 'diet-bar-count';
    countEl.textContent = count > 0 ? count + '/' + totalMeals : '';
    var bar = document.createElement('div');
    bar.className    = isToday ? 'diet-bar today-bar' : 'diet-bar';
    bar.style.height = heightPct + '%';
    col.appendChild(countEl);
    col.appendChild(bar);
    barsEl.appendChild(col);
    var lbl = document.createElement('div');
    lbl.className   = isToday ? 'diet-bar-label today-label' : 'diet-bar-label';
    lbl.textContent = isToday ? 'Today' : dayNames[d.getDay()];
    labelsEl.appendChild(lbl);
  }
}

for (var mi = 0; mi < meals.length; mi++) {
  (function(mealName) {
    var inp = document.getElementById('input-' + mealName);
    if (inp) {
      inp.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') addFoodItem(mealName);
      });
    }
  })(meals[mi]);
}

loadDiet();


// ===== WORKOUT TRACKER =====
var currentWorkoutType = 'gym';
var currentIntensity   = 'light';

var calPerMin = {
  light:    5,
  moderate: 8,
  intense:  12
};

var workoutTemplates = {
  gym: [
    'Bench Press', 'Squat', 'Deadlift',
    'Shoulder Press', 'Lat Pulldown',
    'Bicep Curl', 'Tricep Pushdown', 'Leg Press'
  ],
  home: [
    'Push Ups', 'Pull Ups', 'Squats',
    'Lunges', 'Plank', 'Burpees',
    'Mountain Climbers', 'Glute Bridge'
  ]
};

var todayExercises = [];
var todayCardio    = [];

function getWorkoutHistory() {
  var saved = userGet('workout-history');
  return saved ? JSON.parse(saved) : {};
}

function saveWorkoutToday() {
  userSet('today-exercises', JSON.stringify(todayExercises));
  userSet('today-cardio',    JSON.stringify(todayCardio));
  var todayStr = new Date().toISOString().split('T')[0];
  var history  = getWorkoutHistory();
  var totalCal = 0;
  for (var i = 0; i < todayCardio.length; i++) totalCal += todayCardio[i].calories;
  history[todayStr] = {
    count:     todayExercises.length + todayCardio.length,
    exercises: JSON.parse(JSON.stringify(todayExercises)),
    cardio:    JSON.parse(JSON.stringify(todayCardio)),
    calories:  totalCal
  };
  userSet('workout-history', JSON.stringify(history));
}

function loadWorkout() {
  var todayStr        = new Date().toISOString().split('T')[0];
  var lastWorkoutDate = userGet('last-workout-date');
  if (lastWorkoutDate !== todayStr) {
    if (lastWorkoutDate) {
      var oldEx     = userGet('today-exercises');
      var oldCardio = userGet('today-cardio');
      var history   = getWorkoutHistory();
      var exArr     = oldEx     ? JSON.parse(oldEx)     : [];
      var cardioArr = oldCardio ? JSON.parse(oldCardio) : [];
      var totalCal  = 0;
      for (var i = 0; i < cardioArr.length; i++) totalCal += cardioArr[i].calories;
      history[lastWorkoutDate] = {
        count:     exArr.length + cardioArr.length,
        exercises: exArr,
        cardio:    cardioArr,
        calories:  totalCal
      };
      userSet('workout-history', JSON.stringify(history));
    }
    todayExercises = [];
    todayCardio    = [];
    userSet('last-workout-date', todayStr);
    saveWorkoutToday();
  } else {
    var savedEx     = userGet('today-exercises');
    var savedCardio = userGet('today-cardio');
    if (savedEx)     todayExercises = JSON.parse(savedEx);
    if (savedCardio) todayCardio    = JSON.parse(savedCardio);
  }
  var savedType = userGet('workout-type');
  if (savedType) currentWorkoutType = savedType;
  setWorkoutType(currentWorkoutType);
  renderExerciseList();
  renderCardioList();
  updateWorkoutStreak();
  renderWorkoutChart();
  renderPastWorkouts();
}

function setWorkoutType(type) {
  currentWorkoutType = type;
  userSet('workout-type', type);
  var types = ['gym', 'home', 'cardio'];
  for (var i = 0; i < types.length; i++) {
    var btn = document.getElementById('wtype-' + types[i]);
    if (btn) btn.classList.remove('active');
  }
  var activeBtn = document.getElementById('wtype-' + type);
  if (activeBtn) activeBtn.classList.add('active');
  var strengthSection = document.getElementById('section-strength');
  var cardioSection   = document.getElementById('section-cardio');
  if (type === 'cardio') {
    if (strengthSection) strengthSection.style.display = 'none';
    if (cardioSection)   cardioSection.style.display   = 'block';
  } else {
    if (strengthSection) strengthSection.style.display = 'block';
    if (cardioSection)   cardioSection.style.display   = 'none';
    renderTemplateChips();
  }
}

function renderTemplateChips() {
  var wrap  = document.getElementById('template-chips');
  if (!wrap) return;
  wrap.innerHTML = '';
  var chips = workoutTemplates[currentWorkoutType];
  if (!chips) return;
  for (var i = 0; i < chips.length; i++) {
    var chip = document.createElement('button');
    chip.className   = 'chip';
    chip.textContent = chips[i];
    chip.setAttribute('onclick', 'fillExerciseName("' + chips[i] + '")');
    wrap.appendChild(chip);
  }
}

function fillExerciseName(name) {
  var input = document.getElementById('exercise-name');
  if (input) {
    input.value = name;
    document.getElementById('exercise-sets').focus();
  }
}

function fillCardioName(name) {
  var input = document.getElementById('cardio-name');
  if (input) {
    input.value = name;
    document.getElementById('cardio-hours').focus();
  }
}

function setIntensity(level) {
  currentIntensity = level;
  var levels = ['light', 'moderate', 'intense'];
  for (var i = 0; i < levels.length; i++) {
    var btn = document.getElementById('intensity-' + levels[i]);
    if (btn) btn.classList.remove('active');
  }
  var activeBtn = document.getElementById('intensity-' + level);
  if (activeBtn) activeBtn.classList.add('active');
}

function addExercise() {
  var nameInput = document.getElementById('exercise-name');
  var setsInput = document.getElementById('exercise-sets');
  var repsInput = document.getElementById('exercise-reps');
  if (!nameInput || !setsInput || !repsInput) return;
  var name = nameInput.value.trim();
  var sets = parseInt(setsInput.value);
  var reps = parseInt(repsInput.value);
  if (name === '')       { nameInput.focus(); return; }
  if (!sets || sets < 1) { setsInput.focus(); return; }
  if (!reps || reps < 1) { repsInput.focus(); return; }
  todayExercises.push({ id: Date.now(), name: name, sets: sets, reps: reps, type: currentWorkoutType });
  saveWorkoutToday();
  renderExerciseList();
  updateWorkoutStreak();
  renderWorkoutChart();
  nameInput.value = '';
  setsInput.value = '';
  repsInput.value = '';
  nameInput.focus();
}

function deleteExercise(id) {
  var newList = [];
  for (var i = 0; i < todayExercises.length; i++) {
    if (todayExercises[i].id !== id) newList.push(todayExercises[i]);
  }
  todayExercises = newList;
  saveWorkoutToday();
  renderExerciseList();
  updateWorkoutStreak();
  renderWorkoutChart();
}

function renderExerciseList() {
  var listEl  = document.getElementById('exercise-list');
  var titleEl = document.getElementById('exercise-list-title');
  var doneEl  = document.getElementById('workout-done-num');
  if (!listEl) return;
  listEl.innerHTML = '';
  var total = todayExercises.length + todayCardio.length;
  if (doneEl)  doneEl.textContent  = total;
  if (titleEl) titleEl.style.display = todayExercises.length > 0 ? 'block' : 'none';
  for (var i = 0; i < todayExercises.length; i++) {
    var ex  = todayExercises[i];
    var div = document.createElement('div');
    div.className = 'exercise-item';
    var left = document.createElement('div');
    left.className = 'exercise-item-left';
    var dot = document.createElement('div');
    dot.className = 'exercise-dot';
    var nameEl = document.createElement('span');
    nameEl.className   = 'exercise-name';
    nameEl.textContent = ex.name;
    left.appendChild(dot);
    left.appendChild(nameEl);
    var right = document.createElement('div');
    right.style.cssText = 'display:flex;align-items:center;gap:8px';
    var badge = document.createElement('span');
    badge.className   = 'exercise-badge';
    badge.textContent = ex.sets + ' sets × ' + ex.reps + ' reps';
    var delBtn = document.createElement('button');
    delBtn.className   = 'exercise-delete-btn';
    delBtn.textContent = '✕';
    delBtn.setAttribute('onclick', 'deleteExercise(' + ex.id + ')');
    right.appendChild(badge);
    right.appendChild(delBtn);
    div.appendChild(left);
    div.appendChild(right);
    listEl.appendChild(div);
  }
}

function addCardio() {
  var nameInput  = document.getElementById('cardio-name');
  var hoursInput = document.getElementById('cardio-hours');
  var minsInput  = document.getElementById('cardio-mins');
  if (!nameInput || !hoursInput || !minsInput) return;
  var name  = nameInput.value.trim();
  var hours = parseInt(hoursInput.value) || 0;
  var mins  = parseInt(minsInput.value)  || 0;
  if (name === '')               { nameInput.focus(); return; }
  if (hours === 0 && mins === 0) { minsInput.focus(); return; }
  var totalMins   = (hours * 60) + mins;
  var calories    = Math.round(totalMins * calPerMin[currentIntensity]);
  var durationStr = '';
  if (hours > 0) durationStr += hours + 'hr ';
  durationStr += mins + 'min';
  todayCardio.push({
    id: Date.now(), name: name, hours: hours, mins: mins,
    totalMins: totalMins, duration: durationStr,
    intensity: currentIntensity, calories: calories
  });
  saveWorkoutToday();
  renderCardioList();
  updateWorkoutStreak();
  renderWorkoutChart();
  nameInput.value  = '';
  hoursInput.value = '';
  minsInput.value  = '';
  nameInput.focus();
}

function deleteCardio(id) {
  var newList = [];
  for (var i = 0; i < todayCardio.length; i++) {
    if (todayCardio[i].id !== id) newList.push(todayCardio[i]);
  }
  todayCardio = newList;
  saveWorkoutToday();
  renderCardioList();
  updateWorkoutStreak();
  renderWorkoutChart();
}

function renderCardioList() {
  var listEl  = document.getElementById('cardio-list');
  var titleEl = document.getElementById('cardio-list-title');
  var doneEl  = document.getElementById('workout-done-num');
  if (!listEl) return;
  listEl.innerHTML = '';
  var total = todayExercises.length + todayCardio.length;
  if (doneEl)  doneEl.textContent  = total;
  if (titleEl) titleEl.style.display = todayCardio.length > 0 ? 'block' : 'none';
  var intensityEmoji = { light: '🟢', moderate: '🟡', intense: '🔴' };
  for (var i = 0; i < todayCardio.length; i++) {
    var c   = todayCardio[i];
    var div = document.createElement('div');
    div.className = 'exercise-item';
    var left = document.createElement('div');
    left.className = 'exercise-item-left';
    var dot = document.createElement('div');
    dot.className = 'exercise-dot cardio-dot';
    var nameEl = document.createElement('span');
    nameEl.className   = 'exercise-name';
    nameEl.textContent = c.name + ' ' + (intensityEmoji[c.intensity] || '');
    left.appendChild(dot);
    left.appendChild(nameEl);
    var right = document.createElement('div');
    right.style.cssText = 'display:flex;align-items:center;gap:6px';
    var timeBadge = document.createElement('span');
    timeBadge.className   = 'exercise-badge cardio-badge';
    timeBadge.textContent = '⏱ ' + c.duration;
    var calBadge = document.createElement('span');
    calBadge.className   = 'exercise-badge cardio-badge';
    calBadge.textContent = '🔥 ~' + c.calories + ' kcal';
    var delBtn = document.createElement('button');
    delBtn.className   = 'exercise-delete-btn';
    delBtn.textContent = '✕';
    delBtn.setAttribute('onclick', 'deleteCardio(' + c.id + ')');
    right.appendChild(timeBadge);
    right.appendChild(calBadge);
    right.appendChild(delBtn);
    div.appendChild(left);
    div.appendChild(right);
    listEl.appendChild(div);
  }
}

function updateWorkoutStreak() {
  var history = getWorkoutHistory();
  var streak  = 0;
  var d       = new Date();
  d.setDate(d.getDate() - 1);
  for (var i = 0; i < 365; i++) {
    var dateStr = d.toISOString().split('T')[0];
    var entry   = history[dateStr];
    if (entry && entry.count > 0) {
      streak++;
      d.setDate(d.getDate() - 1);
    } else { break; }
  }
  if (todayExercises.length + todayCardio.length > 0) streak++;
  var streakEl = document.getElementById('workout-streak');
  if (streakEl) streakEl.textContent = streak;
}

function renderWorkoutChart() {
  var barsEl   = document.getElementById('workout-bars');
  var labelsEl = document.getElementById('workout-bar-labels');
  if (!barsEl || !labelsEl) return;
  barsEl.innerHTML   = '';
  labelsEl.innerHTML = '';
  var history  = getWorkoutHistory();
  var todayStr = new Date().toISOString().split('T')[0];
  var dayNames = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  var maxCount = 1;
  for (var i = 6; i >= 0; i--) {
    var d     = new Date();
    d.setDate(d.getDate() - i);
    var entry = history[d.toISOString().split('T')[0]];
    var count = entry ? entry.count : 0;
    if (count > maxCount) maxCount = count;
  }
  for (var j = 6; j >= 0; j--) {
    var dj      = new Date();
    dj.setDate(dj.getDate() - j);
    var dateStr  = dj.toISOString().split('T')[0];
    var entryJ   = history[dateStr];
    var countJ   = entryJ ? entryJ.count : 0;
    var isToday  = dateStr === todayStr;
    var hPct     = (countJ / maxCount) * 100;
    var col = document.createElement('div');
    col.className = 'workout-bar-col';
    var countEl = document.createElement('div');
    countEl.className   = 'workout-bar-count';
    countEl.textContent = countJ > 0 ? countJ : '';
    var bar = document.createElement('div');
    bar.className    = isToday ? 'workout-bar today-bar' : 'workout-bar';
    bar.style.height = countJ > 0 ? Math.max(hPct, 8) + '%' : '3px';
    col.appendChild(countEl);
    col.appendChild(bar);
    barsEl.appendChild(col);
    var lbl = document.createElement('div');
    lbl.className   = isToday ? 'workout-bar-label today-label' : 'workout-bar-label';
    lbl.textContent = isToday ? 'Today' : dayNames[dj.getDay()];
    labelsEl.appendChild(lbl);
  }
}

function renderPastWorkouts() {
  var container = document.getElementById('past-workout-list');
  if (!container) return;
  container.innerHTML = '';
  var history  = getWorkoutHistory();
  var todayStr = new Date().toISOString().split('T')[0];
  var dayNames = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  var dates     = Object.keys(history).sort().reverse();
  var pastDates = [];
  for (var i = 0; i < dates.length; i++) {
    if (dates[i] !== todayStr) pastDates.push(dates[i]);
  }
  if (pastDates.length === 0) {
    var msg = document.createElement('p');
    msg.className   = 'no-past-data';
    msg.textContent = 'No past workouts yet. Come back tomorrow! 💪';
    container.appendChild(msg);
    return;
  }
  var limit = Math.min(pastDates.length, 7);
  for (var j = 0; j < limit; j++) {
    var dateStr  = pastDates[j];
    var entry    = history[dateStr];
    if (!entry) continue;
    var d        = new Date(dateStr + 'T00:00:00');
    var dayLabel = dayNames[d.getDay()] + ', ' +
      d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    var entryEl  = document.createElement('div');
    entryEl.className = 'past-workout-entry';
    var emoji    = entry.count >= 5 ? ' 🌟' : entry.count > 0 ? ' ✅' : ' ❌';
    var calStr   = entry.calories > 0 ? ' · 🔥 ~' + entry.calories + ' kcal' : '';
    var header   = document.createElement('div');
    header.className = 'past-workout-header';
    header.innerHTML =
      '<span>' + dayLabel + emoji +
      '<span style="font-size:11px;color:#A090C0">' + calStr + '</span></span>' +
      '<div style="display:flex;align-items:center;gap:8px">' +
        '<span class="past-workout-badge">' + entry.count + ' logged</span>' +
        '<span class="past-chevron">›</span>' +
      '</div>';
    var body          = document.createElement('div');
    body.className     = 'past-workout-body';
    body.style.display = 'none';
    if (entry.exercises && entry.exercises.length > 0) {
      for (var e = 0; e < entry.exercises.length; e++) {
        var ex   = entry.exercises[e];
        var row  = document.createElement('div');
        row.className = 'past-exercise-row';
        var nameSpan   = document.createElement('span');
        nameSpan.className   = 'past-exercise-name';
        nameSpan.textContent = ex.name;
        var detailSpan = document.createElement('span');
        detailSpan.className   = 'past-exercise-detail';
        detailSpan.textContent = ex.sets + ' sets × ' + ex.reps + ' reps';
        row.appendChild(nameSpan);
        row.appendChild(detailSpan);
        body.appendChild(row);
      }
    }
    if (entry.cardio && entry.cardio.length > 0) {
      for (var c = 0; c < entry.cardio.length; c++) {
        var cd   = entry.cardio[c];
        var row2 = document.createElement('div');
        row2.className = 'past-exercise-row';
        var cdName = document.createElement('span');
        cdName.className   = 'past-exercise-name';
        cdName.textContent = cd.name + ' (' + cd.intensity + ')';
        var cdDetail = document.createElement('span');
        cdDetail.className   = 'past-exercise-detail cardio-detail';
        cdDetail.textContent = '⏱ ' + cd.duration + ' · 🔥 ~' + cd.calories + ' kcal';
        row2.appendChild(cdName);
        row2.appendChild(cdDetail);
        body.appendChild(row2);
      }
    }
    if ((!entry.exercises || entry.exercises.length === 0) &&
        (!entry.cardio    || entry.cardio.length    === 0)) {
      var noEx = document.createElement('p');
      noEx.className    = 'no-past-data';
      noEx.style.padding = '4px 0';
      noEx.textContent  = 'No exercises logged.';
      body.appendChild(noEx);
    }
    header.addEventListener('click', (function(h) {
      return function() {
        var b = h.nextSibling;
        var isOpen = b.style.display !== 'none';
        b.style.display = isOpen ? 'none' : 'block';
        var chevron = h.querySelector('.past-chevron');
        if (chevron) chevron.style.transform = isOpen ? '' : 'rotate(90deg)';
      };
    })(header));
    entryEl.appendChild(header);
    entryEl.appendChild(body);
    container.appendChild(entryEl);
  }
}

var repsInput = document.getElementById('exercise-reps');
if (repsInput) {
  repsInput.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') addExercise();
  });
}

var cardioMins = document.getElementById('cardio-mins');
if (cardioMins) {
  cardioMins.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') addCardio();
  });
}

// ============================================================
// EXERCISE DROPDOWN
// ============================================================

// Full exercise list with muscle group tags
var exerciseLibrary = {
  gym: [
    { name: 'Bench Press',       tag: 'Chest' },
    { name: 'Incline Bench',     tag: 'Chest' },
    { name: 'Chest Fly',         tag: 'Chest' },
    { name: 'Cable Crossover',   tag: 'Chest' },
    { name: 'Squat',             tag: 'Legs' },
    { name: 'Leg Press',         tag: 'Legs' },
    { name: 'Leg Extension',     tag: 'Legs' },
    { name: 'Leg Curl',          tag: 'Legs' },
    { name: 'Calf Raise',        tag: 'Legs' },
    { name: 'Deadlift',          tag: 'Back' },
    { name: 'Lat Pulldown',      tag: 'Back' },
    { name: 'Seated Row',        tag: 'Back' },
    { name: 'Bent Over Row',     tag: 'Back' },
    { name: 'Pull Up',           tag: 'Back' },
    { name: 'Shoulder Press',    tag: 'Shoulders' },
    { name: 'Lateral Raise',     tag: 'Shoulders' },
    { name: 'Front Raise',       tag: 'Shoulders' },
    { name: 'Face Pull',         tag: 'Shoulders' },
    { name: 'Bicep Curl',        tag: 'Biceps' },
    { name: 'Hammer Curl',       tag: 'Biceps' },
    { name: 'Preacher Curl',     tag: 'Biceps' },
    { name: 'Tricep Pushdown',   tag: 'Triceps' },
    { name: 'Skull Crusher',     tag: 'Triceps' },
    { name: 'Overhead Extension',tag: 'Triceps' },
    { name: 'Hip Thrust',        tag: 'Glutes' },
    { name: 'Glute Kickback',    tag: 'Glutes' },
    { name: 'Romanian Deadlift', tag: 'Glutes' },
    { name: 'Ab Crunch Machine', tag: 'Core' },
    { name: 'Cable Crunch',      tag: 'Core' }
  ],
  home: [
    { name: 'Push Ups',          tag: 'Chest' },
    { name: 'Wide Push Ups',     tag: 'Chest' },
    { name: 'Diamond Push Ups',  tag: 'Triceps' },
    { name: 'Pull Ups',          tag: 'Back' },
    { name: 'Chin Ups',          tag: 'Biceps' },
    { name: 'Inverted Row',      tag: 'Back' },
    { name: 'Squats',            tag: 'Legs' },
    { name: 'Jump Squats',       tag: 'Legs' },
    { name: 'Lunges',            tag: 'Legs' },
    { name: 'Reverse Lunges',    tag: 'Legs' },
    { name: 'Wall Sit',          tag: 'Legs' },
    { name: 'Glute Bridge',      tag: 'Glutes' },
    { name: 'Donkey Kick',       tag: 'Glutes' },
    { name: 'Fire Hydrant',      tag: 'Glutes' },
    { name: 'Hip Thrust',        tag: 'Glutes' },
    { name: 'Plank',             tag: 'Core' },
    { name: 'Side Plank',        tag: 'Core' },
    { name: 'Crunches',          tag: 'Core' },
    { name: 'Leg Raises',        tag: 'Core' },
    { name: 'Mountain Climbers', tag: 'Core' },
    { name: 'Burpees',           tag: 'Full body' },
    { name: 'Jumping Jacks',     tag: 'Full body' },
    { name: 'High Knees',        tag: 'Full body' },
    { name: 'Superman Hold',     tag: 'Back' },
    { name: 'Tricep Dips',       tag: 'Triceps' }
  ]
};

// Show dropdown when input is clicked
function showExerciseDropdown() {
  renderExerciseDropdown('');
  document.getElementById('exercise-dropdown').style.display = 'block';
}

// Filter dropdown as user types
function filterExerciseDropdown() {
  var input = document.getElementById('exercise-name').value;
  renderExerciseDropdown(input);
  document.getElementById('exercise-dropdown').style.display = 'block';
}

// Render the dropdown list
function renderExerciseDropdown(query) {
  var dropdown = document.getElementById('exercise-dropdown');
  dropdown.innerHTML = '';

  // Get exercises for current tab
  var list = exerciseLibrary[currentWorkoutType];
  if (!list) {
    dropdown.style.display = 'none';
    return;
  }

  // Filter by query
  var filtered = [];
  for (var i = 0; i < list.length; i++) {
    if (query === '' || list[i].name.toLowerCase().indexOf(query.toLowerCase()) !== -1) {
      filtered.push(list[i]);
    }
  }

  // Show no results message
  if (filtered.length === 0) {
    var noResult = document.createElement('div');
    noResult.className   = 'exercise-no-result';
    noResult.textContent = 'No exercises found. Just type your own!';
    dropdown.appendChild(noResult);
    return;
  }

  // Build each option
  for (var j = 0; j < filtered.length; j++) {
    var item = filtered[j];
    var option = document.createElement('div');
    option.className = 'exercise-option';

    var nameSpan = document.createElement('span');
    nameSpan.textContent = item.name;

    var tagSpan = document.createElement('span');
    tagSpan.className   = 'exercise-option-tag';
    tagSpan.textContent = item.tag;

    option.appendChild(nameSpan);
    option.appendChild(tagSpan);

    // When clicked — fill the input and close dropdown
    option.addEventListener('click', (function(name) {
      return function() {
        document.getElementById('exercise-name').value = name;
        document.getElementById('exercise-dropdown').style.display = 'none';
        // Auto focus sets input
        document.getElementById('exercise-sets').focus();
      };
    })(item.name));

    dropdown.appendChild(option);
  }
}

// Close dropdown when clicking anywhere outside
document.addEventListener('click', function(e) {
  var wrap     = document.querySelector('.exercise-input-wrap');
  var dropdown = document.getElementById('exercise-dropdown');
  if (wrap && dropdown && !wrap.contains(e.target)) {
    dropdown.style.display = 'none';
  }
});

// Close dropdown when pressing Escape
document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape') {
    var dropdown = document.getElementById('exercise-dropdown');
    if (dropdown) dropdown.style.display = 'none';
  }
});

loadWorkout();


// ===== CYCLE TRACKER =====
var cycleData = {
  lastPeriodDate: null,
  periodLength:   5,
  cycleLength:    28,
  symptoms:       {},
  flow:           {}
};

var cycleViewMonth  = new Date().getMonth();
var cycleViewYear   = new Date().getFullYear();
var currentFlow     = 'medium';
var activeSymptoms  = [];
var setupPeriodLen  = 5;
var setupCycleLen   = 28;

var monthNames = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];

function loadCycle() {
  var saved = userGet('cycle-data-v2');
  if (saved) cycleData = JSON.parse(saved);
  if (!cycleData.lastPeriodDate) {
    showCycleSetup();
  } else {
    showCycleMain();
  }
}

function saveCycle() {
  userSet('cycle-data-v2', JSON.stringify(cycleData));
}

function showCycleSetup() {
  document.getElementById('cycle-setup').style.display = 'block';
  document.getElementById('cycle-main').style.display  = 'none';
  var hero = document.getElementById('cycle-hero');
  if (hero) hero.style.display = 'none';
  if (cycleData.lastPeriodDate) {
    document.getElementById('setup-last-date').value = cycleData.lastPeriodDate;
  }
  setupPeriodLen = cycleData.periodLength || 5;
  setupCycleLen  = cycleData.cycleLength  || 28;
  document.getElementById('setup-period-len').textContent = setupPeriodLen;
  document.getElementById('setup-cycle-len').textContent  = setupCycleLen;
}

function showCycleMain() {
  document.getElementById('cycle-setup').style.display = 'none';
  document.getElementById('cycle-main').style.display  = 'block';
  var hero = document.getElementById('cycle-hero');
  if (hero) hero.style.display = 'flex';
  renderCycleMain();
}

function adjustPeriodLen(dir) {
  setupPeriodLen = setupPeriodLen + dir;
  if (setupPeriodLen < 2)  setupPeriodLen = 2;
  if (setupPeriodLen > 10) setupPeriodLen = 10;
  document.getElementById('setup-period-len').textContent = setupPeriodLen;
}

function adjustCycleLen(dir) {
  setupCycleLen = setupCycleLen + dir;
  if (setupCycleLen < 21) setupCycleLen = 21;
  if (setupCycleLen > 45) setupCycleLen = 45;
  document.getElementById('setup-cycle-len').textContent = setupCycleLen;
}

function saveCycleSetup() {
  var dateInput = document.getElementById('setup-last-date').value;
  if (!dateInput) {
    document.getElementById('setup-last-date').focus();
    return;
  }
  cycleData.lastPeriodDate = dateInput;
  cycleData.periodLength   = setupPeriodLen;
  cycleData.cycleLength    = setupCycleLen;
  saveCycle();
  showCycleMain();
}

function fmtDate(d) {
  return d.getFullYear() + '-' +
    String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0');
}

function parseDate(s) {
  var p = s.split('-');
  return new Date(parseInt(p[0]), parseInt(p[1]) - 1, parseInt(p[2]));
}

function getCycleDayType(dateStr) {
  if (!cycleData.lastPeriodDate) return null;
  var lastStart = parseDate(cycleData.lastPeriodDate);
  var cycleLen  = cycleData.cycleLength;
  var periodLen = cycleData.periodLength;

  for (var cycle = -2; cycle <= 6; cycle++) {
    var cycleStart = new Date(lastStart);
    cycleStart.setDate(cycleStart.getDate() + cycleLen * cycle);

    for (var p = 0; p < periodLen; p++) {
      var pd = new Date(cycleStart);
      pd.setDate(pd.getDate() + p);
      if (fmtDate(pd) === dateStr) {
        return cycle <= 0 ? 'period' : 'predicted';
      }
    }

    var ovDay = new Date(cycleStart);
    ovDay.setDate(ovDay.getDate() + cycleLen - 14);
    if (fmtDate(ovDay) === dateStr) return 'ovulation';

    for (var f = -5; f <= 1; f++) {
      if (f === 0) continue;
      var fd = new Date(ovDay);
      fd.setDate(fd.getDate() + f);
      if (fmtDate(fd) === dateStr) return 'fertile';
    }
  }
  return null;
}

function renderCuteCalendar() {
  var grid    = document.getElementById('cute-cal-grid');
  var monthEl = document.getElementById('cycle-cal-month');
  var yearEl  = document.getElementById('cycle-cal-year');
  if (!grid) return;

  monthEl.textContent = monthNames[cycleViewMonth];
  yearEl.textContent  = cycleViewYear;
  grid.innerHTML      = '';

  var firstDay    = new Date(cycleViewYear, cycleViewMonth, 1).getDay();
  var daysInMonth = new Date(cycleViewYear, cycleViewMonth + 1, 0).getDate();
  var todayStr    = fmtDate(new Date());

  for (var e = 0; e < firstDay; e++) {
    var empty = document.createElement('div');
    empty.className = 'cute-day cute-empty';
    grid.appendChild(empty);
  }

  for (var day = 1; day <= daysInMonth; day++) {
    var dateStr = cycleViewYear + '-' +
      String(cycleViewMonth + 1).padStart(2, '0') + '-' +
      String(day).padStart(2, '0');

    var cell = document.createElement('div');
    cell.className   = 'cute-day';
    cell.textContent = day;

    var type = getCycleDayType(dateStr);
    if (type === 'period')    cell.classList.add('cute-period');
    if (type === 'predicted') cell.classList.add('cute-predicted');
    if (type === 'ovulation') cell.classList.add('cute-ovulation');
    if (type === 'fertile')   cell.classList.add('cute-fertile');
    if (dateStr === todayStr) cell.classList.add('cute-today');

    grid.appendChild(cell);
  }
}

function changeCycleMonth(dir) {
  cycleViewMonth += dir;
  if (cycleViewMonth > 11) { cycleViewMonth = 0; cycleViewYear++; }
  if (cycleViewMonth < 0)  { cycleViewMonth = 11; cycleViewYear--; }
  renderCuteCalendar();
}

function updatePhaseDisplay() {
  if (!cycleData.lastPeriodDate) return;

  var lastStart = parseDate(cycleData.lastPeriodDate);
  var today     = new Date();
  today.setHours(0, 0, 0, 0);
  var cycleLen  = cycleData.cycleLength;
  var periodLen = cycleData.periodLength;

  var cycleStart = new Date(lastStart);
  while (true) {
    var nextStart = new Date(cycleStart);
    nextStart.setDate(nextStart.getDate() + cycleLen);
    if (nextStart > today) break;
    cycleStart = nextStart;
  }

  var dayOfCycle = Math.floor((today - cycleStart) / 86400000) + 1;
  var nextPeriod = new Date(cycleStart);
  nextPeriod.setDate(nextPeriod.getDate() + cycleLen);
  var daysUntil  = Math.ceil((nextPeriod - today) / 86400000);

  var ovDay = new Date(cycleStart);
  ovDay.setDate(ovDay.getDate() + cycleLen - 14);
  var fertileStart = new Date(ovDay);
  fertileStart.setDate(fertileStart.getDate() - 5);
  var fertileEnd = new Date(ovDay);
  fertileEnd.setDate(fertileEnd.getDate() + 1);

  var fertileLeft;
  if (today >= fertileStart && today <= fertileEnd) {
    fertileLeft = Math.ceil((fertileEnd - today) / 86400000) + 'd';
  } else if (today < fertileStart) {
    fertileLeft = 'in ' + Math.ceil((fertileStart - today) / 86400000) + 'd';
  } else {
    fertileLeft = 'passed';
  }

  document.getElementById('next-period-days').textContent  = daysUntil > 0 ? daysUntil + 'd' : 'Today';
  document.getElementById('cycle-day-num').textContent     = dayOfCycle;
  document.getElementById('fertile-days-left').textContent = fertileLeft;

  var phase, icon, name, dayLabel, desc;

  if (dayOfCycle <= periodLen) {
    phase    = 'menstrual';
    icon     = '🩸';
    name     = 'Menstrual';
    dayLabel = 'Day ' + dayOfCycle + ' of ' + periodLen;
    desc     = 'Your body is shedding the uterine lining. Rest, stay warm, use heat for cramps, and be extra kind to yourself 💕';
  } else if (dayOfCycle <= cycleLen - 14 - 2) {
    phase    = 'follicular';
    icon     = '🌱';
    name     = 'Follicular';
    dayLabel = 'Day ' + dayOfCycle;
    desc     = 'Estrogen is rising and energy builds! Great time to start new projects, work out hard, and be social ✨';
  } else if (dayOfCycle <= cycleLen - 14 + 1) {
    phase    = 'ovulation';
    icon     = '🌟';
    name     = 'Ovulation';
    dayLabel = 'Day ' + dayOfCycle + ' — Peak fertility';
    desc     = 'You are at your most fertile! Energy, confidence and social drive are at their peak 💪';
  } else {
    phase    = 'luteal';
    icon     = '🌙';
    name     = 'Luteal';
    dayLabel = 'Day ' + dayOfCycle + ' — ' + daysUntil + ' days until period';
    desc     = 'Progesterone rises then drops. You may feel more inward. Prioritise rest and comforting food 🌿';
  }

  var pill = document.getElementById('phase-pill');
  if (pill) pill.className = 'phase-pill ' + phase;
  document.getElementById('phase-pill-icon').textContent = icon;
  document.getElementById('phase-pill-name').textContent = name + ' phase';
  document.getElementById('phase-pill-day').textContent  = dayLabel;
  document.getElementById('phase-desc-text').textContent = desc;
}

function toggleSymptom(btn, symptom) {
  btn.classList.toggle('active');
  var idx = activeSymptoms.indexOf(symptom);
  if (idx !== -1) {
    activeSymptoms.splice(idx, 1);
  } else {
    activeSymptoms.push(symptom);
  }
}

function setFlow(level) {
  currentFlow = level;
  var levels  = ['light', 'medium', 'heavy'];
  for (var i = 0; i < levels.length; i++) {
    var btn = document.getElementById('flow-' + levels[i]);
    if (btn) btn.classList.remove('active');
  }
  var ab = document.getElementById('flow-' + level);
  if (ab) ab.classList.add('active');
}

function saveSymptoms() {
  var todayStr = fmtDate(new Date());
  cycleData.symptoms[todayStr] = activeSymptoms.slice();
  cycleData.flow[todayStr]     = currentFlow;
  saveCycle();
  renderCycleHistory();
  var btn = document.querySelector('.save-sym-btn');
  if (btn) {
    btn.textContent = 'Saved ✓';
    setTimeout(function() { btn.textContent = 'Save ✓'; }, 1500);
  }
}

function loadTodaySymptoms() {
  var todayStr   = fmtDate(new Date());
  activeSymptoms = cycleData.symptoms[todayStr]
    ? cycleData.symptoms[todayStr].slice() : [];
  currentFlow    = cycleData.flow[todayStr] || 'medium';
  var chips = document.querySelectorAll('.symptom-chip');
  for (var i = 0; i < chips.length; i++) {
    var onclick = chips[i].getAttribute('onclick') || '';
    var match   = onclick.match(/'([^']+)'\)/);
    if (match) {
      chips[i].classList.toggle('active', activeSymptoms.indexOf(match[1]) !== -1);
    }
  }
  setFlow(currentFlow);
}

function renderCycleHistory() {
  var container = document.getElementById('period-history-list');
  if (!container) return;
  container.innerHTML = '';

  if (!cycleData.lastPeriodDate) {
    var msg = document.createElement('p');
    msg.className   = 'no-past-data';
    msg.textContent = 'No cycle data yet 🌸';
    container.appendChild(msg);
    return;
  }

  var lastStart = parseDate(cycleData.lastPeriodDate);
  var cycleLen  = cycleData.cycleLength;
  var dayNames  = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

  for (var i = -1; i <= 4; i++) {
    var cycleStart = new Date(lastStart);
    cycleStart.setDate(cycleStart.getDate() + cycleLen * i);

    var dateStr  = fmtDate(cycleStart);
    var d        = new Date(cycleStart);
    var label    = dayNames[d.getDay()] + ', ' +
      d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

    var isPast   = cycleStart <= new Date();
    var symptoms = cycleData.symptoms[dateStr] || [];
    var flow     = cycleData.flow[dateStr]     || '';

    var item = document.createElement('div');
    item.className = 'cycle-history-item';

    var dateEl = document.createElement('div');
    dateEl.className   = 'cycle-history-date';
    dateEl.textContent = (isPast ? '🩸 ' : '🔮 ') + label;

    var right = document.createElement('div');
    right.className = 'cycle-history-right';

    var lenEl = document.createElement('div');
    lenEl.className   = 'cycle-history-len';
    lenEl.textContent = isPast ? cycleLen + ' day cycle' : 'Predicted';

    var symEl = document.createElement('div');
    symEl.className   = 'cycle-history-sym';
    symEl.textContent = symptoms.length > 0
      ? symptoms.join(', ') + (flow ? ' · ' + flow + ' flow' : '')
      : isPast ? 'No symptoms logged' : '';

    right.appendChild(lenEl);
    right.appendChild(symEl);
    item.appendChild(dateEl);
    item.appendChild(right);
    container.appendChild(item);
  }
}

function renderCycleMain() {
  updatePhaseDisplay();
  renderCuteCalendar();
  loadTodaySymptoms();
  renderCycleHistory();
}

loadCycle();

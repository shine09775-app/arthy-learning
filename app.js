/**
 * Arthy Learning Portfolio — Frontend App
 *
 * Runs in two modes:
 *  - API mode: fetches/saves to Cloudflare Worker (set API_BASE below after deployment)
 *  - Demo mode: uses localStorage (works immediately, no backend needed)
 *
 * Set window.API_BASE before this script loads (e.g., in index.html)
 * or leave empty to use demo/localStorage mode.
 */

// ─── Config ──────────────────────────────────────────────────────────────────

const API_BASE = window.API_BASE || '';  // e.g. 'https://arthy-learning-api.yourname.workers.dev'
const DEMO_MODE = !API_BASE;

// XP thresholds per level
const LEVELS = [
  { level: 1, name: 'Explorer',       min: 0,    max: 199,  color: '#6b7280' },
  { level: 2, name: 'Builder',        min: 200,  max: 499,  color: '#3b82f6' },
  { level: 3, name: 'Problem Solver', min: 500,  max: 999,  color: '#8b5cf6' },
  { level: 4, name: 'Creator',        min: 1000, max: 1999, color: '#f59e0b' },
  { level: 5, name: 'Future Scholar', min: 2000, max: 9999, color: '#10b981' },
];

const BADGES = [
  { id: 'math_foundation',    name: 'Math Foundation',    icon: '📐', desc: 'Complete a Math Foundation course',       condition: s => s.courses?.filter(c => c.subject==='Math' && c.level==='Foundation' && c.status==='completed').length >= 1 },
  { id: 'coding_starter',     name: 'Coding Starter',     icon: '💻', desc: 'Complete any Coding course',              condition: s => s.courses?.filter(c => c.subject==='Coding' && c.status==='completed').length >= 1 },
  { id: 'portfolio_builder',  name: 'Portfolio Builder',  icon: '🗂️', desc: 'Add 3+ portfolio items',                  condition: s => (s.portfolio?.length || 0) >= 3 },
  { id: 'english_communicator','name': 'English Communicator','icon': '🌏','desc': 'Complete an English course',        condition: s => s.courses?.filter(c => c.subject==='English' && c.status==='completed').length >= 1 },
  { id: 'science_explorer',   name: 'Science Explorer',   icon: '🔬', desc: 'Complete a Science course',               condition: s => s.courses?.filter(c => c.subject==='Science' && c.status==='completed').length >= 1 },
  { id: 'consistency_streak', name: 'Consistency Streak', icon: '🔥', desc: 'Log activity 7 days in a row',            condition: s => (s.profile?.streak_days || 0) >= 7 },
  { id: 'real_world_project', name: 'Real World Project', icon: '🚀', desc: 'Add a project with evidence link',        condition: s => s.portfolio?.filter(p => p.evidence_url).length >= 1 },
  { id: 'reflective_learner', name: 'Reflective Learner', icon: '📔', desc: 'Write 5+ journal reflections',            condition: s => (s.journal?.length || 0) >= 5 },
  { id: 'ai_explorer',        name: 'AI Explorer',        icon: '🤖', desc: 'Complete an AI course',                   condition: s => s.courses?.filter(c => c.subject==='AI' && c.status==='completed').length >= 1 },
  { id: 'leader',             name: 'Leadership Action',  icon: '🏆', desc: 'Add a Leadership portfolio item',         condition: s => s.portfolio?.filter(p => p.category==='Leadership').length >= 1 },
];

const SUBJECTS = ['Math','English','Coding','Science','AI','Digital Skills','Life Skills','Communication','Other'];
const PORTFOLIO_CATS = ['Academic Project','Coding Project','Science Project','Competition','Volunteer Work','Sports','Leadership','Entrepreneurship','AI Project','Real-World Problem Solving','Other'];
const LEVELS_LIST = ['Beginner','Foundation','Intermediate','Advanced'];

// ─── State ───────────────────────────────────────────────────────────────────

const State = {
  profile: null,
  courses: [],
  portfolio: [],
  tasks: [],
  journal: [],
  universities: [],
  roadmap: [],
  stats: {},
  activeSection: 'dashboard',
  filters: { coursesSubject: '', coursesStatus: '', portfolioCategory: '' },
};

// ─── API / Storage ────────────────────────────────────────────────────────────

const DB = {
  async get(endpoint) {
    if (DEMO_MODE) return localGet(endpoint);
    const r = await fetch(API_BASE + endpoint);
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  },
  async post(endpoint, body) {
    if (DEMO_MODE) return localPost(endpoint, body);
    const r = await fetch(API_BASE + endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeader() },
      body: JSON.stringify(body),
    });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  },
  async put(endpoint, body) {
    if (DEMO_MODE) return localPut(endpoint, body);
    const r = await fetch(API_BASE + endpoint, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...authHeader() },
      body: JSON.stringify(body),
    });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  },
  async del(endpoint) {
    if (DEMO_MODE) return localDel(endpoint);
    const r = await fetch(API_BASE + endpoint, {
      method: 'DELETE',
      headers: authHeader(),
    });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  },
};

function authHeader() {
  const secret = localStorage.getItem('arthy_admin_secret');
  return secret ? { 'Authorization': `Bearer ${secret}` } : {};
}

// ─── Demo/Local Storage Backend ───────────────────────────────────────────────

function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function lsKey(k) { return 'arthy_' + k; }

function lsGet(k) {
  try { return JSON.parse(localStorage.getItem(lsKey(k)) || 'null'); } catch { return null; }
}
function lsSet(k, v) { localStorage.setItem(lsKey(k), JSON.stringify(v)); }

function localGet(endpoint) {
  if (endpoint === '/api/profile') return lsGet('profile') || defaultProfile();
  if (endpoint === '/api/courses') return lsGet('courses') || [];
  if (endpoint === '/api/portfolio') return lsGet('portfolio') || [];
  if (endpoint.startsWith('/api/tasks')) return lsGet('tasks') || [];
  if (endpoint === '/api/journal') return lsGet('journal') || [];
  if (endpoint === '/api/universities') return lsGet('universities') || [];
  if (endpoint === '/api/roadmap') return lsGet('roadmap') || defaultRoadmap();
  if (endpoint === '/api/stats') return buildStats();
  return null;
}

function localPost(endpoint, body) {
  if (endpoint === '/api/courses') {
    const list = lsGet('courses') || [];
    const item = { ...body, id: uid(), created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
    list.push(item);
    lsSet('courses', list);
    return item;
  }
  if (endpoint === '/api/portfolio') {
    const list = lsGet('portfolio') || [];
    const item = { ...body, id: uid(), created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
    list.push(item);
    lsSet('portfolio', list);
    addXP('portfolio', item.id, item.title, item.xp_value || 100);
    return item;
  }
  if (endpoint === '/api/tasks') {
    const list = lsGet('tasks') || [];
    const item = { ...body, id: uid(), created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
    list.push(item);
    lsSet('tasks', list);
    return item;
  }
  if (endpoint === '/api/journal') {
    const list = lsGet('journal') || [];
    const xp = 30 + (body.learned ? 10 : 0) + (body.problem_solved ? 10 : 0);
    const item = { ...body, id: uid(), xp_earned: xp, created_at: new Date().toISOString() };
    list.unshift(item);
    lsSet('journal', list);
    addXP('journal', item.id, item.title || 'Journal', xp);
    return item;
  }
  if (endpoint === '/api/universities') {
    const list = lsGet('universities') || [];
    const item = { ...body, id: uid(), created_at: new Date().toISOString() };
    list.push(item);
    lsSet('universities', list);
    return item;
  }
  return null;
}

function localPut(endpoint, body) {
  if (endpoint === '/api/profile') {
    const p = { ...(lsGet('profile') || defaultProfile()), ...body, updated_at: new Date().toISOString() };
    lsSet('profile', p);
    return p;
  }
  // courses/:id, portfolio/:id, tasks/:id, universities/:id, roadmap/:id
  for (const key of ['courses','portfolio','tasks','universities']) {
    const m = endpoint.match(new RegExp(`^/api/${key}/(.+)$`));
    if (m) {
      const list = lsGet(key) || [];
      const idx = list.findIndex(x => x.id === m[1]);
      if (idx >= 0) {
        const prev = list[idx];
        list[idx] = { ...prev, ...body, updated_at: new Date().toISOString() };
        // Award XP on completion
        if (key === 'courses' && body.status === 'completed' && prev.status !== 'completed') {
          addXP('course', m[1], body.name, body.xp_value || 100);
        }
        if (key === 'tasks' && body.status === 'done' && prev.status !== 'done') {
          addXP('task', m[1], body.title, body.xp_value || 20);
        }
        lsSet(key, list);
        return list[idx];
      }
    }
  }
  const rm = endpoint.match(/^\/api\/roadmap\/(.+)$/);
  if (rm) {
    const list = lsGet('roadmap') || defaultRoadmap();
    const idx = list.findIndex(x => x.id === rm[1]);
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...body };
      lsSet('roadmap', list);
      return list[idx];
    }
  }
  return null;
}

function localDel(endpoint) {
  for (const key of ['courses','portfolio','tasks','journal','universities']) {
    const m = endpoint.match(new RegExp(`^/api/${key}/(.+)$`));
    if (m) {
      let list = lsGet(key) || [];
      list = list.filter(x => x.id !== m[1]);
      lsSet(key, list);
      return { deleted: m[1] };
    }
  }
  return null;
}

function addXP(sourceType, sourceId, sourceName, xp) {
  const log = lsGet('xp_log') || [];
  log.unshift({ id: uid(), source_type: sourceType, source_id: sourceId, source_name: sourceName, xp, created_at: new Date().toISOString() });
  lsSet('xp_log', log.slice(0, 500));

  const p = lsGet('profile') || defaultProfile();
  p.total_xp = (p.total_xp || 0) + xp;
  p.level = getLevelInfo(p.total_xp).level;
  lsSet('profile', p);
}

function buildStats() {
  const courses = lsGet('courses') || [];
  const portfolio = lsGet('portfolio') || [];
  const journal = lsGet('journal') || [];
  const tasks = lsGet('tasks') || [];
  const xpLog = lsGet('xp_log') || [];
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();
  const weeklyXP = xpLog.filter(x => x.created_at >= weekAgo).reduce((a, x) => a + (x.xp || 0), 0);
  const courseStats = {};
  courses.forEach(c => { courseStats[c.status] = (courseStats[c.status] || 0) + 1; });
  const taskStats = {};
  tasks.forEach(t => { taskStats[t.status] = (taskStats[t.status] || 0) + 1; });
  return {
    profile: lsGet('profile') || defaultProfile(),
    courses: courseStats,
    portfolio_count: portfolio.length,
    journal_count: journal.length,
    weekly_xp: weeklyXP,
    tasks: taskStats,
  };
}

function defaultProfile() {
  return { id: 'arthy', name: 'Arthy', grade: 'ม.3', school: '', bio: '', level: 1, total_xp: 0, streak_days: 0, avatar_color: '#6366f1' };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getLevelInfo(xp) {
  return LEVELS.slice().reverse().find(l => xp >= l.min) || LEVELS[0];
}

function xpToNextLevel(xp) {
  const current = getLevelInfo(xp);
  if (current.level >= 5) return { pct: 100, remaining: 0, next: 'Max Level' };
  const pct = Math.round(((xp - current.min) / (current.max - current.min + 1)) * 100);
  return { pct: Math.min(pct, 99), remaining: current.max - xp + 1, next: LEVELS[current.level].name };
}

function getEarnedBadges(state) {
  return BADGES.filter(b => {
    try { return b.condition(state); } catch { return false; }
  });
}

function portfolioReadiness(state) {
  const scores = [
    { label: 'Courses', score: Math.min(100, ((state.courses?.filter(c => c.status === 'completed').length || 0) / 3) * 100) },
    { label: 'Portfolio Items', score: Math.min(100, ((state.portfolio?.length || 0) / 5) * 100) },
    { label: 'Reflections', score: Math.min(100, ((state.journal?.length || 0) / 5) * 100) },
    { label: 'Universities Targeted', score: Math.min(100, ((state.universities?.length || 0) / 3) * 100) },
    { label: 'Active Goals', score: Math.min(100, ((state.roadmap?.filter(r => r.status === 'active').length || 0) / 3) * 100) },
  ];
  const avg = Math.round(scores.reduce((a, s) => a + s.score, 0) / scores.length);
  return { avg, scores };
}

function fmtDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('th-TH', { year: 'numeric', month: 'short', day: 'numeric' });
}

function escHtml(s) {
  return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function getWeekStart(date = new Date()) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // Monday
  return d.toISOString().split('T')[0];
}

function statusBadge(status) {
  const map = {
    not_started: 'bg-gray-100 text-gray-600',
    in_progress:  'bg-blue-100 text-blue-700',
    completed:    'bg-green-100 text-green-700',
    todo:         'bg-gray-100 text-gray-600',
    done:         'bg-green-100 text-green-700',
    pending:      'bg-gray-100 text-gray-500',
    active:       'bg-blue-100 text-blue-700',
  };
  const label = { not_started: 'Not Started', in_progress: 'In Progress', completed: 'Completed', todo: 'To Do', done: 'Done', pending: 'Pending', active: 'Active' };
  return `<span class="px-2 py-0.5 rounded-full text-xs font-medium ${map[status] || 'bg-gray-100 text-gray-600'}">${label[status] || status}</span>`;
}

function levelBadge(level) {
  const map = {
    Beginner:     'bg-green-100 text-green-700',
    Foundation:   'bg-blue-100 text-blue-700',
    Intermediate: 'bg-purple-100 text-purple-700',
    Advanced:     'bg-orange-100 text-orange-700',
  };
  return `<span class="px-2 py-0.5 rounded-full text-xs font-medium ${map[level] || 'bg-gray-100 text-gray-600'}">${level || ''}</span>`;
}

function subjectColor(subject) {
  const map = { Math:'indigo', English:'blue', Coding:'violet', Science:'green', AI:'pink', 'Digital Skills':'cyan', 'Life Skills':'amber', Communication:'orange' };
  const c = map[subject] || 'gray';
  return `bg-${c}-100 text-${c}-700`;
}

// ─── Data Loading ────────────────────────────────────────────────────────────

async function loadAll() {
  try {
    [State.profile, State.courses, State.portfolio, State.tasks, State.journal,
     State.universities, State.roadmap, State.stats] = await Promise.all([
      DB.get('/api/profile'),
      DB.get('/api/courses'),
      DB.get('/api/portfolio'),
      DB.get('/api/tasks'),
      DB.get('/api/journal'),
      DB.get('/api/universities'),
      DB.get('/api/roadmap'),
      DB.get('/api/stats'),
    ]);
  } catch (e) {
    console.error('Load error', e);
    showToast('Could not load data: ' + e.message, 'error');
  }
}

async function refreshSection() {
  try {
    switch (State.activeSection) {
      case 'dashboard': await loadStats(); renderDashboard(); break;
      case 'courses':   State.courses = await DB.get('/api/courses'); renderCourses(); break;
      case 'portfolio': State.portfolio = await DB.get('/api/portfolio'); renderPortfolio(); break;
      case 'planner':   State.tasks = await DB.get('/api/tasks'); renderPlanner(); break;
      case 'journal':   State.journal = await DB.get('/api/journal'); renderJournal(); break;
      case 'roadmap':   State.roadmap = await DB.get('/api/roadmap'); renderRoadmap(); break;
      case 'university':State.universities = await DB.get('/api/universities'); renderUniversity(); break;
      case 'badges':    renderBadges(); break;
    }
  } catch (e) { console.error(e); }
}

async function loadStats() {
  State.stats = await DB.get('/api/stats');
  State.profile = State.stats.profile || State.profile;
}

// ─── Navigation ──────────────────────────────────────────────────────────────

function navigate(section) {
  State.activeSection = section;
  document.querySelectorAll('.section-panel').forEach(el => el.classList.add('hidden'));
  const panel = document.getElementById('section-' + section);
  if (panel) panel.classList.remove('hidden');

  // Update nav active states
  document.querySelectorAll('[data-nav]').forEach(el => {
    el.classList.toggle('active-nav', el.dataset.nav === section);
  });

  renderSection(section);
}

function renderSection(section) {
  switch (section) {
    case 'dashboard':  renderDashboard(); break;
    case 'courses':    renderCourses(); break;
    case 'portfolio':  renderPortfolio(); break;
    case 'planner':    renderPlanner(); break;
    case 'journal':    renderJournal(); break;
    case 'roadmap':    renderRoadmap(); break;
    case 'university': renderUniversity(); break;
    case 'badges':     renderBadges(); break;
  }
}

// ─── Dashboard ───────────────────────────────────────────────────────────────

function renderDashboard() {
  const p = State.profile || defaultProfile();
  const lvl = getLevelInfo(p.total_xp || 0);
  const { pct, remaining } = xpToNextLevel(p.total_xp || 0);
  const readiness = portfolioReadiness(State);
  const earned = getEarnedBadges(State);
  const stats = State.stats;

  document.getElementById('section-dashboard').innerHTML = `
    <!-- Hero Card -->
    <div class="card mb-4 bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
      <div class="flex items-start gap-4">
        <div class="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold flex-shrink-0"
             style="background: ${p.avatar_color || '#6366f1'}cc">
          ${escHtml(p.name?.charAt(0) || 'A')}
        </div>
        <div class="flex-1 min-w-0">
          <h2 class="text-xl font-bold">${escHtml(p.name)}</h2>
          <p class="text-indigo-200 text-sm">${escHtml(p.grade || '')} ${p.school ? '· ' + escHtml(p.school) : ''}</p>
          <div class="mt-2 flex items-center gap-2">
            <span class="px-2 py-0.5 bg-white/20 rounded-full text-xs font-semibold">Level ${lvl.level} · ${lvl.name}</span>
            <span class="text-indigo-200 text-xs">${p.total_xp || 0} XP</span>
          </div>
        </div>
        <button onclick="showEditProfile()" class="text-indigo-200 hover:text-white text-sm">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
        </button>
      </div>
      <!-- XP Bar -->
      <div class="mt-4">
        <div class="flex justify-between text-xs text-indigo-200 mb-1">
          <span>XP Progress → ${LEVELS[Math.min(lvl.level, 4)].name}</span>
          <span>${remaining} XP to go</span>
        </div>
        <div class="h-2 bg-white/20 rounded-full overflow-hidden">
          <div class="h-full bg-white rounded-full transition-all duration-700" style="width:${pct}%"></div>
        </div>
      </div>
    </div>

    <!-- Stats Grid -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
      ${statCard('Courses', (stats.courses?.completed || 0) + ' done', '📚', 'indigo')}
      ${statCard('Portfolio', stats.portfolio_count || 0, '🗂️', 'violet')}
      ${statCard('Weekly XP', '+' + (stats.weekly_xp || 0), '⚡', 'amber')}
      ${statCard('Reflections', stats.journal_count || 0, '📔', 'green')}
    </div>

    <!-- Portfolio Readiness -->
    <div class="card mb-4">
      <div class="flex items-center justify-between mb-3">
        <h3 class="font-semibold text-gray-800">Portfolio Readiness</h3>
        <span class="text-2xl font-bold ${readiness.avg >= 60 ? 'text-green-600' : readiness.avg >= 30 ? 'text-amber-600' : 'text-red-500'}">${readiness.avg}%</span>
      </div>
      <div class="space-y-2">
        ${readiness.scores.map(s => `
          <div>
            <div class="flex justify-between text-xs text-gray-600 mb-0.5">
              <span>${s.label}</span><span>${Math.round(s.score)}%</span>
            </div>
            <div class="h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div class="h-full bg-indigo-500 rounded-full" style="width:${s.score}%"></div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>

    <!-- Badges earned -->
    ${earned.length > 0 ? `
    <div class="card mb-4">
      <h3 class="font-semibold text-gray-800 mb-3">Badges Earned (${earned.length}/${BADGES.length})</h3>
      <div class="flex flex-wrap gap-2">
        ${earned.map(b => `<span class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 border border-indigo-200 rounded-full text-sm font-medium text-indigo-700">${b.icon} ${b.name}</span>`).join('')}
      </div>
    </div>` : ''}

    <!-- Quick Actions -->
    <div class="card mb-4">
      <h3 class="font-semibold text-gray-800 mb-3">Quick Actions</h3>
      <div class="grid grid-cols-2 gap-2">
        <button onclick="navigate('courses'); setTimeout(showAddCourse, 100)" class="btn-secondary text-left flex items-center gap-2 p-3">
          <span class="text-lg">📚</span><span class="text-sm">Add Course</span>
        </button>
        <button onclick="navigate('portfolio'); setTimeout(showAddPortfolio, 100)" class="btn-secondary text-left flex items-center gap-2 p-3">
          <span class="text-lg">🗂️</span><span class="text-sm">Add Portfolio Item</span>
        </button>
        <button onclick="navigate('planner'); setTimeout(showAddTask, 100)" class="btn-secondary text-left flex items-center gap-2 p-3">
          <span class="text-lg">📅</span><span class="text-sm">Add Weekly Task</span>
        </button>
        <button onclick="navigate('journal'); setTimeout(showAddJournal, 100)" class="btn-secondary text-left flex items-center gap-2 p-3">
          <span class="text-lg">📔</span><span class="text-sm">Write Reflection</span>
        </button>
      </div>
    </div>

    ${DEMO_MODE ? `<div class="card bg-amber-50 border border-amber-200 text-sm text-amber-800 mb-4">
      <strong>Demo Mode</strong> — All data is saved locally in your browser.
      Deploy the Cloudflare Worker and set <code>API_BASE</code> to save permanently.
    </div>` : ''}
  `;
}

function statCard(label, value, icon, color) {
  return `<div class="card text-center">
    <div class="text-2xl mb-1">${icon}</div>
    <div class="text-xl font-bold text-${color}-600">${value}</div>
    <div class="text-xs text-gray-500 mt-0.5">${label}</div>
  </div>`;
}

// ─── Courses ─────────────────────────────────────────────────────────────────

function renderCourses() {
  const subj = State.filters.coursesSubject;
  const stat = State.filters.coursesStatus;
  let courses = State.courses;
  if (subj) courses = courses.filter(c => c.subject === subj);
  if (stat) courses = courses.filter(c => c.status === stat);

  const completed = State.courses.filter(c => c.status === 'completed').length;
  const inProgress = State.courses.filter(c => c.status === 'in_progress').length;

  document.getElementById('section-courses').innerHTML = `
    <div class="flex items-center justify-between mb-4">
      <div>
        <h2 class="text-xl font-bold text-gray-900">Courses</h2>
        <p class="text-sm text-gray-500">${completed} completed · ${inProgress} in progress · ${State.courses.length} total</p>
      </div>
      <button onclick="showAddCourse()" class="btn-primary">+ Add</button>
    </div>

    <!-- Filters -->
    <div class="flex gap-2 mb-4 flex-wrap">
      <select onchange="State.filters.coursesSubject=this.value; renderCourses()" class="input-sm">
        <option value="">All Subjects</option>
        ${SUBJECTS.map(s => `<option value="${s}" ${subj===s?'selected':''}>${s}</option>`).join('')}
      </select>
      <select onchange="State.filters.coursesStatus=this.value; renderCourses()" class="input-sm">
        <option value="">All Status</option>
        <option value="not_started" ${stat==='not_started'?'selected':''}>Not Started</option>
        <option value="in_progress" ${stat==='in_progress'?'selected':''}>In Progress</option>
        <option value="completed" ${stat==='completed'?'selected':''}>Completed</option>
      </select>
    </div>

    <!-- Course Cards -->
    <div class="space-y-3">
      ${courses.length === 0 ? `<div class="card text-center text-gray-500 py-8">No courses yet. <button onclick="showAddCourse()" class="text-indigo-600 underline">Add your first course</button></div>` : ''}
      ${courses.map(c => courseCard(c)).join('')}
    </div>
  `;
}

function courseCard(c) {
  const statusColors = { not_started: 'border-l-gray-300', in_progress: 'border-l-blue-400', completed: 'border-l-green-400' };
  return `
    <div class="card border-l-4 ${statusColors[c.status] || 'border-l-gray-300'}">
      <div class="flex items-start justify-between gap-2">
        <div class="flex-1 min-w-0">
          <div class="flex flex-wrap items-center gap-1.5 mb-1">
            <span class="text-xs font-medium px-2 py-0.5 rounded-full ${subjectColor(c.subject)}">${escHtml(c.subject || '')}</span>
            ${levelBadge(c.level)}
            ${statusBadge(c.status)}
          </div>
          <h3 class="font-semibold text-gray-900 truncate">${escHtml(c.name)}</h3>
          <p class="text-sm text-gray-500">${escHtml(c.provider || '')}</p>
          ${c.notes ? `<p class="text-xs text-gray-400 mt-1 truncate">${escHtml(c.notes)}</p>` : ''}
        </div>
        <div class="flex gap-1 flex-shrink-0">
          ${c.url ? `<a href="${escHtml(c.url)}" target="_blank" rel="noopener" class="icon-btn text-blue-600" title="Open course">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
          </a>` : ''}
          <button onclick="showEditCourse('${c.id}')" class="icon-btn" title="Edit">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
          </button>
          <button onclick="deleteCourse('${c.id}')" class="icon-btn text-red-400 hover:text-red-600" title="Delete">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
          </button>
        </div>
      </div>
      <!-- Progress bar -->
      <div class="mt-3">
        <div class="flex justify-between text-xs text-gray-500 mb-1">
          <span>${c.weekly_hours || 1}h/week · ${c.xp_value || 100} XP on completion</span>
          <span>${c.progress || 0}%</span>
        </div>
        <div class="h-2 bg-gray-100 rounded-full overflow-hidden">
          <div class="h-full ${c.status==='completed'?'bg-green-400':c.status==='in_progress'?'bg-blue-400':'bg-gray-300'} rounded-full transition-all" style="width:${c.progress||0}%"></div>
        </div>
      </div>
      <!-- Quick status buttons -->
      ${c.status !== 'completed' ? `
      <div class="mt-2 flex gap-2">
        ${c.status === 'not_started' ? `<button onclick="quickCourseStatus('${c.id}','in_progress')" class="text-xs text-blue-600 hover:underline">▶ Start</button>` : ''}
        ${c.status === 'in_progress' ? `<button onclick="quickCourseStatus('${c.id}','completed')" class="text-xs text-green-600 hover:underline">✓ Mark Complete</button>` : ''}
        <button onclick="showProgressUpdate('${c.id}')" class="text-xs text-gray-400 hover:underline">Update progress</button>
      </div>` : `<div class="mt-2 text-xs text-green-600 font-medium">✓ Completed</div>`}
    </div>
  `;
}

async function quickCourseStatus(id, status) {
  const c = State.courses.find(x => x.id === id);
  if (!c) return;
  const updated = { ...c, status, progress: status === 'completed' ? 100 : c.progress, _award_xp: true };
  await DB.put('/api/courses/' + id, updated);
  State.courses = await DB.get('/api/courses');
  if (status === 'completed') showToast(`🎉 Course completed! +${c.xp_value || 100} XP`, 'success');
  renderCourses();
}

async function showProgressUpdate(id) {
  const c = State.courses.find(x => x.id === id);
  if (!c) return;
  const val = prompt(`Update progress for "${c.name}" (current: ${c.progress}%)\nEnter 0-100:`);
  if (val === null) return;
  const prog = Math.max(0, Math.min(100, parseInt(val) || 0));
  await DB.put('/api/courses/' + id, { ...c, progress: prog, status: prog >= 100 ? 'completed' : prog > 0 ? 'in_progress' : c.status });
  State.courses = await DB.get('/api/courses');
  renderCourses();
}

async function deleteCourse(id) {
  if (!confirm('Delete this course?')) return;
  await DB.del('/api/courses/' + id);
  State.courses = await DB.get('/api/courses');
  renderCourses();
}

// ─── Portfolio ────────────────────────────────────────────────────────────────

function renderPortfolio() {
  const catFilter = State.filters.portfolioCategory;
  let items = State.portfolio;
  if (catFilter) items = items.filter(p => p.category === catFilter);

  document.getElementById('section-portfolio').innerHTML = `
    <div class="flex items-center justify-between mb-4">
      <div>
        <h2 class="text-xl font-bold text-gray-900">Portfolio</h2>
        <p class="text-sm text-gray-500">${State.portfolio.length} items</p>
      </div>
      <button onclick="showAddPortfolio()" class="btn-primary">+ Add</button>
    </div>

    <div class="flex gap-2 mb-4 flex-wrap">
      <select onchange="State.filters.portfolioCategory=this.value; renderPortfolio()" class="input-sm">
        <option value="">All Categories</option>
        ${PORTFOLIO_CATS.map(c => `<option value="${c}" ${catFilter===c?'selected':''}>${c}</option>`).join('')}
      </select>
    </div>

    <div class="grid gap-3 md:grid-cols-2">
      ${items.length === 0 ? `<div class="card text-center text-gray-500 py-8 col-span-2">No portfolio items yet. <button onclick="showAddPortfolio()" class="text-indigo-600 underline">Add your first item</button></div>` : ''}
      ${items.map(p => portfolioCard(p)).join('')}
    </div>
  `;
}

function portfolioCard(p) {
  const skills = tryParseSkills(p.skills);
  return `
    <div class="card">
      <div class="flex items-start justify-between gap-2 mb-2">
        <div>
          <span class="text-xs font-medium px-2 py-0.5 rounded-full bg-violet-100 text-violet-700">${escHtml(p.category || 'Other')}</span>
          <p class="text-xs text-gray-400 mt-0.5">${fmtDate(p.date)}</p>
        </div>
        <div class="flex gap-1">
          <button onclick="showEditPortfolio('${p.id}')" class="icon-btn">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
          </button>
          <button onclick="deletePortfolio('${p.id}')" class="icon-btn text-red-400 hover:text-red-600">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
          </button>
        </div>
      </div>
      <h3 class="font-semibold text-gray-900 mb-1">${escHtml(p.title)}</h3>
      <p class="text-sm text-gray-600 line-clamp-2 mb-2">${escHtml(p.description || '')}</p>
      ${skills.length ? `<div class="flex flex-wrap gap-1 mb-2">${skills.map(s => `<span class="text-xs px-1.5 py-0.5 bg-gray-100 text-gray-600 rounded">${escHtml(s)}</span>`).join('')}</div>` : ''}
      ${p.outcome ? `<p class="text-xs text-green-700 bg-green-50 rounded px-2 py-1 mb-2">📌 ${escHtml(p.outcome)}</p>` : ''}
      <div class="flex items-center justify-between mt-auto pt-2 border-t border-gray-100">
        ${p.evidence_url ? `<a href="${escHtml(p.evidence_url)}" target="_blank" rel="noopener" class="text-xs text-blue-600 hover:underline flex items-center gap-1">🔗 Evidence</a>` : '<span></span>'}
        <span class="text-xs font-medium text-amber-600">+${p.xp_value || 100} XP</span>
      </div>
      ${p.reflection ? `<details class="mt-2"><summary class="text-xs text-gray-400 cursor-pointer">View reflection</summary><p class="text-xs text-gray-600 mt-1 pl-2 border-l-2 border-gray-200">${escHtml(p.reflection)}</p></details>` : ''}
    </div>
  `;
}

function tryParseSkills(skills) {
  if (!skills) return [];
  if (Array.isArray(skills)) return skills;
  try { return JSON.parse(skills); } catch { return skills.split(',').map(s => s.trim()).filter(Boolean); }
}

async function deletePortfolio(id) {
  if (!confirm('Delete this portfolio item?')) return;
  await DB.del('/api/portfolio/' + id);
  State.portfolio = await DB.get('/api/portfolio');
  renderPortfolio();
}

// ─── Planner ─────────────────────────────────────────────────────────────────

function renderPlanner() {
  const weekStart = getWeekStart();
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  const weekTasks = State.tasks.filter(t => !t.week_start || t.week_start === weekStart || t.week_start >= weekStart);
  const done = weekTasks.filter(t => t.status === 'done').length;

  document.getElementById('section-planner').innerHTML = `
    <div class="flex items-center justify-between mb-4">
      <div>
        <h2 class="text-xl font-bold text-gray-900">Weekly Planner</h2>
        <p class="text-sm text-gray-500">Week of ${fmtDate(weekStart)} · ${done}/${weekTasks.length} done</p>
      </div>
      <button onclick="showAddTask()" class="btn-primary">+ Add Task</button>
    </div>

    ${weekTasks.length > 0 ? `
    <div class="h-2 bg-gray-100 rounded-full mb-4 overflow-hidden">
      <div class="h-full bg-green-400 rounded-full" style="width:${weekTasks.length ? Math.round(done/weekTasks.length*100) : 0}%"></div>
    </div>` : ''}

    <div class="space-y-2">
      ${weekTasks.length === 0 ? `<div class="card text-center text-gray-500 py-8">No tasks this week. <button onclick="showAddTask()" class="text-indigo-600 underline">Add a task</button></div>` : ''}
      ${weekTasks.map(t => taskCard(t)).join('')}
    </div>

    ${State.tasks.filter(t => t.week_start && t.week_start < weekStart).length > 0 ? `
    <details class="mt-4">
      <summary class="text-sm text-gray-500 cursor-pointer">Show previous weeks</summary>
      <div class="space-y-2 mt-2">
        ${State.tasks.filter(t => t.week_start && t.week_start < weekStart).map(t => taskCard(t, true)).join('')}
      </div>
    </details>` : ''}
  `;
}

function taskCard(t, muted = false) {
  return `
    <div class="card flex items-start gap-3 ${muted ? 'opacity-60' : ''} ${t.status==='done' ? 'bg-gray-50' : ''}">
      <button onclick="toggleTask('${t.id}')" class="mt-0.5 flex-shrink-0 w-5 h-5 rounded-full border-2 ${t.status==='done' ? 'border-green-400 bg-green-400' : 'border-gray-300'} flex items-center justify-center">
        ${t.status==='done' ? '<svg class="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"/></svg>' : ''}
      </button>
      <div class="flex-1 min-w-0">
        <p class="font-medium text-gray-900 ${t.status==='done' ? 'line-through text-gray-400' : ''}">${escHtml(t.title)}</p>
        <div class="flex flex-wrap gap-2 mt-0.5 text-xs text-gray-500">
          ${t.subject ? `<span class="px-1.5 py-0.5 bg-gray-100 rounded">${escHtml(t.subject)}</span>` : ''}
          ${t.due_date ? `<span>📅 ${fmtDate(t.due_date)}</span>` : ''}
          ${t.estimated_hours ? `<span>⏱ ${t.estimated_hours}h</span>` : ''}
          <span class="text-amber-500 font-medium">+${t.xp_value || 20} XP</span>
        </div>
      </div>
      <div class="flex gap-1 flex-shrink-0">
        <button onclick="editTask('${t.id}')" class="icon-btn">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
        </button>
        <button onclick="deleteTask('${t.id}')" class="icon-btn text-red-400 hover:text-red-600">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
        </button>
      </div>
    </div>
  `;
}

async function toggleTask(id) {
  const t = State.tasks.find(x => x.id === id);
  if (!t) return;
  const newStatus = t.status === 'done' ? 'todo' : 'done';
  await DB.put('/api/tasks/' + id, { ...t, status: newStatus, _award_xp: newStatus === 'done' });
  if (newStatus === 'done') showToast(`✅ Task done! +${t.xp_value || 20} XP`, 'success');
  State.tasks = await DB.get('/api/tasks');
  renderPlanner();
}

async function deleteTask(id) {
  if (!confirm('Delete this task?')) return;
  await DB.del('/api/tasks/' + id);
  State.tasks = await DB.get('/api/tasks');
  renderPlanner();
}

async function editTask(id) {
  const t = State.tasks.find(x => x.id === id);
  if (t) showAddTask(t);
}

// ─── Journal ─────────────────────────────────────────────────────────────────

function renderJournal() {
  document.getElementById('section-journal').innerHTML = `
    <div class="flex items-center justify-between mb-4">
      <div>
        <h2 class="text-xl font-bold text-gray-900">Reflection Journal</h2>
        <p class="text-sm text-gray-500">${State.journal.length} entries</p>
      </div>
      <button onclick="showAddJournal()" class="btn-primary">+ Write</button>
    </div>
    <div class="space-y-3">
      ${State.journal.length === 0 ? `<div class="card text-center text-gray-500 py-8">No reflections yet. Writing regularly earns bonus XP!<br><button onclick="showAddJournal()" class="text-indigo-600 underline mt-2 block mx-auto">Write your first reflection</button></div>` : ''}
      ${State.journal.map(j => journalCard(j)).join('')}
    </div>
  `;
}

function journalCard(j) {
  return `
    <div class="card">
      <div class="flex items-start justify-between mb-2">
        <div>
          <h3 class="font-semibold text-gray-900">${escHtml(j.title || 'Reflection')}</h3>
          <p class="text-xs text-gray-400">${fmtDate(j.created_at)}</p>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-xs font-medium text-amber-500">+${j.xp_earned || 30} XP</span>
          <button onclick="deleteJournal('${j.id}')" class="icon-btn text-red-400 hover:text-red-600">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
          </button>
        </div>
      </div>
      ${j.learned ? `<div class="mb-1"><span class="text-xs font-semibold text-indigo-600">📖 Learned:</span> <span class="text-sm text-gray-700">${escHtml(j.learned)}</span></div>` : ''}
      ${j.problem_solved ? `<div class="mb-1"><span class="text-xs font-semibold text-green-600">🔧 Problem Solved:</span> <span class="text-sm text-gray-700">${escHtml(j.problem_solved)}</span></div>` : ''}
      ${j.skill_improved ? `<div class="mb-1"><span class="text-xs font-semibold text-violet-600">📈 Skill Improved:</span> <span class="text-sm text-gray-700">${escHtml(j.skill_improved)}</span></div>` : ''}
      ${j.next_action ? `<div class="mb-1"><span class="text-xs font-semibold text-amber-600">➡️ Next:</span> <span class="text-sm text-gray-700">${escHtml(j.next_action)}</span></div>` : ''}
      ${j.tags ? `<div class="flex flex-wrap gap-1 mt-2">${j.tags.split(',').map(t => `<span class="text-xs px-1.5 py-0.5 bg-indigo-50 text-indigo-600 rounded">#${escHtml(t.trim())}</span>`).join('')}</div>` : ''}
    </div>
  `;
}

async function deleteJournal(id) {
  if (!confirm('Delete this reflection?')) return;
  await DB.del('/api/journal/' + id);
  State.journal = await DB.get('/api/journal');
  renderJournal();
}

// ─── Roadmap ──────────────────────────────────────────────────────────────────

function renderRoadmap() {
  const grouped = {};
  State.roadmap.forEach(g => {
    if (!grouped[g.subject]) grouped[g.subject] = [];
    grouped[g.subject].push(g);
  });

  document.getElementById('section-roadmap').innerHTML = `
    <div class="mb-4">
      <h2 class="text-xl font-bold text-gray-900">Learning Roadmap</h2>
      <p class="text-sm text-gray-500">Your 8-year journey — focus on one step at a time</p>
    </div>
    <div class="space-y-4">
      ${Object.entries(grouped).map(([subject, goals]) => `
        <div class="card">
          <h3 class="font-bold text-gray-900 mb-3 flex items-center gap-2">
            <span class="text-base px-2 py-0.5 rounded-full ${subjectColor(subject)}">${subject}</span>
          </h3>
          <div class="space-y-2">
            ${goals.map((g, i) => `
              <div class="flex items-start gap-3">
                <button onclick="cycleRoadmapStatus('${g.id}')" class="mt-0.5 w-6 h-6 rounded-full flex-shrink-0 border-2 flex items-center justify-center text-xs
                  ${g.status==='completed' ? 'bg-green-400 border-green-400 text-white' : g.status==='active' ? 'bg-blue-500 border-blue-500 text-white' : 'border-gray-300 text-gray-300'}">
                  ${g.status==='completed' ? '✓' : g.status==='active' ? '▶' : i+1}
                </button>
                <div class="${g.status==='completed' ? 'opacity-50' : ''}">
                  <div class="flex items-center gap-1.5">
                    <span class="font-medium text-gray-800 text-sm">${escHtml(g.title)}</span>
                    ${levelBadge(g.level)}
                  </div>
                  <p class="text-xs text-gray-500 mt-0.5">${escHtml(g.description || '')}</p>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `).join('')}
    </div>
    <p class="text-xs text-center text-gray-400 mt-4">Click a circle to toggle: Pending → Active → Completed</p>
  `;
}

async function cycleRoadmapStatus(id) {
  const g = State.roadmap.find(x => x.id === id);
  if (!g) return;
  const cycle = { pending: 'active', active: 'completed', completed: 'pending' };
  await DB.put('/api/roadmap/' + id, { status: cycle[g.status] || 'pending' });
  State.roadmap = await DB.get('/api/roadmap');
  renderRoadmap();
}

// ─── University ───────────────────────────────────────────────────────────────

function renderUniversity() {
  const priorityColor = { high: 'border-l-red-400', medium: 'border-l-amber-400', low: 'border-l-gray-300' };
  document.getElementById('section-university').innerHTML = `
    <div class="flex items-center justify-between mb-4">
      <div>
        <h2 class="text-xl font-bold text-gray-900">University Prep</h2>
        <p class="text-sm text-gray-500">${State.universities.length} targets</p>
      </div>
      <button onclick="showAddUniversity()" class="btn-primary">+ Add</button>
    </div>

    <!-- Gap Analysis -->
    <div class="card mb-4 bg-indigo-50 border border-indigo-200">
      <h3 class="font-semibold text-indigo-800 mb-2">📊 Gap Analysis</h3>
      <div class="grid grid-cols-2 gap-2 text-sm">
        <div class="${State.courses.filter(c=>c.subject==='Math'&&c.status==='completed').length >= 2 ? 'text-green-700' : 'text-red-600'}">
          ${State.courses.filter(c=>c.subject==='Math'&&c.status==='completed').length >= 2 ? '✓' : '✗'} Math (2+ courses)
        </div>
        <div class="${State.courses.filter(c=>c.subject==='English'&&c.status==='completed').length >= 1 ? 'text-green-700' : 'text-red-600'}">
          ${State.courses.filter(c=>c.subject==='English'&&c.status==='completed').length >= 1 ? '✓' : '✗'} English (1+ courses)
        </div>
        <div class="${State.courses.filter(c=>c.subject==='Coding'&&c.status==='completed').length >= 1 ? 'text-green-700' : 'text-red-600'}">
          ${State.courses.filter(c=>c.subject==='Coding'&&c.status==='completed').length >= 1 ? '✓' : '✗'} Coding (1+ courses)
        </div>
        <div class="${State.portfolio.length >= 3 ? 'text-green-700' : 'text-red-600'}">
          ${State.portfolio.length >= 3 ? '✓' : '✗'} Portfolio (3+ items)
        </div>
        <div class="${State.journal.length >= 3 ? 'text-green-700' : 'text-red-600'}">
          ${State.journal.length >= 3 ? '✓' : '✗'} Reflections (3+ entries)
        </div>
        <div class="${State.portfolio.filter(p=>p.evidence_url).length >= 1 ? 'text-green-700' : 'text-red-600'}">
          ${State.portfolio.filter(p=>p.evidence_url).length >= 1 ? '✓' : '✗'} Evidence Links (1+)
        </div>
      </div>
    </div>

    <div class="space-y-3">
      ${State.universities.length === 0 ? `<div class="card text-center text-gray-500 py-8">No university targets yet. <button onclick="showAddUniversity()" class="text-indigo-600 underline">Add a target</button></div>` : ''}
      ${State.universities.map(u => `
        <div class="card border-l-4 ${priorityColor[u.priority] || 'border-l-gray-300'}">
          <div class="flex items-start justify-between gap-2">
            <div>
              <span class="text-xs ${u.priority==='high'?'text-red-600':u.priority==='medium'?'text-amber-600':'text-gray-500'} font-medium uppercase tracking-wide">${u.priority} priority</span>
              <h3 class="font-bold text-gray-900">${escHtml(u.name)}</h3>
              <p class="text-sm text-gray-600">${escHtml(u.faculty || '')} · ${escHtml(u.country || '')}</p>
              ${u.target_year ? `<p class="text-xs text-indigo-600 mt-0.5">Target: ${u.target_year}</p>` : ''}
              ${u.required_exams ? `<p class="text-xs text-gray-500 mt-1">📋 ${escHtml(u.required_exams)}</p>` : ''}
              ${u.portfolio_notes ? `<p class="text-xs text-gray-500 mt-0.5">🗂️ ${escHtml(u.portfolio_notes)}</p>` : ''}
              ${u.notes ? `<p class="text-xs text-gray-400 mt-1 italic">${escHtml(u.notes)}</p>` : ''}
            </div>
            <div class="flex gap-1 flex-shrink-0">
              <button onclick="deleteUniversity('${u.id}')" class="icon-btn text-red-400 hover:text-red-600">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
              </button>
            </div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

async function deleteUniversity(id) {
  if (!confirm('Remove this university target?')) return;
  await DB.del('/api/universities/' + id);
  State.universities = await DB.get('/api/universities');
  renderUniversity();
}

// ─── Badges ───────────────────────────────────────────────────────────────────

function renderBadges() {
  const earned = getEarnedBadges(State);
  const earnedIds = new Set(earned.map(b => b.id));
  const p = State.profile || defaultProfile();
  const lvl = getLevelInfo(p.total_xp || 0);
  const { pct } = xpToNextLevel(p.total_xp || 0);

  document.getElementById('section-badges').innerHTML = `
    <div class="mb-4">
      <h2 class="text-xl font-bold text-gray-900">XP & Badges</h2>
    </div>

    <!-- Level card -->
    <div class="card mb-4 bg-gradient-to-br from-violet-600 to-indigo-600 text-white">
      <div class="text-center">
        <div class="text-5xl font-black mb-1">${p.total_xp || 0}</div>
        <div class="text-violet-200">Total XP</div>
        <div class="mt-2 inline-block px-3 py-1 bg-white/20 rounded-full font-semibold">Level ${lvl.level} · ${lvl.name}</div>
        <div class="mt-3 h-2 bg-white/20 rounded-full overflow-hidden">
          <div class="h-full bg-white rounded-full" style="width:${pct}%"></div>
        </div>
      </div>
    </div>

    <!-- All levels -->
    <div class="card mb-4">
      <h3 class="font-semibold text-gray-800 mb-3">Level Path</h3>
      <div class="space-y-2">
        ${LEVELS.map(l => `
          <div class="flex items-center gap-3 ${l.level <= lvl.level ? '' : 'opacity-40'}">
            <div class="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0" style="background:${l.color}">
              ${l.level <= lvl.level ? (l.level === lvl.level ? '▶' : '✓') : l.level}
            </div>
            <div>
              <div class="font-medium text-sm text-gray-800">${l.name}</div>
              <div class="text-xs text-gray-500">${l.min}–${l.max === 9999 ? '∞' : l.max} XP</div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>

    <!-- Badges -->
    <div class="card">
      <h3 class="font-semibold text-gray-800 mb-3">Badges (${earned.length}/${BADGES.length})</h3>
      <div class="grid grid-cols-2 gap-2">
        ${BADGES.map(b => `
          <div class="p-3 rounded-xl border ${earnedIds.has(b.id) ? 'bg-indigo-50 border-indigo-200' : 'bg-gray-50 border-gray-200 opacity-50'}">
            <div class="text-2xl mb-1">${b.icon}</div>
            <div class="font-medium text-sm ${earnedIds.has(b.id) ? 'text-indigo-800' : 'text-gray-600'}">${b.name}</div>
            <div class="text-xs text-gray-500 mt-0.5">${b.desc}</div>
            ${earnedIds.has(b.id) ? '<div class="text-xs text-green-600 font-medium mt-1">✓ Earned</div>' : ''}
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

// ─── Modals ───────────────────────────────────────────────────────────────────

function openModal(title, body, onSubmit) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = body;
  document.getElementById('modal').classList.remove('hidden');
  document.getElementById('modal-form').onsubmit = async (e) => {
    e.preventDefault();
    await onSubmit(new FormData(e.target));
    closeModal();
  };
  // Focus first input
  setTimeout(() => document.querySelector('#modal-form input, #modal-form textarea, #modal-form select')?.focus(), 50);
}

function closeModal() {
  document.getElementById('modal').classList.add('hidden');
}

function formInput(name, label, type = 'text', value = '', required = false, placeholder = '') {
  return `<div class="mb-3">
    <label class="block text-sm font-medium text-gray-700 mb-1">${label}${required ? ' *' : ''}</label>
    <input type="${type}" name="${name}" value="${escHtml(value)}" placeholder="${escHtml(placeholder)}" ${required ? 'required' : ''} class="form-input">
  </div>`;
}

function formTextarea(name, label, value = '', placeholder = '', rows = 3) {
  return `<div class="mb-3">
    <label class="block text-sm font-medium text-gray-700 mb-1">${label}</label>
    <textarea name="${name}" placeholder="${escHtml(placeholder)}" rows="${rows}" class="form-input">${escHtml(value)}</textarea>
  </div>`;
}

function formSelect(name, label, options, value = '') {
  return `<div class="mb-3">
    <label class="block text-sm font-medium text-gray-700 mb-1">${label}</label>
    <select name="${name}" class="form-input">
      ${options.map(o => `<option value="${o}" ${o===value?'selected':''}>${o}</option>`).join('')}
    </select>
  </div>`;
}

// Profile
function showEditProfile() {
  const p = State.profile || defaultProfile();
  openModal('Edit Profile',
    formInput('name', 'Name', 'text', p.name || '', true) +
    formInput('grade', 'Grade / Year', 'text', p.grade || '', false, 'e.g. ม.3 / Grade 9') +
    formInput('school', 'School', 'text', p.school || '') +
    formTextarea('bio', 'Bio / Goals', p.bio || '', 'What are you working towards?', 2),
    async (fd) => {
      await DB.put('/api/profile', { name: fd.get('name'), grade: fd.get('grade'), school: fd.get('school'), bio: fd.get('bio') });
      State.profile = await DB.get('/api/profile');
      renderDashboard();
      showToast('Profile updated!', 'success');
    }
  );
}

// Courses
function showAddCourse(existing = null) {
  const e = existing || {};
  openModal(existing ? 'Edit Course' : 'Add Course',
    formInput('name', 'Course Name', 'text', e.name || '', true, 'e.g. Pre-Algebra') +
    formInput('provider', 'Provider', 'text', e.provider || '', false, 'e.g. Khan Academy') +
    formSelect('subject', 'Subject', SUBJECTS, e.subject || 'Math') +
    formSelect('level', 'Level', LEVELS_LIST, e.level || 'Foundation') +
    formInput('url', 'Course URL', 'url', e.url || '', false, 'https://...') +
    formSelect('status', 'Status', ['not_started', 'in_progress', 'completed'], e.status || 'not_started') +
    formInput('progress', 'Progress %', 'number', e.progress || 0, false) +
    formInput('weekly_hours', 'Weekly Hours', 'number', e.weekly_hours || 2, false) +
    formInput('xp_value', 'XP Value', 'number', e.xp_value || 100, false) +
    formTextarea('notes', 'Notes', e.notes || ''),
    async (fd) => {
      const body = {
        name: fd.get('name'), provider: fd.get('provider'), subject: fd.get('subject'),
        level: fd.get('level'), url: fd.get('url'), status: fd.get('status'),
        progress: parseInt(fd.get('progress')) || 0, weekly_hours: parseFloat(fd.get('weekly_hours')) || 1,
        xp_value: parseInt(fd.get('xp_value')) || 100, notes: fd.get('notes'),
      };
      if (existing) {
        await DB.put('/api/courses/' + existing.id, body);
        showToast('Course updated!', 'success');
      } else {
        await DB.post('/api/courses', body);
        showToast('Course added!', 'success');
      }
      State.courses = await DB.get('/api/courses');
      renderCourses();
    }
  );
}

function showEditCourse(id) {
  const c = State.courses.find(x => x.id === id);
  if (c) showAddCourse(c);
}

// Portfolio
function showAddPortfolio(existing = null) {
  const e = existing || {};
  openModal(existing ? 'Edit Portfolio Item' : 'Add Portfolio Item',
    formInput('title', 'Title', 'text', e.title || '', true, 'e.g. Science Fair Project') +
    formSelect('category', 'Category', PORTFOLIO_CATS, e.category || 'Academic Project') +
    formInput('date', 'Date', 'date', e.date || new Date().toISOString().split('T')[0]) +
    formTextarea('description', 'Description', e.description || '', 'What did you do?') +
    formInput('skills', 'Skills Used', 'text', typeof e.skills === 'string' ? e.skills : (e.skills || []).join(', '), false, 'e.g. Python, Teamwork, Research') +
    formInput('outcome', 'Result / Outcome', 'text', e.outcome || '', false, 'e.g. Won 2nd place') +
    formInput('evidence_url', 'Evidence Link', 'url', e.evidence_url || '', false, 'https://github.com/... or Google Drive link') +
    formTextarea('reflection', 'Reflection', e.reflection || '', 'What did you learn from this?', 2) +
    formInput('xp_value', 'XP Value', 'number', e.xp_value || 100),
    async (fd) => {
      const body = {
        title: fd.get('title'), category: fd.get('category'), date: fd.get('date'),
        description: fd.get('description'), skills: fd.get('skills'),
        outcome: fd.get('outcome'), evidence_url: fd.get('evidence_url'),
        reflection: fd.get('reflection'), xp_value: parseInt(fd.get('xp_value')) || 100,
      };
      if (existing) {
        await DB.put('/api/portfolio/' + existing.id, body);
        showToast('Portfolio item updated!', 'success');
      } else {
        await DB.post('/api/portfolio', body);
        showToast('Portfolio item added! +' + (body.xp_value) + ' XP', 'success');
      }
      State.portfolio = await DB.get('/api/portfolio');
      renderPortfolio();
    }
  );
}

function showEditPortfolio(id) {
  const p = State.portfolio.find(x => x.id === id);
  if (p) showAddPortfolio(p);
}

// Tasks
function showAddTask(existing = null) {
  const e = existing || {};
  openModal(existing ? 'Edit Task' : 'Add Task',
    formInput('title', 'Task', 'text', e.title || '', true, 'e.g. Study Chapter 3') +
    formSelect('subject', 'Subject', SUBJECTS, e.subject || 'Math') +
    formInput('due_date', 'Due Date', 'date', e.due_date || '') +
    formInput('estimated_hours', 'Estimated Hours', 'number', e.estimated_hours || 1) +
    formSelect('status', 'Status', ['todo', 'in_progress', 'done'], e.status || 'todo') +
    formInput('xp_value', 'XP', 'number', e.xp_value || 20),
    async (fd) => {
      const body = {
        title: fd.get('title'), subject: fd.get('subject'), due_date: fd.get('due_date'),
        estimated_hours: parseFloat(fd.get('estimated_hours')) || 1,
        status: fd.get('status'), xp_value: parseInt(fd.get('xp_value')) || 20,
        week_start: getWeekStart(),
      };
      if (existing) {
        await DB.put('/api/tasks/' + existing.id, body);
        showToast('Task updated!', 'success');
      } else {
        await DB.post('/api/tasks', body);
        showToast('Task added!', 'success');
      }
      State.tasks = await DB.get('/api/tasks');
      renderPlanner();
    }
  );
}

// Journal
function showAddJournal() {
  openModal('Write Reflection',
    formInput('title', 'Title', 'text', '', true, 'e.g. Week 3 Reflection') +
    formTextarea('learned', '📖 What did I learn?', '', 'Describe something new you learned...') +
    formTextarea('problem_solved', '🔧 What problem did I solve?', '', 'Describe a challenge you overcame...') +
    formTextarea('skill_improved', '📈 What skill improved?', '', 'e.g. My algebra solving speed improved...') +
    formTextarea('next_action', '➡️ What should I do next?', '', 'e.g. Practice 20 more problems...') +
    formInput('tags', 'Tags', 'text', '', false, 'e.g. math, algebra, week3'),
    async (fd) => {
      await DB.post('/api/journal', {
        title: fd.get('title'), learned: fd.get('learned'),
        problem_solved: fd.get('problem_solved'), skill_improved: fd.get('skill_improved'),
        next_action: fd.get('next_action'), tags: fd.get('tags'),
      });
      State.journal = await DB.get('/api/journal');
      showToast('Reflection saved! +XP earned', 'success');
      renderJournal();
    }
  );
}

// University
function showAddUniversity() {
  openModal('Add University Target',
    formInput('name', 'University Name', 'text', '', true) +
    formInput('country', 'Country', 'text', '', false, 'Thailand / Singapore / UK') +
    formInput('faculty', 'Faculty / Major', 'text', '', false, 'e.g. Computer Engineering') +
    formSelect('priority', 'Priority', ['high', 'medium', 'low'], 'medium') +
    formInput('target_year', 'Target Year', 'number', new Date().getFullYear() + 3) +
    formInput('required_exams', 'Required Exams', 'text', '', false, 'e.g. TCAS, IELTS 6.5') +
    formTextarea('portfolio_notes', 'Portfolio Requirements', '', 'What do they look for?') +
    formTextarea('notes', 'Notes', ''),
    async (fd) => {
      await DB.post('/api/universities', {
        name: fd.get('name'), country: fd.get('country'), faculty: fd.get('faculty'),
        priority: fd.get('priority'), target_year: parseInt(fd.get('target_year')) || 2028,
        required_exams: fd.get('required_exams'), portfolio_notes: fd.get('portfolio_notes'),
        notes: fd.get('notes'),
      });
      State.universities = await DB.get('/api/universities');
      showToast('University target added!', 'success');
      renderUniversity();
    }
  );
}

// ─── Export ───────────────────────────────────────────────────────────────────

async function exportData() {
  try {
    if (!DEMO_MODE) {
      window.open(API_BASE + '/api/export', '_blank');
      return;
    }
    const data = {
      exported_at: new Date().toISOString(),
      version: '1.0',
      profile: State.profile,
      courses: State.courses,
      portfolio: State.portfolio,
      tasks: State.tasks,
      journal: State.journal,
      universities: State.universities,
      roadmap: State.roadmap,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `arthy-export-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    showToast('Data exported!', 'success');
  } catch (e) {
    showToast('Export failed: ' + e.message, 'error');
  }
}

// ─── Toast ───────────────────────────────────────────────────────────────────

function showToast(msg, type = 'info') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = `fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full text-sm font-medium shadow-lg z-50 transition-all
    ${type === 'success' ? 'bg-green-600 text-white' : type === 'error' ? 'bg-red-600 text-white' : 'bg-gray-800 text-white'}`;
  toast.classList.remove('opacity-0');
  setTimeout(() => toast.classList.add('opacity-0'), 3000);
}

// ─── Default Roadmap (demo mode) ──────────────────────────────────────────────

function defaultRoadmap() {
  return [
    {id:'r01',subject:'Math',title:'Number Sense & Pre-Algebra',level:'Foundation',description:'Fractions, decimals, %, ratios, integers',status:'active',order_index:1},
    {id:'r02',subject:'Math',title:'Algebra & Equations',level:'Intermediate',description:'Solving equations, graphing, systems',status:'pending',order_index:2},
    {id:'r03',subject:'Math',title:'Statistics & Probability',level:'Intermediate',description:'Data interpretation, mean/median/mode',status:'pending',order_index:3},
    {id:'r04',subject:'Math',title:'Functions & Pre-Calculus',level:'Advanced',description:'Functions, trigonometry, limits',status:'pending',order_index:4},
    {id:'r05',subject:'English',title:'Grammar Foundation',level:'Foundation',description:'Tenses, sentence structure, 1,500+ words',status:'active',order_index:1},
    {id:'r06',subject:'English',title:'Academic Reading',level:'Intermediate',description:'Reading comprehension, inferencing',status:'pending',order_index:2},
    {id:'r07',subject:'English',title:'Academic Writing',level:'Intermediate',description:'Essay structure, argumentative writing',status:'pending',order_index:3},
    {id:'r08',subject:'English',title:'IELTS/SAT Prep',level:'Advanced',description:'Test strategies, score 6.5+ IELTS',status:'pending',order_index:4},
    {id:'r09',subject:'Coding',title:'HTML & CSS Basics',level:'Beginner',description:'Build simple web pages',status:'pending',order_index:1},
    {id:'r10',subject:'Coding',title:'Python Fundamentals',level:'Foundation',description:'Variables, loops, functions',status:'pending',order_index:2},
    {id:'r11',subject:'Coding',title:'Data Structures',level:'Intermediate',description:'Lists, sorting, OOP basics',status:'pending',order_index:3},
    {id:'r12',subject:'Coding',title:'Personal Portfolio Website',level:'Intermediate',description:'Build + deploy a real website',status:'pending',order_index:4},
    {id:'r13',subject:'AI',title:'What is AI & ML',level:'Foundation',description:'Concepts, ethics, real-world applications',status:'pending',order_index:1},
    {id:'r14',subject:'AI',title:'Python for Data Analysis',level:'Intermediate',description:'Pandas, NumPy, Matplotlib',status:'pending',order_index:2},
    {id:'r15',subject:'Science',title:'Physics Foundations',level:'Foundation',description:'Motion, forces, energy',status:'active',order_index:1},
    {id:'r16',subject:'Life Skills',title:'Financial Literacy',level:'Foundation',description:'Budgeting, saving, compound interest',status:'pending',order_index:1},
  ];
}

// ─── Demo Seed ───────────────────────────────────────────────────────────────

function seedDemoData() {
  if (!DEMO_MODE) return;
  if (lsGet('seeded')) return;

  // Seed profile
  lsSet('profile', { id:'arthy', name:'Arthy', grade:'ม.3 / Grade 9', school:'', bio:'กำลังสร้างอนาคต ทีละก้าว 🚀', level:1, total_xp:0, streak_days:0, avatar_color:'#6366f1' });

  // Seed courses
  lsSet('courses', [
    {id:'c01',name:'Pre-Algebra',provider:'Khan Academy',subject:'Math',level:'Foundation',url:'https://www.khanacademy.org/math/pre-algebra',status:'in_progress',progress:15,weekly_hours:5,xp_value:100,notes:''},
    {id:'c02',name:'Algebra I',provider:'Khan Academy',subject:'Math',level:'Intermediate',url:'https://www.khanacademy.org/math/algebra',status:'not_started',progress:0,weekly_hours:4,xp_value:150,notes:''},
    {id:'c03',name:'Statistics & Probability',provider:'Khan Academy',subject:'Math',level:'Intermediate',url:'https://www.khanacademy.org/math/statistics-probability',status:'not_started',progress:0,weekly_hours:3,xp_value:120,notes:''},
    {id:'c04',name:'CS50: Intro to Computer Science',provider:'Harvard / edX',subject:'Coding',level:'Foundation',url:'https://cs50.harvard.edu/x/',status:'not_started',progress:0,weekly_hours:5,xp_value:250,notes:''},
    {id:'c05',name:'Python for Everybody',provider:'Coursera / Univ. of Michigan',subject:'Coding',level:'Beginner',url:'https://www.coursera.org/specializations/python',status:'not_started',progress:0,weekly_hours:4,xp_value:200,notes:''},
    {id:'c06',name:'Responsive Web Design',provider:'freeCodeCamp',subject:'Coding',level:'Beginner',url:'https://www.freecodecamp.org/learn/2022/responsive-web-design/',status:'not_started',progress:0,weekly_hours:3,xp_value:150,notes:''},
    {id:'c07',name:'Elements of AI',provider:'Univ. of Helsinki',subject:'AI',level:'Foundation',url:'https://www.elementsofai.com/',status:'not_started',progress:0,weekly_hours:2,xp_value:150,notes:''},
    {id:'c08',name:'Duolingo English',provider:'Duolingo',subject:'English',level:'Beginner',url:'https://www.duolingo.com/',status:'in_progress',progress:10,weekly_hours:2,xp_value:50,notes:'Daily practice'},
    {id:'c09',name:'Google Digital Marketing',provider:'Google / Coursera',subject:'Digital Skills',level:'Beginner',url:'https://www.coursera.org/professional-certificates/google-digital-marketing-ecommerce',status:'not_started',progress:0,weekly_hours:3,xp_value:150,notes:''},
    {id:'c10',name:'Personal Finance',provider:'Khan Academy',subject:'Life Skills',level:'Foundation',url:'https://www.khanacademy.org/college-careers-more/personal-finance',status:'not_started',progress:0,weekly_hours:2,xp_value:80,notes:''},
  ]);

  // Seed roadmap
  lsSet('roadmap', defaultRoadmap());

  // Seed universities
  lsSet('universities', [
    {id:'u01',name:'จุฬาลงกรณ์มหาวิทยาลัย (CU)',country:'Thailand',faculty:'วิศวกรรมศาสตร์ คอมพิวเตอร์',required_exams:'TCAS GPAX, PAT1 Math, PAT3',portfolio_notes:'โครงงานวิทย์/coding, กิจกรรมนอกห้องเรียน',priority:'high',target_year:2028,notes:'Top choice Thailand'},
    {id:'u02',name:'มหาวิทยาลัยมหิดล (MUIC)',country:'Thailand',faculty:'Information Technology',required_exams:'IELTS 5.5+, MUIC Entrance',portfolio_notes:'Portfolio projects, English essay',priority:'high',target_year:2028,notes:'International program'},
    {id:'u03',name:'National University of Singapore (NUS)',country:'Singapore',faculty:'Computing / Engineering',required_exams:'SAT 1450+, IELTS 6.5+',portfolio_notes:'Research projects, community work',priority:'medium',target_year:2029,notes:'Top Asia — requires exceptional profile'},
  ]);

  lsSet('seeded', true);
}

// ─── Init ────────────────────────────────────────────────────────────────────

async function init() {
  // Seed demo data on first load
  seedDemoData();

  // Load data
  await loadAll();

  // Setup navigation
  document.querySelectorAll('[data-nav]').forEach(el => {
    el.addEventListener('click', () => navigate(el.dataset.nav));
  });

  // Modal close
  document.getElementById('modal-backdrop').addEventListener('click', closeModal);
  document.getElementById('modal-close').addEventListener('click', closeModal);

  // Export button
  document.getElementById('btn-export')?.addEventListener('click', exportData);

  // Navigate to initial section
  navigate('dashboard');
}

window.addEventListener('DOMContentLoaded', init);

// Expose for inline onclick handlers
Object.assign(window, {
  navigate, showEditProfile, showAddCourse, showEditCourse, showAddPortfolio,
  showEditPortfolio, showAddTask, showAddJournal, showAddUniversity,
  quickCourseStatus, showProgressUpdate, deleteCourse, deletePortfolio,
  deleteTask, deleteJournal, deleteUniversity, toggleTask, editTask,
  cycleRoadmapStatus, closeModal, exportData, State,
});

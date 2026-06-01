/**
 * Arthy Learning — Cloudflare Worker API
 * Handles all CRUD operations backed by Cloudflare D1
 *
 * Routes:
 *   GET  /api/profile
 *   PUT  /api/profile
 *   GET  /api/courses
 *   POST /api/courses
 *   PUT  /api/courses/:id
 *   DEL  /api/courses/:id
 *   GET  /api/portfolio
 *   POST /api/portfolio
 *   PUT  /api/portfolio/:id
 *   DEL  /api/portfolio/:id
 *   GET  /api/tasks
 *   POST /api/tasks
 *   PUT  /api/tasks/:id
 *   DEL  /api/tasks/:id
 *   GET  /api/journal
 *   POST /api/journal
 *   DEL  /api/journal/:id
 *   GET  /api/roadmap
 *   PUT  /api/roadmap/:id
 *   GET  /api/universities
 *   POST /api/universities
 *   PUT  /api/universities/:id
 *   DEL  /api/universities/:id
 *   GET  /api/stats
 *   POST /api/xp
 *   POST /api/export
 */

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS },
  });
}

function err(message, status = 400) {
  return json({ error: message }, status);
}

function uid() {
  return crypto.randomUUID().replace(/-/g, '').substring(0, 16);
}

// Write-protection: require ADMIN_SECRET header for mutations
function checkAuth(request, env) {
  if (!env.ADMIN_SECRET) return true; // no secret set → open (dev mode)
  const auth = request.headers.get('Authorization') || '';
  return auth === `Bearer ${env.ADMIN_SECRET}`;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS });
    }

    // Auth check for write operations
    const isWrite = ['POST', 'PUT', 'DELETE'].includes(request.method);
    if (isWrite && !checkAuth(request, env)) {
      return err('Unauthorized', 401);
    }

    try {
      // Profile
      if (path === '/api/profile') {
        if (request.method === 'GET') return handleGetProfile(env);
        if (request.method === 'PUT') return handlePutProfile(request, env);
      }

      // Courses
      if (path === '/api/courses') {
        if (request.method === 'GET') return handleList(env, 'courses', 'ORDER BY subject, created_at');
        if (request.method === 'POST') return handleCreateCourse(request, env);
      }
      const courseMatch = path.match(/^\/api\/courses\/([^/]+)$/);
      if (courseMatch) {
        const id = courseMatch[1];
        if (request.method === 'PUT') return handleUpdateCourse(request, env, id);
        if (request.method === 'DELETE') return handleDelete(env, 'courses', id);
      }

      // Portfolio
      if (path === '/api/portfolio') {
        if (request.method === 'GET') return handleList(env, 'portfolio', 'ORDER BY date DESC, created_at DESC');
        if (request.method === 'POST') return handleCreatePortfolio(request, env);
      }
      const portMatch = path.match(/^\/api\/portfolio\/([^/]+)$/);
      if (portMatch) {
        const id = portMatch[1];
        if (request.method === 'PUT') return handleUpdatePortfolio(request, env, id);
        if (request.method === 'DELETE') return handleDelete(env, 'portfolio', id);
      }

      // Tasks
      if (path === '/api/tasks') {
        if (request.method === 'GET') {
          const week = url.searchParams.get('week');
          const q = week
            ? `WHERE week_start = '${week}' ORDER BY due_date`
            : 'ORDER BY due_date';
          return handleList(env, 'tasks', q);
        }
        if (request.method === 'POST') return handleCreateTask(request, env);
      }
      const taskMatch = path.match(/^\/api\/tasks\/([^/]+)$/);
      if (taskMatch) {
        const id = taskMatch[1];
        if (request.method === 'PUT') return handleUpdateTask(request, env, id);
        if (request.method === 'DELETE') return handleDelete(env, 'tasks', id);
      }

      // Journal
      if (path === '/api/journal') {
        if (request.method === 'GET') return handleList(env, 'journal', 'ORDER BY created_at DESC');
        if (request.method === 'POST') return handleCreateJournal(request, env);
      }
      const journalMatch = path.match(/^\/api\/journal\/([^/]+)$/);
      if (journalMatch) {
        if (request.method === 'DELETE') return handleDelete(env, 'journal', journalMatch[1]);
      }

      // Roadmap
      if (path === '/api/roadmap') {
        if (request.method === 'GET') return handleList(env, 'roadmap_goals', 'ORDER BY subject, order_index');
      }
      const roadmapMatch = path.match(/^\/api\/roadmap\/([^/]+)$/);
      if (roadmapMatch) {
        if (request.method === 'PUT') return handleUpdateRoadmap(request, env, roadmapMatch[1]);
      }

      // Universities
      if (path === '/api/universities') {
        if (request.method === 'GET') return handleList(env, 'universities', 'ORDER BY priority, name');
        if (request.method === 'POST') return handleCreateUniversity(request, env);
      }
      const uniMatch = path.match(/^\/api\/universities\/([^/]+)$/);
      if (uniMatch) {
        const id = uniMatch[1];
        if (request.method === 'PUT') return handleUpdateUniversity(request, env, id);
        if (request.method === 'DELETE') return handleDelete(env, 'universities', id);
      }

      // Stats
      if (path === '/api/stats' && request.method === 'GET') {
        return handleStats(env);
      }

      // XP
      if (path === '/api/xp' && request.method === 'POST') {
        return handleAddXP(request, env);
      }

      // Export
      if (path === '/api/export' && request.method === 'GET') {
        return handleExport(env);
      }

      return err('Not found', 404);
    } catch (e) {
      console.error(e);
      return err('Internal server error: ' + e.message, 500);
    }
  },
};

// ─── Handlers ──────────────────────────────────────────────────────────────

async function handleGetProfile(env) {
  const row = await env.DB.prepare('SELECT * FROM profile WHERE id = ?').bind('arthy').first();
  return json(row || {});
}

async function handlePutProfile(request, env) {
  const body = await request.json();
  const { name, grade, school, bio, avatar_color } = body;
  await env.DB.prepare(
    `INSERT INTO profile (id, name, grade, school, bio, avatar_color, updated_at)
     VALUES ('arthy', ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name, grade = excluded.grade, school = excluded.school,
       bio = excluded.bio, avatar_color = excluded.avatar_color,
       updated_at = datetime('now')`
  ).bind(name || 'Arthy', grade || '', school || '', bio || '', avatar_color || '#6366f1').run();
  return handleGetProfile(env);
}

async function handleList(env, table, orderClause = '') {
  const rows = await env.DB.prepare(`SELECT * FROM ${table} ${orderClause}`).all();
  return json(rows.results || []);
}

async function handleCreateCourse(request, env) {
  const b = await request.json();
  const id = uid();
  await env.DB.prepare(
    `INSERT INTO courses (id, name, provider, subject, level, url, status, progress, notes, weekly_hours, xp_value)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(id, b.name, b.provider || '', b.subject || '', b.level || 'Beginner',
    b.url || '', b.status || 'not_started', b.progress || 0,
    b.notes || '', b.weekly_hours || 1, b.xp_value || 100).run();
  const row = await env.DB.prepare('SELECT * FROM courses WHERE id = ?').bind(id).first();
  return json(row, 201);
}

async function handleUpdateCourse(request, env, id) {
  const b = await request.json();
  await env.DB.prepare(
    `UPDATE courses SET name=?, provider=?, subject=?, level=?, url=?, status=?,
     progress=?, notes=?, weekly_hours=?, xp_value=?, updated_at=datetime('now')
     WHERE id=?`
  ).bind(b.name, b.provider || '', b.subject || '', b.level || 'Beginner',
    b.url || '', b.status || 'not_started', b.progress || 0,
    b.notes || '', b.weekly_hours || 1, b.xp_value || 100, id).run();

  // Award XP if just completed
  if (b.status === 'completed' && b._award_xp) {
    await addXP(env, 'course', id, b.name, b.xp_value || 100);
  }
  const row = await env.DB.prepare('SELECT * FROM courses WHERE id = ?').bind(id).first();
  return json(row);
}

async function handleCreatePortfolio(request, env) {
  const b = await request.json();
  const id = uid();
  await env.DB.prepare(
    `INSERT INTO portfolio (id, title, category, date, description, skills, outcome, evidence_url, reflection, xp_value)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(id, b.title, b.category || '', b.date || '', b.description || '',
    typeof b.skills === 'object' ? JSON.stringify(b.skills) : (b.skills || ''),
    b.outcome || '', b.evidence_url || '', b.reflection || '', b.xp_value || 100).run();
  await addXP(env, 'portfolio', id, b.title, b.xp_value || 100);
  if (b.reflection) await addXP(env, 'portfolio_reflection', id, 'Reflection: ' + b.title, 20);
  const row = await env.DB.prepare('SELECT * FROM portfolio WHERE id = ?').bind(id).first();
  return json(row, 201);
}

async function handleUpdatePortfolio(request, env, id) {
  const b = await request.json();
  await env.DB.prepare(
    `UPDATE portfolio SET title=?, category=?, date=?, description=?, skills=?,
     outcome=?, evidence_url=?, reflection=?, xp_value=?, updated_at=datetime('now')
     WHERE id=?`
  ).bind(b.title, b.category || '', b.date || '', b.description || '',
    typeof b.skills === 'object' ? JSON.stringify(b.skills) : (b.skills || ''),
    b.outcome || '', b.evidence_url || '', b.reflection || '', b.xp_value || 100, id).run();
  const row = await env.DB.prepare('SELECT * FROM portfolio WHERE id = ?').bind(id).first();
  return json(row);
}

async function handleCreateTask(request, env) {
  const b = await request.json();
  const id = uid();
  await env.DB.prepare(
    `INSERT INTO tasks (id, title, subject, due_date, estimated_hours, status, xp_value, week_start)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(id, b.title, b.subject || '', b.due_date || '',
    b.estimated_hours || 1, b.status || 'todo', b.xp_value || 20, b.week_start || '').run();
  const row = await env.DB.prepare('SELECT * FROM tasks WHERE id = ?').bind(id).first();
  return json(row, 201);
}

async function handleUpdateTask(request, env, id) {
  const b = await request.json();
  await env.DB.prepare(
    `UPDATE tasks SET title=?, subject=?, due_date=?, estimated_hours=?, status=?,
     xp_value=?, week_start=?, updated_at=datetime('now') WHERE id=?`
  ).bind(b.title, b.subject || '', b.due_date || '',
    b.estimated_hours || 1, b.status || 'todo', b.xp_value || 20, b.week_start || '', id).run();
  if (b.status === 'done' && b._award_xp) {
    await addXP(env, 'task', id, b.title, b.xp_value || 20);
  }
  const row = await env.DB.prepare('SELECT * FROM tasks WHERE id = ?').bind(id).first();
  return json(row);
}

async function handleCreateJournal(request, env) {
  const b = await request.json();
  const id = uid();
  const xp = 30 + (b.learned ? 10 : 0) + (b.problem_solved ? 10 : 0);
  await env.DB.prepare(
    `INSERT INTO journal (id, title, learned, problem_solved, skill_improved, next_action, tags, xp_earned)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(id, b.title || '', b.learned || '', b.problem_solved || '',
    b.skill_improved || '', b.next_action || '', b.tags || '', xp).run();
  await addXP(env, 'journal', id, b.title || 'Journal Entry', xp);
  const row = await env.DB.prepare('SELECT * FROM journal WHERE id = ?').bind(id).first();
  return json(row, 201);
}

async function handleUpdateRoadmap(request, env, id) {
  const b = await request.json();
  await env.DB.prepare(
    `UPDATE roadmap_goals SET status=? WHERE id=?`
  ).bind(b.status || 'pending', id).run();
  const row = await env.DB.prepare('SELECT * FROM roadmap_goals WHERE id = ?').bind(id).first();
  return json(row);
}

async function handleCreateUniversity(request, env) {
  const b = await request.json();
  const id = uid();
  await env.DB.prepare(
    `INSERT INTO universities (id, name, country, faculty, required_exams, portfolio_notes, priority, target_year, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(id, b.name, b.country || '', b.faculty || '', b.required_exams || '',
    b.portfolio_notes || '', b.priority || 'medium', b.target_year || 2028, b.notes || '').run();
  const row = await env.DB.prepare('SELECT * FROM universities WHERE id = ?').bind(id).first();
  return json(row, 201);
}

async function handleUpdateUniversity(request, env, id) {
  const b = await request.json();
  await env.DB.prepare(
    `UPDATE universities SET name=?, country=?, faculty=?, required_exams=?,
     portfolio_notes=?, priority=?, target_year=?, notes=? WHERE id=?`
  ).bind(b.name, b.country || '', b.faculty || '', b.required_exams || '',
    b.portfolio_notes || '', b.priority || 'medium', b.target_year || 2028,
    b.notes || '', id).run();
  const row = await env.DB.prepare('SELECT * FROM universities WHERE id = ?').bind(id).first();
  return json(row);
}

async function handleDelete(env, table, id) {
  await env.DB.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(id).run();
  return json({ deleted: id });
}

async function handleStats(env) {
  const [profile, courses, portfolio, tasks, journal, xpLog] = await Promise.all([
    env.DB.prepare('SELECT * FROM profile WHERE id = ?').bind('arthy').first(),
    env.DB.prepare('SELECT status, COUNT(*) as count FROM courses GROUP BY status').all(),
    env.DB.prepare('SELECT COUNT(*) as count FROM portfolio').first(),
    env.DB.prepare("SELECT status, COUNT(*) as count FROM tasks WHERE week_start >= date('now', 'weekday 0', '-6 days') GROUP BY status").all(),
    env.DB.prepare('SELECT COUNT(*) as count FROM journal').first(),
    env.DB.prepare("SELECT SUM(xp) as total FROM xp_log WHERE created_at >= date('now', '-7 days')").first(),
  ]);

  const courseStats = {};
  (courses.results || []).forEach(r => { courseStats[r.status] = r.count; });

  return json({
    profile,
    courses: courseStats,
    portfolio_count: portfolio?.count || 0,
    journal_count: journal?.count || 0,
    weekly_xp: xpLog?.total || 0,
    tasks: Object.fromEntries((tasks.results || []).map(r => [r.status, r.count])),
  });
}

async function handleAddXP(request, env) {
  const b = await request.json();
  await addXP(env, b.source_type, b.source_id, b.source_name, b.xp);
  return json({ ok: true });
}

async function addXP(env, sourceType, sourceId, sourceName, xp) {
  const id = uid();
  await env.DB.prepare(
    `INSERT INTO xp_log (id, source_type, source_id, source_name, xp) VALUES (?, ?, ?, ?, ?)`
  ).bind(id, sourceType, sourceId, sourceName, xp).run();
  await env.DB.prepare(
    `UPDATE profile SET total_xp = total_xp + ?, level = CASE
       WHEN total_xp + ? >= 2000 THEN 5
       WHEN total_xp + ? >= 1000 THEN 4
       WHEN total_xp + ? >= 500 THEN 3
       WHEN total_xp + ? >= 200 THEN 2
       ELSE 1 END,
     updated_at = datetime('now') WHERE id = 'arthy'`
  ).bind(xp, xp, xp, xp, xp).run();
}

async function handleExport(env) {
  const [profile, courses, portfolio, tasks, journal, universities, roadmap, xpLog] = await Promise.all([
    env.DB.prepare('SELECT * FROM profile WHERE id = ?').bind('arthy').first(),
    env.DB.prepare('SELECT * FROM courses ORDER BY subject').all(),
    env.DB.prepare('SELECT * FROM portfolio ORDER BY date DESC').all(),
    env.DB.prepare('SELECT * FROM tasks ORDER BY due_date').all(),
    env.DB.prepare('SELECT * FROM journal ORDER BY created_at DESC').all(),
    env.DB.prepare('SELECT * FROM universities').all(),
    env.DB.prepare('SELECT * FROM roadmap_goals ORDER BY subject, order_index').all(),
    env.DB.prepare('SELECT * FROM xp_log ORDER BY created_at DESC LIMIT 200').all(),
  ]);

  const exportData = {
    exported_at: new Date().toISOString(),
    version: '1.0',
    profile,
    courses: courses.results || [],
    portfolio: portfolio.results || [],
    tasks: tasks.results || [],
    journal: journal.results || [],
    universities: universities.results || [],
    roadmap: roadmap.results || [],
    xp_log: xpLog.results || [],
  };

  return new Response(JSON.stringify(exportData, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="arthy-export-${new Date().toISOString().split('T')[0]}.json"`,
      ...CORS,
    },
  });
}

#!/usr/bin/env node
/**
 * Arthy Learning — Link Checker
 * Usage: node scripts/check-links.js
 *
 * Checks all course URLs and reports status.
 * Requires Node.js 18+ (built-in fetch) or node-fetch.
 */

const COURSES = [
  { name: 'Pre-Algebra', url: 'https://www.khanacademy.org/math/pre-algebra', subject: 'Math' },
  { name: 'Algebra I', url: 'https://www.khanacademy.org/math/algebra', subject: 'Math' },
  { name: 'Statistics & Probability', url: 'https://www.khanacademy.org/math/statistics-probability', subject: 'Math' },
  { name: 'CS50: Intro to Computer Science', url: 'https://cs50.harvard.edu/x/', subject: 'Coding' },
  { name: 'Python for Everybody', url: 'https://www.coursera.org/specializations/python', subject: 'Coding' },
  { name: 'Responsive Web Design (freeCodeCamp)', url: 'https://www.freecodecamp.org/learn/2022/responsive-web-design/', subject: 'Coding' },
  { name: 'JavaScript Algorithms (freeCodeCamp)', url: 'https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures/', subject: 'Coding' },
  { name: 'Elements of AI', url: 'https://www.elementsofai.com/', subject: 'AI' },
  { name: 'Google Digital Marketing', url: 'https://www.coursera.org/professional-certificates/google-digital-marketing-ecommerce', subject: 'Digital Skills' },
  { name: 'Duolingo English', url: 'https://www.duolingo.com/', subject: 'English' },
  { name: 'Writing & Communication (Coursera)', url: 'https://www.coursera.org/learn/writing-english-university', subject: 'English' },
  { name: 'MIT OCW — Algorithms 6.006', url: 'https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/', subject: 'Coding' },
  { name: 'MIT OCW — Math for CS', url: 'https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-fall-2010/', subject: 'Math' },
  { name: 'Personal Finance (Khan Academy)', url: 'https://www.khanacademy.org/college-careers-more/personal-finance', subject: 'Life Skills' },
  { name: 'Brilliant — Math Foundations', url: 'https://brilliant.org/', subject: 'Math' },
];

const TIMEOUT_MS = 10000;

async function checkUrl(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (ArthyLinkChecker/1.0)' },
    });
    clearTimeout(timer);
    const finalUrl = res.url || url;
    const redirected = finalUrl !== url;
    let result = 'OK';
    if (res.status >= 400) result = 'BROKEN';
    else if (redirected) result = 'REDIRECT';
    return { status: res.status, finalUrl, redirected, result };
  } catch (e) {
    clearTimeout(timer);
    if (e.name === 'AbortError') return { status: 0, finalUrl: url, redirected: false, result: 'TIMEOUT' };
    return { status: 0, finalUrl: url, redirected: false, result: 'ERROR: ' + e.message };
  }
}

const PAD = 45;
const STATUS_ICONS = { OK: '✅', REDIRECT: '↪️ ', BROKEN: '❌', TIMEOUT: '⏱️ ' };

async function main() {
  console.log('\n📋 Arthy Learning — Link Checker Report');
  console.log('═'.repeat(80));
  console.log(`${'Course'.padEnd(PAD)} ${'Status'.padEnd(10)} ${'HTTP'.padEnd(6)} Notes`);
  console.log('─'.repeat(80));

  const results = [];
  for (const course of COURSES) {
    process.stdout.write(`  Checking: ${course.name.substring(0, 40)}...`);
    const r = await checkUrl(course.url);
    results.push({ ...course, ...r });
    const icon = STATUS_ICONS[r.result.split(':')[0]] || '❓';
    const note = r.redirected ? `→ ${r.finalUrl.substring(0, 40)}` : '';
    process.stdout.write('\r');
    console.log(`${icon} ${course.name.padEnd(PAD)} ${r.result.padEnd(10)} ${String(r.status).padEnd(6)} ${note}`);
    // Small delay to avoid rate limiting
    await new Promise(r => setTimeout(r, 300));
  }

  console.log('─'.repeat(80));
  const ok = results.filter(r => r.result === 'OK' || r.result === 'REDIRECT').length;
  const broken = results.filter(r => r.result === 'BROKEN' || r.result.startsWith('ERROR') || r.result === 'TIMEOUT').length;
  console.log(`\nSummary: ${ok} OK / ${COURSES.length - ok - broken} Redirects / ${broken} Issues`);

  if (broken > 0) {
    console.log('\n⚠️  Issues found — review or replace these links:');
    results.filter(r => !['OK','REDIRECT'].includes(r.result)).forEach(r => {
      console.log(`   ${r.name}: ${r.url} → ${r.result}`);
    });
  }

  console.log('\nCheck complete.\n');
}

main().catch(console.error);

const fs = require('fs');
const path = require('path');

const routes = new Set([
  '/app', '/blog', '/about', '/contact', '/privacy-policy', '/terms-of-service', '/embed', '/editor', '/templates',
  '/college-schedule-maker', '/school-schedule-maker', '/timetable-maker', '/block-schedule-maker',
  '/weekly-schedule-maker', '/class-schedule-template', '/nursing-school-schedule-maker',
  '/teacher-schedule-maker', '/homeschool-schedule-maker', '/work-and-class-schedule-maker',
  '/study-schedule-maker', '/pcc-class-schedule', '/uf-class-schedule',
  '/es', '/tl', '/ja', '/fr', '/de', '/pt', '/ko', '/it',
  '/es/app', '/tl/app', '/ja/app', '/fr/app', '/de/app', '/pt/app', '/ko/app', '/it/app',
  '/blog/ab-block-schedule-explained', '/blog/mwf-vs-tth-classes-guide',
  '/blog/how-to-add-class-schedule-to-google-calendar', '/blog/how-many-credits-per-semester',
  '/blog/engineering-majors-guide-to-conflict-free-timetables', '/blog/first-semester-freshman-schedule-guide',
  '/blog/how-to-make-an-exam-study-timetable', '/blog/how-to-optimize-college-schedule',
  '/blog/how-to-read-course-catalog-and-crn', '/blog/how-student-feedback-shapes-free-class-schedule-maker',
  '/blog/pcc-schedule-of-classes-crn-guide', '/blog/nursing-school-schedule-clinical-rotations',
  '/blog/how-to-make-a-timetable-for-school-and-college'
]);

function walk(dir) {
  let out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (/\.(astro|md|tsx)$/.test(e.name)) out.push(p);
  }
  return out;
}

let changed = 0;
for (const file of walk('src')) {
  let text = fs.readFileSync(file, 'utf8');
  const orig = text;
  text = text.replace(/(\bhref=["']|\bhref=\{`|\]\()(https:\/\/freeclassschedule\.com)?(\/[a-z0-9\/-]+)([#?"'`\)])/gi, (full, pre, domain, p, post) => {
    if (routes.has(p)) {
      return pre + (domain || '') + p + '/' + post;
    }
    return full;
  });
  if (text !== orig) {
    fs.writeFileSync(file, text, 'utf8');
    changed++;
    console.log('Updated:', file);
  }
}
console.log('Total source files updated:', changed);

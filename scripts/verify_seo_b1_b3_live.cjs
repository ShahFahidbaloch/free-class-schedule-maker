const puppeteer = require('puppeteer-core');

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const LIVE_URL = 'https://freeclassschedule.com';

async function checkPage(page, path) {
  const url = `${LIVE_URL}${path}`;
  const res = await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
  const status = res.status();
  await page.evaluate(async () => {
    for (const img of Array.from(document.querySelectorAll('img'))) {
      img.scrollIntoView({ block: 'center' });
      await new Promise(r => setTimeout(r, 150));
    }
    window.scrollTo(0, 0);
  });
  await new Promise(r => setTimeout(r, 800));

  const brokenImgs = await page.evaluate(async () => {
    const imgs = Array.from(document.querySelectorAll('img'));
    const broken = [];
    for (const i of imgs) {
      if (!i.complete || i.naturalWidth === 0) {
        try {
          const r = await fetch(i.src);
          if (!r.ok) broken.push(`${i.src} (${r.status})`);
        } catch {
          broken.push(i.src);
        }
      }
    }
    return broken;
  });
  const data = await page.evaluate(() => {
    const title = document.title;
    const desc = document.querySelector('meta[name="description"]')?.getAttribute('content') || '';
    const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '';
    const robots = document.querySelector('meta[name="robots"]')?.getAttribute('content') || '';
    const h1 = document.querySelector('h1')?.innerText?.trim() || '';
    const bodyText = document.body.innerText;
    const wordCount = bodyText.trim().split(/\s+/).length;
    const tables = document.querySelectorAll('table').length;
    const links = Array.from(document.querySelectorAll('a[href]')).map(a => a.getAttribute('href'));
    return { title, desc, canonical, robots, h1, wordCount, tables, links, bodyText };
  });
  data.brokenImgs = brokenImgs;

  if (status !== 200) throw new Error(`${url} returned status ${status}`);
  if (data.robots.includes('noindex')) throw new Error(`${url} has noindex: ${data.robots}`);
  if (data.brokenImgs.length > 0) throw new Error(`${url} has broken images: ${JSON.stringify(data.brokenImgs)}`);
  if (data.canonical !== url) throw new Error(`${url} canonical mismatch: got ${data.canonical}`);

  return { url, status, ...data };
}

async function run() {
  const browser = await puppeteer.launch({ executablePath: EDGE_PATH, headless: true });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });

    // S1
    const s1 = await checkPage(page, '/pcc-class-schedule/');
    if (!s1.title.includes('PCC Class Schedule & Schedule of Classes Guide')) throw new Error(`S1 title mismatch: ${s1.title}`);
    if (!s1.bodyText.includes('How to read a PCC schedule of classes')) throw new Error('S1 missing How to read section');
    if (s1.tables < 2) throw new Error('S1 missing example table');
    console.log('✅ S1 LIVE PASS:', s1.url, '| Title:', s1.title);

    // S2
    const s2 = await checkPage(page, '/blog/how-to-read-course-catalog-and-crn/');
    if (!s2.bodyText.includes('Course Reference Number for one specific section')) throw new Error('S2 missing quick-answer box');
    if (s2.tables < 2) throw new Error('S2 missing example table');
    if (!s2.bodyText.includes('Common CRN')) throw new Error('S2 missing common mistakes');
    console.log('✅ S2 LIVE PASS:', s2.url, '| Title:', s2.title);

    // S3
    const s3 = await checkPage(page, '/uf-class-schedule/');
    if (!s3.title.includes('UF Class Schedule & ONE.UF Planner')) throw new Error(`S3 title mismatch: ${s3.title}`);
    if (!s3.bodyText.includes('4-Step UF Planning Checklist')) throw new Error('S3 missing checklist');
    console.log('✅ S3 LIVE PASS:', s3.url, '| Title:', s3.title);

    // S4
    const s4 = await checkPage(page, '/timetable-maker/');
    const lower4 = s4.bodyText.toLowerCase();
    if (!lower4.includes('timetable maker') || !lower4.includes('time table maker')) throw new Error('S4 missing timetable/time table maker');
    if (s4.tables < 2) throw new Error('S4 missing both school & college tables');
    console.log('✅ S4 LIVE PASS:', s4.url, '| Title:', s4.title);

    // S5
    const s5 = await checkPage(page, '/blog/mwf-vs-tth-classes-guide/');
    if (!s5.title.includes('MWF vs TTh Classes: Which College Schedule Is Better?')) throw new Error(`S5 title mismatch: ${s5.title}`);
    if (!s5.bodyText.includes('Choose MWF if') || !s5.bodyText.includes('Choose TTh if')) throw new Error('S5 missing Choose MWF/TTh bullets');
    console.log('✅ S5 LIVE PASS:', s5.url, '| Title:', s5.title);

    // S6
    const s6Nursing = await checkPage(page, '/nursing-school-schedule-maker/');
    if (!s6Nursing.bodyText.includes('clinical rotations') || !s6Nursing.bodyText.includes('Nursing Student')) {
      throw new Error('S6 nursing first screen missing clinical/preset copy');
    }
    const home = await checkPage(page, '/');
    const college = await checkPage(page, '/college-schedule-maker/');
    const school = await checkPage(page, '/school-schedule-maker/');
    const credits = await checkPage(page, '/blog/how-many-credits-per-semester/');
    const nursingSources = [home, college, s4, credits].filter(p => p.links.some(l => l.includes('/nursing-school-schedule-maker/'))).length;
    if (nursingSources < 4) throw new Error(`S6 nursing linked from only ${nursingSources} of 4 checked pages`);
    if (!school.links.some(l => l.includes('/teacher-schedule-maker/')) || !school.links.some(l => l.includes('/homeschool-schedule-maker/'))) {
      throw new Error('S6 school page missing teacher/homeschool links');
    }
    console.log('✅ S6 LIVE PASS: nursing linked on', nursingSources, '+ pages; teacher/homeschool links live.');

    // B1, B2, B3 + /blog/ index + sitemap
    const b1 = await checkPage(page, '/blog/pcc-schedule-of-classes-crn-guide/');
    const b2 = await checkPage(page, '/blog/nursing-school-schedule-clinical-rotations/');
    const b3 = await checkPage(page, '/blog/how-to-make-a-timetable-for-school-and-college/');
    for (const b of [b1, b2, b3]) {
      if (!b.bodyText.includes('Shah Fahid')) throw new Error(`${b.url} missing Shah Fahid byline`);
      if (!b.bodyText.includes('Frequently Asked Questions')) throw new Error(`${b.url} missing FAQ`);
      console.log('✅ BLOG LIVE PASS:', b.url, '| Words:', b.wordCount, '| Title:', b.title);
    }

    const blogIdx = await checkPage(page, '/blog/');
    if (!blogIdx.links.some(l => l.includes('/blog/pcc-schedule-of-classes-crn-guide/')) ||
        !blogIdx.links.some(l => l.includes('/blog/nursing-school-schedule-clinical-rotations/')) ||
        !blogIdx.links.some(l => l.includes('/blog/how-to-make-a-timetable-for-school-and-college/'))) {
      throw new Error('/blog/ index missing one or more new B1-B3 posts');
    }
    console.log('✅ /blog/ INDEX LIVE PASS: B1, B2, B3 listed with canonical trailing-slash links.');

    // Check sitemap live
    const smRes = await page.goto(`${LIVE_URL}/sitemap-0.xml`, { waitUntil: 'networkidle2' });
    const smText = await smRes.text();
    for (const slug of [
      '/blog/pcc-schedule-of-classes-crn-guide/',
      '/blog/nursing-school-schedule-clinical-rotations/',
      '/blog/how-to-make-a-timetable-for-school-and-college/'
    ]) {
      if (!smText.includes(`${LIVE_URL}${slug}`)) throw new Error(`Live sitemap missing ${slug}`);
    }
    console.log('✅ LIVE SITEMAP PASS: B1-B3 present with https + trailing slash.');

    // Language homepages regression
    for (const lang of ['/ja/', '/es/', '/it/', '/fr/', '/pt/', '/ko/']) {
      await checkPage(page, lang);
    }
    console.log('✅ LANGUAGE HOMEPAGES LIVE PASS: /ja/, /es/, /it/, /fr/, /pt/, /ko/ all 200 OK with exact canonicals & 0 broken images.');

    console.log('\nALL S1-S7 & B1-B3 LIVE CHECKS PASSED!');
  } finally {
    await browser.close();
  }
}

run().catch(err => {
  console.error('SEO LIVE VERIFICATION FAILED:', err);
  process.exit(1);
});

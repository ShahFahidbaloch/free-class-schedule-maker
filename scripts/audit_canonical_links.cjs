const fs = require('fs');
const path = require('path');

function walk(dir) {
  let out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

const files = walk('dist');
const issues = [];
const fileSkip = /\.(png|svg|ico|xml|txt|webmanifest|css|js|jpg|jpeg|webp|pdf|ics)$/i;

for (const f of files) {
  const html = fs.readFileSync(f, 'utf8');
  const rel = path.relative('dist', f);

  if (/http:\/\/(www\.)?freeclassschedule\.com/i.test(html)) {
    issues.push({ file: rel, type: 'http://', sample: html.match(/http:\/\/(www\.)?freeclassschedule\.com[^"'\s<]*/i)?.[0] });
  }
  if (/https:\/\/www\.freeclassschedule\.com/i.test(html)) {
    issues.push({ file: rel, type: 'www', sample: html.match(/https:\/\/www\.freeclassschedule\.com[^"'\s<]*/i)?.[0] });
  }

  const hrefRe = /<a\b[^>]*\bhref=["']([^"']+)["']/gi;
  let m;
  while ((m = hrefRe.exec(html)) !== null) {
    let href = m[1].split('#')[0].split('?')[0];
    if (!href) continue;
    if (href.startsWith('mailto:') || href.startsWith('tel:')) continue;
    if (/^https?:\/\//i.test(href) && !href.startsWith('https://freeclassschedule.com')) continue;
    if (href.startsWith('https://freeclassschedule.com')) href = href.slice('https://freeclassschedule.com'.length) || '/';
    if (!href.startsWith('/')) continue;
    if (href === '/' || fileSkip.test(href)) continue;
    if (!href.endsWith('/')) {
      issues.push({ file: rel, type: 'no-trailing-slash', href: m[1] });
    }
  }
}

const sitemapPath = fs.existsSync('dist/sitemap-0.xml') ? 'dist/sitemap-0.xml' : null;
const sitemapUrls = sitemapPath
  ? (fs.readFileSync(sitemapPath, 'utf8').match(/<loc>([^<]+)<\/loc>/g) || []).map(s => s.replace(/<\/?loc>/g, ''))
  : [];
const badSitemap = sitemapUrls.filter(u => !u.startsWith('https://freeclassschedule.com/') || (!u.endsWith('/') && u !== 'https://freeclassschedule.com'));

const uniqueHrefs = [...new Set(issues.filter(i => i.type === 'no-trailing-slash').map(i => i.href))];
console.log('Total HTML files:', files.length);
console.log('Total issues:', issues.length);
console.log('Unique non-trailing-slash hrefs:', JSON.stringify(uniqueHrefs, null, 2));
console.log('Other issues (http/www):', JSON.stringify(issues.filter(i => i.type !== 'no-trailing-slash'), null, 2));
console.log('Sitemap URLs:', sitemapUrls.length, 'Bad sitemap URLs:', badSitemap);

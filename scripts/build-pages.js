const fs = require('fs');
const path = require('path');
const { applySeo } = require('./seo-fragments');
const { applySiteHeader, pages: headerPages } = require('./apply-site-header');

const root = __dirname.replace(/[\\/]scripts$/, '') || path.join(__dirname, '..');
const out = path.join(root, 'public');

const files = [
  'index.html',
  'admin.html',
  'learn.html',
  'media.html',
  'simulator.html',
  'css/simulator.css',
  'js/simulator.js',
  'media-data.js',
  'config.js',
  'faq.json',
  'privacy.html',
  'terms.html',
  '404.html',
  'robots.txt',
  'sitemap.xml',
  '_headers',
  '_redirects',
  'og-image.png',
  'favicon.ico',
  'favicon-32.png',
  'apple-touch-icon.png',
  'logo-web.png',
  'logo.png',
  '.nojekyll',
  'README.md'
];

// 검색 소유확인 HTML 파일(google....html, naver....html)은 저장소 루트에 두고
// 위 목록에 파일명을 추가해야 public/ 으로 복사되어 https://savecolor.org/파일명 으로 열립니다.

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.mkdirSync(path.join(out, 'data'), { recursive: true });

for (const file of files) {
  const src = path.join(root, file);
  if (fs.existsSync(src)) {
    const dest = path.join(out, file);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

const dataDir = path.join(root, 'data');
if (fs.existsSync(dataDir)) {
  for (const name of fs.readdirSync(dataDir)) {
    if (name.endsWith('.json')) {
      fs.copyFileSync(path.join(dataDir, name), path.join(out, 'data', name));
    }
  }
}

for (const page of headerPages) {
  const pagePath = path.join(out, page);
  if (!fs.existsSync(pagePath)) continue;
  const html = fs.readFileSync(pagePath, 'utf8');
  const withHeader = applySiteHeader(html);
  fs.writeFileSync(pagePath, page === 'index.html' ? applySeo(withHeader, root) : withHeader);
}

console.log('Built static assets into public/');

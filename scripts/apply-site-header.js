const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
// simulator.html 은 PR #5가 만든 뒤에 마커를 넣고 이 목록으로 다시 채운다.
const pages = ['index.html', 'learn.html', 'media.html', 'privacy.html', 'terms.html', '404.html', 'simulator.html'];

function headerBlock() {
  const partial = fs.readFileSync(path.join(root, 'partials', 'site-header.html'), 'utf8').trim();
  return `<!-- site-header:start -->\n${partial}\n<!-- site-header:end -->`;
}

function applySiteHeader(html) {
  if (!html.includes('<!-- site-header:start -->')) return html;
  return html.replace(/<!-- site-header:start -->[\s\S]*?<!-- site-header:end -->/, headerBlock());
}

function applyToFile(filePath) {
  const html = fs.readFileSync(filePath, 'utf8');
  const next = applySiteHeader(html);
  if (next !== html) fs.writeFileSync(filePath, next);
  return next !== html;
}

if (require.main === module) {
  pages.forEach((page) => {
    const filePath = path.join(root, page);
    if (!fs.existsSync(filePath)) return;
    const changed = applyToFile(filePath);
    console.log(`${changed ? 'updated' : 'unchanged'} ${page}`);
  });
}

module.exports = { applySiteHeader, pages };

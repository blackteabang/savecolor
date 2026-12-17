const fs = require('fs');
const path = require('path');

const SITE = 'https://savecolor.org';
const PAGE_TITLE = '다름색 | 색각이상·적록색약·색맹·색약 서명';
const DESCRIPTION = '색각이상(색맹·색약)과 적록색약·적록색맹을 가진 약 150만 명의 색각이상자가 지도, 채용, 일상에서 겪는 장벽을 허물기 위한 다름색 설립 서명입니다.';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function loadFaq(root) {
  const items = JSON.parse(fs.readFileSync(path.join(root, 'faq.json'), 'utf8'));
  if (!Array.isArray(items)) return [];
  return items.filter((item) => item && item.question && item.answer);
}

function faqCategories(items) {
  const cats = [];
  items.forEach((item) => {
    const cat = String(item.category || '').trim();
    if (cat && !cats.includes(cat)) cats.push(cat);
  });
  return ['전체', ...cats].slice(0, 10);
}

function faqCatsHtml(items) {
  return faqCategories(items).map((cat) => {
    const active = cat === '전체';
    return `                <button type="button" class="faq-cat${active ? ' is-active' : ''}" data-faq-cat="${escapeHtml(cat)}" role="tab" aria-selected="${active ? 'true' : 'false'}">${escapeHtml(cat)}</button>`;
  }).join('\n');
}

function normalizeSources(sources) {
  if (!Array.isArray(sources)) return [];
  const out = [];
  for (const source of sources) {
    if (!source || typeof source !== 'object') continue;
    const url = String(source.url || '');
    const title = String(source.title || '').trim();
    if (!/^https?:\/\//i.test(url) || !title) continue;
    out.push({ title, url });
  }
  return out;
}

function faqSourcesHtml(sources) {
  const list = normalizeSources(sources);
  if (!list.length) return '';
  const links = list.map((source) =>
    `<a href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.title)}</a>`
  ).join('<span aria-hidden="true"> · </span>');
  return `\n                        <p class="faq-sources"><span class="faq-sources-label">출처</span> ${links}</p>`;
}

function faqChevronHtml() {
  return '<span class="faq-chevron" aria-hidden="true"><svg viewBox="0 0 20 20" width="20" height="20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z" clip-rule="evenodd"/></svg></span>';
}

function faqListHtml(items) {
  if (!items.length) {
    return '                <p class="faq-empty col-span-full text-center text-gray-500 py-8 text-sm">등록된 질문이 없습니다.</p>';
  }
  return items.map((item) => `                <details class="faq-item rounded-2xl border-0 bg-[#F8FAFC]">
                    <summary aria-expanded="false">
                        <span class="faq-q" aria-hidden="true">Q</span>
                        <span class="faq-question">${escapeHtml(item.question)}</span>
                        ${faqChevronHtml()}
                    </summary>
                    <div class="faq-answer-wrap">
                        <p class="faq-answer whitespace-pre-line">${escapeHtml(item.answer)}</p>${faqSourcesHtml(item.sources)}
                    </div>
                </details>`).join('\n');
}

function jsonLdScript(items) {
  const graph = [
    {
      '@type': 'Organization',
      '@id': `${SITE}/#organization`,
      name: '다름색',
      alternateName: ['다름색 비영리기관 설립 준비위원회'],
      url: `${SITE}/`,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE}/apple-touch-icon.png`,
        width: 180,
        height: 180
      },
      image: `${SITE}/og-image.png`,
      email: 'diffredgreen@gmail.com',
      description: '색각이상(색맹·색약, 적록색약·적록색맹) 당사자의 정보 접근성과 기회 평등을 위해 설립을 준비 중인 비영리 캠페인 다름색.',
      slogan: '모두가 같은 색을 보지는 않지만, 같은 기회를 누리는 세상',
      areaServed: { '@type': 'Country', name: '대한민국' },
      knowsLanguage: 'ko'
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE}/#website`,
      url: `${SITE}/`,
      name: '다름색',
      alternateName: 'savecolor.org',
      inLanguage: 'ko',
      description: DESCRIPTION,
      publisher: { '@id': `${SITE}/#organization` }
    },
    {
      '@type': 'WebPage',
      '@id': `${SITE}/#webpage`,
      url: `${SITE}/`,
      name: PAGE_TITLE,
      description: DESCRIPTION,
      inLanguage: 'ko',
      isPartOf: { '@id': `${SITE}/#website` },
      about: { '@id': `${SITE}/#organization` },
      primaryImageOfPage: {
        '@type': 'ImageObject',
        url: `${SITE}/og-image.png`,
        width: 1200,
        height: 630
      }
    },
    {
      '@type': 'FAQPage',
      '@id': `${SITE}/#faq`,
      url: `${SITE}/#faq`,
      inLanguage: 'ko',
      isPartOf: { '@id': `${SITE}/#webpage` },
      mainEntity: items.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer
        }
      }))
    }
  ];
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2)
    .replace(/</g, '\\u003c');
  return `<script type="application/ld+json" id="seo-jsonld">\n${json}\n    </script>`;
}

function applySeo(html, root) {
  const items = loadFaq(root);
  let out = html.replace(
    /<script type="application\/ld\+json" id="seo-jsonld">[\s\S]*?<\/script>/,
    jsonLdScript(items)
  );
  out = out.replace(
    /<!-- seo-faq-cats:start -->[\s\S]*?<!-- seo-faq-cats:end -->/,
    `<!-- seo-faq-cats:start -->\n${faqCatsHtml(items)}\n            <!-- seo-faq-cats:end -->`
  );
  out = out.replace(
    /<!-- seo-faq:start -->[\s\S]*?<!-- seo-faq:end -->/,
    `<!-- seo-faq:start -->\n${faqListHtml(items)}\n            <!-- seo-faq:end -->`
  );
  return out;
}

module.exports = { applySeo, DESCRIPTION };

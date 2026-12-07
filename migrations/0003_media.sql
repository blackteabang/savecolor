-- Media (press / video / etc) managed from the admin page.
-- featured = 1 → shown on the home page. Everything is listed on /media.

CREATE TABLE IF NOT EXISTS media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL DEFAULT 'article',
  outlet TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL UNIQUE,
  image TEXT NOT NULL DEFAULT '',
  reporter TEXT NOT NULL DEFAULT '',
  published_at TEXT NOT NULL,
  featured INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_media_published ON media(published_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_media_featured ON media(featured);

INSERT OR IGNORE INTO media (type, outlet, title, summary, url, image, reporter, published_at, featured) VALUES
(
  'article',
  '주간경향',
  '어떻게 보이시나요?…색약에겐 보입니다',
  '입시·채용에서 검사 결과 하나로 색각이상자를 배제하는 현실과, 그 속에서 자신을 탓하며 살아온 당사자들의 이야기. 색각이상 인식 개선을 위해 다름색을 만든 방성진 씨의 사연도 함께 소개합니다.',
  'https://weekly.khan.co.kr/article/202612070600011',
  'https://img.khan.co.kr/weekly/2026/12/07/news-p.v1.20261202.b3cd9220c6704bbf80192cfdca50e2e7_P1.png',
  '문광호 기자',
  '2026-12-07',
  1
),
(
  'article',
  '주간경향',
  '110년 된 일본군 색각검사표, 지금도 취업 당락 가른다',
  '직종마다 필요한 색 구분 능력이 다른데도 이시하라 검사표 하나로 진학·취업이 갈리는 현실을 법령 전수조사와 해외 사례로 짚고, 실효성 있는 색각 기준의 필요성을 다룹니다.',
  'https://weekly.khan.co.kr/article/202612070600021',
  'https://img.khan.co.kr/weekly/2026/12/07/news-p.v1.20261202.b446c6c7f0de406abfded491041fb409_P1.png',
  '문광호 기자',
  '2026-12-07',
  1
);

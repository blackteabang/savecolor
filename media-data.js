// 미디어(언론 보도·영상 등) 데이터.
//
// 운영 중에는 관리자 > "미디어 관리"에서 등록/수정/삭제하고 `/api/media` 로 불러옵니다.
// 아래 MEDIA_ITEMS 는 API 를 쓸 수 없을 때(정적 호스팅, 로컬 Express 등)만 쓰는 대체 데이터입니다.
//
// type: 'article'(기사) | 'video'(영상) | 'etc'(기타)
// featured: true 이면 메인 화면 "언론 보도" 섹션에 노출, 모든 항목은 /media.html 에 노출
window.MEDIA_ITEMS = [
    {
        id: 'khan-weekly-202612070600011',
        type: 'article',
        outlet: '주간경향',
        date: '2026-12-07',
        title: '어떻게 보이시나요?…색약에겐 보입니다',
        summary: '입시·채용에서 검사 결과 하나로 색각이상자를 배제하는 현실과, 그 속에서 자신을 탓하며 살아온 당사자들의 이야기. 색각이상 인식 개선을 위해 다름색을 만든 방성진 씨의 사연도 함께 소개합니다.',
        url: 'https://weekly.khan.co.kr/article/202612070600011',
        image: 'https://img.khan.co.kr/weekly/2026/12/07/news-p.v1.20261202.b3cd9220c6704bbf80192cfdca50e2e7_P1.png',
        reporter: '문광호 기자',
        featured: true
    },
    {
        id: 'khan-weekly-202612070600021',
        type: 'article',
        outlet: '주간경향',
        date: '2026-12-07',
        title: '110년 된 일본군 색각검사표, 지금도 취업 당락 가른다',
        summary: '직종마다 필요한 색 구분 능력이 다른데도 이시하라 검사표 하나로 진학·취업이 갈리는 현실을 법령 전수조사와 해외 사례로 짚고, 실효성 있는 색각 기준의 필요성을 다룹니다.',
        url: 'https://weekly.khan.co.kr/article/202612070600021',
        image: 'https://img.khan.co.kr/weekly/2026/12/07/news-p.v1.20261202.b446c6c7f0de406abfded491041fb409_P1.png',
        reporter: '문광호 기자',
        featured: true
    }
];

window.MEDIA_TYPE_LABELS = {
    article: '기사',
    video: '영상',
    etc: '기타'
};

// 미디어 목록 불러오기: API 우선, 실패하면 MEDIA_ITEMS 로 대체.
// (API 가 빈 배열을 돌려주면 "등록된 미디어 없음"으로 보고 그대로 비워 둡니다.)
window.loadMediaItems = async function loadMediaItems() {
    const fallback = () => (window.MEDIA_ITEMS || []).slice();
    const base = (typeof window.API_BASE === 'string' ? window.API_BASE : '').replace(/\/$/, '');
    // API 서버가 없는 GitHub Pages 에서는 바로 대체 데이터 사용
    if (!base && /github\.io$/.test(location.hostname)) return fallback();

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
        const res = await fetch(`${base}/api/media`, { cache: 'no-store', signal: controller.signal });
        if (!res.ok) return fallback();
        const data = await res.json();
        return Array.isArray(data) ? data : fallback();
    } catch (error) {
        return fallback();
    } finally {
        clearTimeout(timer);
    }
};

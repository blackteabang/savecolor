// 미디어(언론 보도·영상 등) 목록입니다.
// 새 항목은 배열 맨 앞에 추가하면 메인 화면과 /media.html 에 자동 반영됩니다.
//
// type: 'article'(기사) | 'video'(영상) | 'etc'(기타)
// featured: true 이면 메인 화면 "언론 보도" 섹션에 노출 (최신순 최대 3건)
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

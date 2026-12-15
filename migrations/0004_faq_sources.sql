-- FAQ sources and the corrected answer for the blue/yellow item.
-- Safe to re-run. Updates matching rows only. Does not delete FAQ rows or touch signatures.
-- Apply on remote D1 after deploy:
--   npx wrangler d1 execute savecolor --remote --file=./migrations/0004_faq_sources.sql

UPDATE faq
SET answer = '네. 파란색과 노란색을 구분하기 어려운 제3색각이상(청색약·청색맹, 청황 계열)이 있습니다. 선천성 색각이상은 대부분 적록 계열(제1·제2색각이상)이고, 선천성 제3색각이상은 상염색체 유전으로 전체 인구의 0.005% 이하입니다. 이와 달리 후천성 색각이상은 대부분 청황 계열(제3색각이상)입니다. 청색 계열 색각이상 자체가 대부분 후천성이라는 뜻이 아니라, 후천성 색각이상 가운데 청황 유형이 많다는 뜻입니다.',
    sources = '[{"title":"질병관리청 국가건강정보포털 ‘색각이상(색맹)’","url":"https://health.kdca.go.kr/healthinfo/biz/health/gnrlzHealthInfo/gnrlzHealthInfo/gnrlzHealthInfoView.do?cntnts_sn=1469"}]'
WHERE instr(answer, '후천성인 경우가 대부분') > 0;

UPDATE faq
SET sources = '[{"title":"질병관리청 국가건강정보포털 ‘색각이상(색맹)’","url":"https://health.kdca.go.kr/healthinfo/biz/health/gnrlzHealthInfo/gnrlzHealthInfo/gnrlzHealthInfoView.do?cntnts_sn=1469"},{"title":"미국 국립안연구소(NEI) 색각이상 안내","url":"https://www.nei.nih.gov/learn-about-eye-health/eye-conditions-and-diseases/color-blindness"}]'
WHERE question = '색각이상(색맹 또는 색약)이란 무엇이며 얼마나 흔한가요?'
  AND (sources IS NULL OR trim(sources) = '' OR sources = '[]');

UPDATE faq
SET sources = '[{"title":"질병관리청 국가건강정보포털 ‘색각이상(색맹)’","url":"https://health.kdca.go.kr/healthinfo/biz/health/gnrlzHealthInfo/gnrlzHealthInfo/gnrlzHealthInfoView.do?cntnts_sn=1469"},{"title":"미국 국립안연구소(NEI) 색각이상 안내","url":"https://www.nei.nih.gov/learn-about-eye-health/eye-conditions-and-diseases/color-blindness"}]'
WHERE question = '색각이상이 여성보다 남성에게 더 많이 발생하는 이유는 무엇인가요?'
  AND (sources IS NULL OR trim(sources) = '' OR sources = '[]');

UPDATE faq
SET sources = '[{"title":"질병관리청 국가건강정보포털 ‘색각이상(색맹)’","url":"https://health.kdca.go.kr/healthinfo/biz/health/gnrlzHealthInfo/gnrlzHealthInfo/gnrlzHealthInfoView.do?cntnts_sn=1469"},{"title":"미국 국립안연구소(NEI) 색각이상 안내","url":"https://www.nei.nih.gov/learn-about-eye-health/eye-conditions-and-diseases/color-blindness"},{"title":"일본 컬러유니버설디자인기구(CUDO) 호칭 제안","url":"https://cudo.jp/?page_id=84"}]'
WHERE question = '적록색약은 구체적으로 어떤 유형으로 나뉘며 어떤 특징을 보이나요?'
  AND (sources IS NULL OR trim(sources) = '' OR sources = '[]');

UPDATE faq
SET sources = '[{"title":"질병관리청 국가건강정보포털 ‘색각이상(색맹)’","url":"https://health.kdca.go.kr/healthinfo/biz/health/gnrlzHealthInfo/gnrlzHealthInfo/gnrlzHealthInfoView.do?cntnts_sn=1469"}]'
WHERE question = '파란색과 노란색을 잘 구분하지 못하는 황청색각이상도 존재하나요?'
  AND (sources IS NULL OR trim(sources) = '' OR sources = '[]');

UPDATE faq
SET sources = '[{"title":"질병관리청 국가건강정보포털 ‘색각이상(색맹)’","url":"https://health.kdca.go.kr/healthinfo/biz/health/gnrlzHealthInfo/gnrlzHealthInfo/gnrlzHealthInfoView.do?cntnts_sn=1469"},{"title":"미국 국립안연구소(NEI) 색각이상 안내","url":"https://www.nei.nih.gov/learn-about-eye-health/eye-conditions-and-diseases/color-blindness"}]'
WHERE question = '색을 아예 보지 못하고 흑백으로만 세상을 인지하는 경우도 있나요?'
  AND (sources IS NULL OR trim(sources) = '' OR sources = '[]');

UPDATE faq
SET sources = '[{"title":"질병관리청 국가건강정보포털 ‘색각이상(색맹)’","url":"https://health.kdca.go.kr/healthinfo/biz/health/gnrlzHealthInfo/gnrlzHealthInfo/gnrlzHealthInfoView.do?cntnts_sn=1469"},{"title":"색각검사 비교 논문(Austin Journal of Ophthalmology & Visual Sciences)","url":"https://austinpublishinggroup.com/ophthalmology-visual-sciences/fulltext/jovs-v5-id1036.php"}]'
WHERE question = '내가 색각이상인지 진단할 수 있는 검사 방법에는 무엇이 있나요?'
  AND (sources IS NULL OR trim(sources) = '' OR sources = '[]');

UPDATE faq
SET sources = '[{"title":"질병관리청 국가건강정보포털 ‘색각이상(색맹)’","url":"https://health.kdca.go.kr/healthinfo/biz/health/gnrlzHealthInfo/gnrlzHealthInfo/gnrlzHealthInfoView.do?cntnts_sn=1469"},{"title":"미국 국립안연구소(NEI) 색각이상 안내","url":"https://www.nei.nih.gov/learn-about-eye-health/eye-conditions-and-diseases/color-blindness"}]'
WHERE question = '색각이상을 의학적으로 치료하거나 완치할 수 있는 방법이 있나요?'
  AND (sources IS NULL OR trim(sources) = '' OR sources = '[]');

UPDATE faq
SET sources = '[{"title":"W3C WCAG 2.1 성공 기준 1.4.1 색만으로 정보를 전달하지 않기(Use of Color)","url":"https://www.w3.org/WAI/WCAG21/Understanding/use-of-color.html"}]'
WHERE question = '모바일 앱이나 웹사이트를 설계할 때 색각이상자를 배려하려면 어떻게 디자인해야 하나요?'
  AND (sources IS NULL OR trim(sources) = '' OR sources = '[]');

UPDATE faq
SET sources = '[{"title":"영국 Colour Blind Awareness 일상 속 색각이상 안내(Living with Colour Vision Deficiency)","url":"https://www.colourblindawareness.org/colour-blindness/living-with-colour-vision-deficiency/"}]'
WHERE question = '스마트폰 지도나 내비게이션 앱에서 색각이상자가 느끼는 대표적인 불편함은 무엇인가요?'
  AND (sources IS NULL OR trim(sources) = '' OR sources = '[]');

UPDATE faq
SET sources = '[{"title":"질병관리청 국가건강정보포털 ‘색각이상(색맹)’","url":"https://health.kdca.go.kr/healthinfo/biz/health/gnrlzHealthInfo/gnrlzHealthInfo/gnrlzHealthInfoView.do?cntnts_sn=1469"}]'
WHERE question = '초고령화 사회로 진입함에 따라 고령층을 위한 색채 유니버설 디자인도 필요한가요?'
  AND (sources IS NULL OR trim(sources) = '' OR sources = '[]');

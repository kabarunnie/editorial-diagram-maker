# 도식 한 장 만들기

AI머니(@aisuwang) · 깃허브 체험 도구 · MIT

**바로 열기:** https://kabarunnie.github.io/editorial-diagram-maker/ (설치·가입·결제 없음)

항목만 한 줄씩 적으면 **단계 흐름·타임라인·피라미드·사분면** 도식을 브라우저 안에서 바로 그려 주는 정적 페이지입니다. 깃허브에서 화제인 **[diagram-design](https://github.com/cathrynlavery/diagram-design)**(cathrynlavery/diagram-design, MIT License)이 README에 밝힌 디자인 규칙을 설치 없이 체험해 보도록 만들었습니다. 원작 코드를 가져오지 않은 별도 구현이며, diagram-design 개발자와 관계없는 개인 제작물입니다.

## 쓰는 법

1. 링크를 열고 도식 종류를 고릅니다(단계 흐름·타임라인·피라미드·사분면).
2. 한 줄에 하나씩 적습니다. 가장 중요한 줄 앞에 `*`(2개까지). 「이름 / 설명」으로 설명 줄을 붙입니다. 사분면은 「이름 | 가로 0~10 | 세로 0~10」.
3. 결과 아래 **규칙 점검표**(강조 1~2개·항목 수·그림자 없음·선 1px·좌표 4의 배수·모서리 반경·이름 길이)를 봅니다.
4. PNG(2배)·SVG·HTML 한 파일로 저장하거나, 같은 규칙을 담은 프롬프트를 복사해 챗GPT·제미나이·클로드에 붙여 넣습니다.

## 원작 규칙과 이 페이지

| 원작 README 「The design system」 | 이 페이지 |
|---|---|
| 강조색 하나, 초점 1~2개 | `*` 붙인 항목만 강조색(코랄·세이지·더스티 블루·오커 중 하나) |
| 1px 가는 선, 그림자 없음, 모서리 반경 10px 이하 | 모든 선 1px, 반경 8px, 그림자·그라데이션 없음 |
| 모든 좌표·크기·간격은 4의 배수 | 그린 뒤 SVG 좌표를 세어 점검표에 표시 |
| 가장 좋은 수정은 대개 지우기 | 종류별 최대 항목 수(6·7·5·8)를 넘으면 「고치기」 |

원작은 AI 에이전트가 내용을 읽고 54종 중 종류와 배치를 정하며, 브랜드 색·글꼴도 맞춥니다. 이 페이지는 AI 없이 정해진 4종 배치에 규칙만 적용합니다.

## 원작을 내 컴퓨터에서 (공식 README 기준)

```bash
npx skills add cathrynlavery/diagram-design        # Cursor·Claude Code·Codex 등 에이전트 (Node.js 필요)
# Claude Code 플러그인
/plugin marketplace add cathrynlavery/diagram-design
/plugin install diagram-design@diagram-design
# 설치 없이 예시 갤러리만
git clone https://github.com/cathrynlavery/diagram-design.git
# → skills/diagram-design/assets/index.html 을 브라우저로 열기
```

## 개인정보

- 적은 내용은 브라우저 메모리에서만 씁니다. 업로드·저장·쿠키 없음.
- 페이지가 불러오는 파일은 `index.html`, `kit.js`뿐입니다. 테스트로 확인합니다.

## 개발

```bash
npm test   # Node 18+ 내장 테스트, 의존성 없음
```

`kit.js` 순수 로직(파싱·배치·SVG·규칙 점검·프롬프트) · `index.html` 화면 · `test/kit.test.js`

## 원작·라이선스

- 원작: https://github.com/cathrynlavery/diagram-design — MIT License, Copyright (c) 2025 Cathryn Lavery
- 이 저장소: MIT License (LICENSE)

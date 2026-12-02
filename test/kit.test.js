const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const K = require('../kit.js');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const all = (t, opts = {}) => { const s = K.SAMPLES[t]; const d = K.layout(t, K.parse(s.text, t), { title: s.title, axes: s.axes, ...opts }); return { d, svg: K.toSVG(d) }; };

test('파싱: * 강조, 「이름 / 설명」, 빈 줄·# 줄 무시', () => {
  const it = K.parse('  *검색 노출 / 제목·첫 문단\n\n# 메모\n글쓰기', 'steps');
  assert.deepStrictEqual(it, [{ accent: true, label: '검색 노출', sub: '제목·첫 문단' }, { accent: false, label: '글쓰기' }]);
});

test('파싱: 사분면 「이름 | 가로 | 세로」, 0~10으로 자르고 숫자 아니면 5', () => {
  const it = K.parse('*A | 12 | -3\nB | x | 7', 'quadrant');
  assert.deepStrictEqual(it, [{ accent: true, label: 'A', x: 10, y: 0 }, { accent: false, label: 'B', x: 5, y: 7 }]);
});

test('4종 예시 모두: 좌표 전부 4의 배수, 선 1px, 반경 10 이하, 그림자 없음 → 점검 전부 통과', () => {
  for (const t of Object.keys(K.TYPES)) for (const a of Object.keys(K.ACCENTS)) {
    const { d, svg } = all(t, { accent: a });
    const g = K.gridStats(svg);
    assert.ok(g.total > 40, t + ' 좌표 수');
    assert.strictEqual(g.bad, 0, t + ' 4배수 아님');
    for (const c of K.check(d, svg)) assert.strictEqual(c.level, 'ok', `${t}/${a} ${c.id}: ${c.msg}`);
    assert.ok(!/filter|Gradient|shadow|opacity/i.test(svg), t);
  }
});

test('강조색: * 붙은 항목만 강조색, 나머지는 잉크', () => {
  const { d, svg } = all('steps', { accent: 'blue' });
  const rects = [...svg.matchAll(/<rect x="\d+" y="128"[^>]*stroke="([^"]+)"/g)].map(m => m[1]);
  assert.strictEqual(rects.length, 5);
  assert.deepStrictEqual(rects.map(c => c === K.ACCENTS.blue.c), d.items.map(i => i.accent));
});

test('점검: 강조 0개는 확인, 3개는 고치기 / 항목 초과는 고치기', () => {
  const mk = (txt, t = 'steps') => { const d = K.layout(t, K.parse(txt, t), {}); return Object.fromEntries(K.check(d, K.toSVG(d)).map(c => [c.id, c.level])); };
  assert.strictEqual(mk('a\nb\nc').accent, 'warn');
  assert.strictEqual(mk('*a\n*b\n*c').accent, 'fail');
  assert.strictEqual(mk('*a\nb\nc\nd\ne\nf\ng').count, 'fail');
  assert.strictEqual(mk('*a\nb').count, 'ok');
});

test('점검기 자체: 4배수 아닌 좌표·굵은 선·그림자를 잡아냄', () => {
  const { d } = all('steps');
  const bad = '<svg><rect x="13" y="8" width="40" height="40" rx="12" stroke-width="2"/><filter id="f"/></svg>';
  const r = Object.fromEntries(K.check(d, bad).map(c => [c.id, c.level]));
  assert.strictEqual(r.grid, 'fail'); assert.strictEqual(r.hairline, 'fail'); assert.strictEqual(r.shadow, 'fail'); assert.strictEqual(r.radius, 'fail');
});

test('글자 넣기: <script>·따옴표가 SVG에서 이스케이프됨', () => {
  const d = K.layout('steps', K.parse('*<script>alert(1)</script>\n"a" & \'b\'', 'steps'), { title: '<b>x</b>' });
  const svg = K.toSVG(d);
  assert.ok(!svg.includes('<script>') && !svg.includes('<b>'));
  assert.ok(svg.includes('&lt;script&gt;') || svg.includes('&lt;scri'));
  assert.ok(svg.includes('&amp;'));
});

test('줄 나눔: 칸 폭을 넘지 않고 최대 2줄, 넘치면 …', () => {
  const ls = K.wrap('아주아주아주 긴 이름이 들어가는 단계 하나 더 둘 셋 넷 다섯', 17, 120, 2);
  assert.ok(ls.length <= 2);
  for (const l of ls) assert.ok(K.textWidth(l, 17) <= 120, l);
  assert.ok(ls[1].endsWith('…'));
});

test('단계 흐름: 상자가 겹치지 않고 화면 안, 화살표 n-1개', () => {
  for (let n = 2; n <= 6; n++) {
    const txt = Array.from({ length: n }, (_, i) => (i === 0 ? '*' : '') + '단계' + i).join('\n');
    const d = K.layout('steps', K.parse(txt, 'steps'), {});
    const rects = d.els.filter(e => e.t === 'rect');
    assert.strictEqual(rects.length, n);
    for (let i = 1; i < n; i++) assert.ok(rects[i].x >= rects[i - 1].x + rects[i - 1].w + 32);
    assert.ok(rects[0].x >= K.M && rects[n - 1].x + rects[n - 1].w <= K.W - K.M);
    assert.strictEqual(d.els.filter(e => e.t === 'arrow').length, n - 1);
  }
});

test('사분면: 가로 10·세로 10 점은 오른쪽 위, 0·0은 왼쪽 아래 (틀 안)', () => {
  const d = K.layout('quadrant', K.parse('a | 10 | 10\nb | 0 | 0', 'quadrant'), {});
  const [a, b] = d.els.filter(e => e.t === 'circle');
  const box = d.els.find(e => e.t === 'rect');
  assert.ok(a.cx > b.cx && a.cy < b.cy);
  for (const p of [a, b]) assert.ok(p.cx > box.x && p.cx < box.x + box.w && p.cy > box.y && p.cy < box.y + box.h);
});

test('프롬프트: 항목·강조·규칙(1px·4의 배수·그림자 없음)과 자기 점검을 담음', () => {
  const s = K.SAMPLES.steps; const p = K.promptFor('steps', K.parse(s.text, 'steps'), { title: s.title, accent: 'sage' });
  for (const w of ['단계 흐름', s.title, '검색 노출', '← 강조', '1px', '4의 배수', '그림자', K.ACCENTS.sage.c, '스스로 점검']) assert.ok(p.includes(w), w);
});

test('HTML 한 파일: 외부 파일 없이 SVG를 품음', () => {
  const { svg } = all('pyramid');
  const h = K.toHTML(svg, '제목');
  assert.ok(h.startsWith('<!doctype html>') && h.includes('<svg') && !/<script|<link|src=/.test(h));
});

test('페이지: 외부로 보내는 코드·외부 리소스 없음 (스크립트는 kit.js 하나)', () => {
  const html = read('index.html'), js = read('kit.js');
  for (const src of [html, js]) assert.ok(!/fetch\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|document\.cookie|navigator\.geolocation/.test(src));
  const srcs = [...html.matchAll(/<(script|img|link|iframe)[^>]+(src|href)="([^"]+)"/g)].map(m => m[3]);
  assert.deepStrictEqual(srcs, ['data:,', 'kit.js']);
  assert.ok(!/@import|url\(http/.test(html));
});

test('표기: 원작 이름·MIT·개인 제작물 고지 있음, 금지어 없음', () => {
  const html = read('index.html'), readme = read('README.md'), lic = read('LICENSE');
  for (const s of [html, readme]) { assert.ok(s.includes('cathrynlavery/diagram-design')); assert.ok(/MIT/.test(s)); assert.ok(s.includes('관계없는 개인 제작물')); }
  assert.ok(lic.startsWith('MIT License'));
  for (const s of [html, readme, read('kit.js'), lic, read('package.json')]) for (const w of ['파른', 'Kyunghwan', 'Sohn', '1위']) assert.ok(!s.includes(w), w);
});

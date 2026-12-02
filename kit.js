/* 도식 한 장 만들기 — 순수 로직 (브라우저·Node 공용, 외부 요청 없음)
   규칙 출처: cathrynlavery/diagram-design (MIT) README 「The design system」 — 강조색 1개·초점 1~2개,
   1px 가는 선, 그림자 없음, 모서리 반경 10px 이하, 모든 좌표·크기·간격은 4의 배수. 코드는 가져오지 않은 별도 구현. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.K = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const W = 960, M = 48;
  const PAPER = '#FFFBF6', INK = '#1A1917', MUTED = '#6A6158', HAIR = '#B9A894';
  const ACCENTS = {
    coral: { name: '코랄', c: '#C9644C', tint: '#F6E1DA' },
    sage: { name: '세이지', c: '#5E7A64', tint: '#E1E8DF' },
    blue: { name: '더스티 블루', c: '#56728C', tint: '#DEE5EC' },
    ochre: { name: '오커', c: '#A87A2A', tint: '#F2E6CC' },
  };
  const TYPES = {
    steps: { name: '단계 흐름', min: 2, max: 6 },
    timeline: { name: '타임라인', min: 2, max: 7 },
    pyramid: { name: '피라미드', min: 2, max: 5 },
    quadrant: { name: '사분면', min: 1, max: 8 },
  };
  const SANS = "Pretendard, 'Apple SD Gothic Neo', 'Noto Sans KR', 'Malgun Gothic', sans-serif";
  const SERIF = "'Noto Serif KR', 'Nanum Myeongjo', AppleMyungjo, serif";
  const MONO = "ui-monospace, Menlo, Consolas, monospace";

  const snap = v => Math.round(v / 4) * 4;
  const floor4 = v => Math.floor(v / 4) * 4;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  // 글자 폭 어림(px): 한글·한자 1.0em, 영문 대문자 0.66, 그 밖 0.56, 공백 0.3
  function textWidth(s, fs) {
    let w = 0;
    for (const ch of String(s)) {
      if (/[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7AF\u4E00-\u9FFF\u3000-\u303F]/.test(ch)) w += 1.0;
      else if (ch === ' ') w += 0.3;
      else if (/[A-Z0-9]/.test(ch)) w += 0.66;
      else w += 0.56;
    }
    return w * fs;
  }
  // 최대 폭 안에서 줄 나눔(띄어쓰기 우선, 안 되면 글자 단위), 최대 lines줄, 넘치면 …
  function wrap(s, fs, maxW, lines = 2) {
    const words = String(s).trim().split(/\s+/).filter(Boolean);
    const out = []; let cur = '';
    const push = () => { if (cur) out.push(cur); cur = ''; };
    for (const wd of words) {
      const t = cur ? cur + ' ' + wd : wd;
      if (textWidth(t, fs) <= maxW) { cur = t; continue; }
      push();
      if (textWidth(wd, fs) <= maxW) { cur = wd; continue; }
      let piece = '';
      for (const ch of wd) { if (textWidth(piece + ch, fs) > maxW) { out.push(piece); piece = ch; } else piece += ch; }
      cur = piece;
    }
    push();
    if (out.length > lines) { const keep = out.slice(0, lines); let last = keep[lines - 1]; while (last.length > 1 && textWidth(last + '…', fs) > maxW) last = last.slice(0, -1); keep[lines - 1] = last + '…'; return keep; }
    return out;
  }

  // 한 줄 = 항목. 맨 앞 * = 강조. 「이름 / 설명」 = 설명 줄. 사분면은 「이름 | 가로 1~10 | 세로 1~10」
  function parse(text, type) {
    const items = [];
    for (let raw of String(text || '').split(/\r?\n/)) {
      raw = raw.trim(); if (!raw || raw.startsWith('#')) continue;
      let accent = false;
      if (raw.startsWith('*')) { accent = true; raw = raw.replace(/^\*+\s*/, ''); }
      const it = { accent };
      if (type === 'quadrant') {
        const p = raw.split('|').map(s => s.trim());
        it.label = p[0] || '';
        const num = v => { const n = parseFloat(v); return isFinite(n) ? Math.min(10, Math.max(0, n)) : 5; };
        it.x = num(p[1]); it.y = num(p[2]);
      } else {
        const i = raw.indexOf(' / ');
        if (i >= 0) { it.label = raw.slice(0, i).trim(); it.sub = raw.slice(i + 3).trim(); } else it.label = raw;
      }
      if (it.label) items.push(it);
    }
    return items;
  }

  function header(els, title) {
    if (title) els.push({ t: 'text', x: M, y: 56, s: title, fs: 28, font: 'serif', fill: INK });
    els.push({ t: 'line', x1: M, y1: 76, x2: W - M, y2: 76, stroke: HAIR });
  }

  function layoutSteps(items, title, ac) {
    const els = []; header(els, title);
    const n = items.length, gap = 40, y = 128, h = 112;
    const bw = floor4((W - 2 * M - gap * (n - 1)) / n);
    const total = bw * n + gap * (n - 1); let x = snap(M + (W - 2 * M - total) / 2);
    items.forEach((it, i) => {
      const a = it.accent;
      els.push({ t: 'text', x: x, y: y - 12, s: String(i + 1).padStart(2, '0'), fs: 12, font: 'mono', fill: a ? ac.c : MUTED });
      els.push({ t: 'rect', x, y, w: bw, h, rx: 8, fill: a ? ac.tint : PAPER, stroke: a ? ac.c : INK });
      const ls = wrap(it.label, 17, bw - 24, 2);
      const sub = it.sub ? wrap(it.sub, 12, bw - 24, 2) : [];
      const blockH = ls.length * 24 + (sub.length ? 8 + sub.length * 16 : 0);
      let ty = snap(y + (h - blockH) / 2 + 16);
      for (const l of ls) { els.push({ t: 'text', x: x + 12, y: ty, s: l, fs: 17, font: 'sans', weight: 700, fill: INK }); ty += 24; }
      ty += 4;
      for (const l of sub) { els.push({ t: 'text', x: x + 12, y: ty, s: l, fs: 12, font: 'mono', fill: MUTED }); ty += 16; }
      if (i < n - 1) els.push({ t: 'arrow', x1: x + bw + 8, y1: y + h / 2, x2: x + bw + gap - 8, y2: y + h / 2, stroke: items[i + 1].accent ? ac.c : INK });
      x += bw + gap;
    });
    return { w: W, h: y + h + 56, els };
  }

  function layoutTimeline(items, title, ac) {
    const els = []; header(els, title);
    const n = items.length, ay = 232;
    els.push({ t: 'line', x1: M, y1: ay, x2: W - M, y2: ay, stroke: INK });
    const step = floor4((W - 2 * M - 64) / Math.max(1, n - 1));
    const span = step * (n - 1); const x0 = snap(M + (W - 2 * M - span) / 2);
    const colW = Math.min(200, step + 40);
    items.forEach((it, i) => {
      const x = x0 + i * step, up = i % 2 === 0, a = it.accent;
      els.push({ t: 'line', x1: x, y1: up ? ay - 32 : ay, x2: x, y2: up ? ay : ay + 32, stroke: HAIR });
      els.push({ t: 'circle', cx: x, cy: ay, r: a ? 8 : 4, fill: a ? ac.c : PAPER, stroke: a ? ac.c : INK });
      const date = it.sub ? it.label : '', name = it.sub ? it.sub : it.label;
      const ls = wrap(name, 16, colW - 8, 2);
      const lines = (date ? 1 : 0) + ls.length;
      let ty = up ? ay - 44 - (lines - 1) * 22 : ay + 60;
      const anchor = i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle';
      if (date) { els.push({ t: 'text', x, y: snap(ty), s: date, fs: 12, font: 'mono', fill: a ? ac.c : MUTED, anchor }); ty += 22; }
      for (const l of ls) { els.push({ t: 'text', x, y: snap(ty), s: l, fs: 16, font: 'sans', weight: 700, fill: INK, anchor }); ty += 22; }
    });
    return { w: W, h: 380, els };
  }

  function layoutPyramid(items, title, ac) {
    const els = []; header(els, title);
    const n = items.length, lh = 64, gap = 8, top = 112, cx = W / 2;
    const wTop = 240, wBot = 720;
    items.forEach((it, i) => {
      const y = top + i * (lh + gap);
      const w1 = floor4(wTop + (wBot - wTop) * (i / n)), w2 = floor4(wTop + (wBot - wTop) * ((i + 1) / n));
      const pts = [[cx - w1 / 2, y], [cx + w1 / 2, y], [cx + w2 / 2, y + lh], [cx - w2 / 2, y + lh]].map(p => p.map(snap));
      const a = it.accent;
      els.push({ t: 'poly', pts, fill: a ? ac.tint : PAPER, stroke: a ? ac.c : INK });
      const label = wrap(it.label, 17, w1 - 24, 1)[0];
      els.push({ t: 'text', x: cx, y: y + 32 + (it.sub ? -4 : 4), s: label, fs: 17, font: 'sans', weight: 700, fill: INK, anchor: 'middle' });
      if (it.sub) els.push({ t: 'text', x: cx, y: y + 48, s: wrap(it.sub, 12, w1 - 24, 1)[0], fs: 12, font: 'mono', fill: MUTED, anchor: 'middle' });
    });
    return { w: W, h: top + n * (lh + gap) + 40, els };
  }

  function layoutQuadrant(items, title, ac, axes) {
    const els = []; header(els, title);
    const x0 = 216, y0 = 128, S = 528;
    els.push({ t: 'rect', x: x0, y: y0, w: S, h: S, rx: 0, fill: PAPER, stroke: INK });
    els.push({ t: 'line', x1: x0 + S / 2, y1: y0, x2: x0 + S / 2, y2: y0 + S, stroke: HAIR });
    els.push({ t: 'line', x1: x0, y1: y0 + S / 2, x2: x0 + S, y2: y0 + S / 2, stroke: HAIR });
    const ax = axes || {};
    els.push({ t: 'text', x: x0 + S, y: y0 + S + 32, s: (ax.x || '가로') + ' →', fs: 13, font: 'mono', fill: MUTED, anchor: 'end' });
    els.push({ t: 'text', x: x0, y: y0 - 16, s: '↑ ' + (ax.y || '세로'), fs: 13, font: 'mono', fill: MUTED });
    for (const it of items) {
      const px = snap(x0 + 16 + (S - 32) * it.x / 10), py = snap(y0 + S - 16 - (S - 32) * it.y / 10), a = it.accent;
      els.push({ t: 'circle', cx: px, cy: py, r: a ? 8 : 4, fill: a ? ac.c : INK, stroke: a ? ac.c : INK });
      const right = px < x0 + S - 230;
      els.push({ t: 'text', x: right ? px + 16 : px - 16, y: py + 4, s: wrap(it.label, 15, 220, 1)[0], fs: 15, font: 'sans', weight: a ? 700 : 500, fill: INK, anchor: right ? 'start' : 'end' });
    }
    return { w: W, h: y0 + S + 64, els };
  }

  function layout(type, items, opts = {}) {
    const ac = ACCENTS[opts.accent] || ACCENTS.coral;
    const f = { steps: layoutSteps, timeline: layoutTimeline, pyramid: layoutPyramid, quadrant: layoutQuadrant }[type];
    if (!f) throw new Error('unknown type ' + type);
    const d = f(items, opts.title || '', ac, opts.axes);
    d.type = type; d.accent = ac; d.items = items; return d;
  }

  const FONT = { sans: SANS, serif: SERIF, mono: MONO };
  function toSVG(d) {
    const o = [];
    o.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${d.w}" height="${d.h}" viewBox="0 0 ${d.w} ${d.h}" role="img" aria-label="${esc(d.items.map(i => i.label).join(', '))}">`);
    const mk = (id, c) => `<marker id="${id}" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0 L8 4 L0 8" fill="none" stroke="${c}" stroke-width="1"/></marker>`;
    o.push(`<defs>${mk('ah', INK)}${mk('ah2', d.accent.c)}</defs>`);
    o.push(`<rect x="0" y="0" width="${d.w}" height="${d.h}" fill="${PAPER}"/>`);
    for (const e of d.els) {
      if (e.t === 'rect') o.push(`<rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" rx="${e.rx}" fill="${e.fill}" stroke="${e.stroke}" stroke-width="1"/>`);
      else if (e.t === 'line') o.push(`<line x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}" stroke="${e.stroke}" stroke-width="1"/>`);
      else if (e.t === 'arrow') o.push(`<line x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}" stroke="${e.stroke}" stroke-width="1" marker-end="url(#${e.stroke === INK ? 'ah' : 'ah2'})"/>`);
      else if (e.t === 'circle') o.push(`<circle cx="${e.cx}" cy="${e.cy}" r="${e.r}" fill="${e.fill}" stroke="${e.stroke}" stroke-width="1"/>`);
      else if (e.t === 'poly') o.push(`<polygon points="${e.pts.map(p => p.join(',')).join(' ')}" fill="${e.fill}" stroke="${e.stroke}" stroke-width="1"/>`);
      else if (e.t === 'text') o.push(`<text x="${e.x}" y="${e.y}" font-family="${esc(FONT[e.font])}" font-size="${e.fs}"${e.weight ? ` font-weight="${e.weight}"` : ''}${e.anchor && e.anchor !== 'start' ? ` text-anchor="${e.anchor}"` : ''} fill="${e.fill}">${esc(e.s)}</text>`);
    }
    o.push('</svg>');
    return o.join('\n');
  }

  // 규칙 점검: 결과 SVG 문자열과 항목을 직접 검사
  function check(d, svg) {
    const r = [];
    const nA = d.items.filter(i => i.accent).length, T = TYPES[d.type];
    r.push({ id: 'accent', name: '강조는 1~2개', ok: nA >= 1 && nA <= 2, level: nA > 2 ? 'fail' : nA === 0 ? 'warn' : 'ok',
      msg: nA === 0 ? '강조가 없어요. 가장 중요한 줄 앞에 * 를 붙여 보세요' : nA > 2 ? `강조가 ${nA}개예요. 2개 이하로 줄이면 눈이 먼저 갈 곳이 생겨요` : `강조 ${nA}개` });
    const n = d.items.length;
    r.push({ id: 'count', name: `항목은 ${T.max}개 이하`, ok: n >= T.min && n <= T.max, level: n > T.max ? 'fail' : n < T.min ? 'warn' : 'ok',
      msg: n > T.max ? `${n}개예요. 덜 중요한 것부터 지워 보세요(원작: 가장 좋은 수정은 대개 지우기)` : n < T.min ? `${T.min}개 이상 넣어 주세요` : `${n}개` });
    const fx = /<filter|Gradient|drop-shadow|box-shadow|opacity/i.test(svg);
    r.push({ id: 'shadow', name: '그림자·그라데이션 없음', ok: !fx, level: fx ? 'fail' : 'ok', msg: fx ? '그림자나 그라데이션이 있어요' : '없음' });
    const sw = [...svg.matchAll(/stroke-width="([\d.]+)"/g)].map(m => +m[1]);
    const thin = sw.every(v => v === 1);
    r.push({ id: 'hairline', name: '선 굵기 1px', ok: thin, level: thin ? 'ok' : 'fail', msg: thin ? `선 ${sw.length}개 모두 1px` : '1px가 아닌 선이 있어요' });
    const g = gridStats(svg);
    r.push({ id: 'grid', name: '좌표는 모두 4의 배수', ok: g.bad === 0, level: g.bad ? 'fail' : 'ok', msg: `${g.total}개 중 ${g.total - g.bad}개` });
    const rx = [...svg.matchAll(/ rx="([\d.]+)"/g)].map(m => +m[1]);
    const rok = rx.every(v => v <= 10);
    r.push({ id: 'radius', name: '모서리 반경 10px 이하', ok: rok, level: rok ? 'ok' : 'fail', msg: rok ? '통과' : '10px 넘는 모서리가 있어요' });
    const long = d.items.filter(i => [...i.label].length > 16);
    r.push({ id: 'label', name: '이름은 16자 이하', ok: !long.length, level: long.length ? 'warn' : 'ok', msg: long.length ? `긴 이름 ${long.length}개: 설명은 「이름 / 설명」으로 나눠 보세요` : '통과' });
    return r;
  }
  function gridStats(svg) {
    let total = 0, bad = 0;
    const svgBody = svg.replace(/<defs>[\s\S]*?<\/defs>/, '');
    for (const m of svgBody.matchAll(/ (x|y|x1|y1|x2|y2|cx|cy|r|width|height|rx)="(-?[\d.]+)"/g)) { total++; if (+m[2] % 4 !== 0) bad++; }
    for (const m of svgBody.matchAll(/points="([^"]+)"/g)) for (const v of m[1].split(/[ ,]/)) { total++; if (+v % 4 !== 0) bad++; }
    return { total, bad };
  }

  function promptFor(type, items, opts = {}) {
    const T = TYPES[type], ac = ACCENTS[opts.accent] || ACCENTS.coral;
    const lines = items.map((it, i) => `${i + 1}. ${it.label}${it.sub ? ' — ' + it.sub : ''}${type === 'quadrant' ? ` (가로 ${it.x}, 세로 ${it.y})` : ''}${it.accent ? '  ← 강조' : ''}`);
    return [
      `아래 내용으로 「${T.name}」 도식을 HTML 파일 하나(인라인 SVG)로 그려 줘.`,
      opts.title ? `제목: ${opts.title}` : null,
      type === 'quadrant' ? `가로축: ${(opts.axes || {}).x || '가로'} / 세로축: ${(opts.axes || {}).y || '세로'}` : null,
      '항목:', ...lines,
      '',
      '디자인 규칙(꼭 지켜 줘):',
      `- 강조색은 ${ac.c} 하나만, 「강조」 표시한 1~2개에만 써`,
      '- 선은 모두 1px, 그림자·그라데이션·3D 없음, 모서리 반경 10px 이하',
      '- 모든 좌표·크기·간격은 4의 배수',
      '- 바탕은 #FFFBF6, 글자는 #1A1917, 보조 글자는 #6A6158',
      '- 꼭 필요 없는 상자·아이콘·장식은 넣지 말고, 빽빽하지 않게',
      '- 다 그리면 위 규칙을 어긴 곳이 있는지 스스로 점검하고 고쳐서 보여 줘',
      '',
      '(diagram-design 스킬을 설치한 에이전트라면 첫 줄에 「diagram-design으로」라고 붙이면 돼요)',
    ].filter(v => v !== null).join('\n');
  }

  function toHTML(svg, title) {
    return `<!doctype html>\n<html lang="ko"><head><meta charset="utf-8"><title>${esc(title || '도식')}</title>` +
      `<style>body{margin:0;background:#F6ECE1;display:flex;justify-content:center;padding:32px}svg{max-width:100%;height:auto;background:#FFFBF6}</style></head>` +
      `<body>${svg}</body></html>\n`;
  }

  const SAMPLES = {
    steps: { title: '블로그 글 한 편이 수익이 되기까지', text: '주제 고르기 / 검색어 확인\n글쓰기\n*검색 노출 / 제목·첫 문단\n방문\n광고 수익' },
    timeline: { title: '새 블로그 첫 100일', text: '1일차 / 개설·주제 정하기\n2주 / 글 10편\n*1개월 / 첫 검색 유입\n2개월 / 애드포스트 신청\n100일 / 글 50편 점검' },
    pyramid: { title: '꾸준히 쓰는 사람이 쌓는 것', text: '*신뢰 / 구독·재방문\n전문성 / 한 주제 50편\n습관 / 주 3편\n기록 / 매일 메모' },
    quadrant: { title: '이번 주 할 일 고르기', axes: { x: '드는 노력', y: '효과' }, text: '*검색어 맞춘 제목 고치기 | 2 | 8\n썸네일 새로 만들기 | 6 | 6\n카테고리 정리 | 3 | 3\n새 플랫폼 개설 | 9 | 5\n오래된 글 링크 점검 | 4 | 7' },
  };

  return { W, M, ACCENTS, TYPES, SAMPLES, snap, esc, textWidth, wrap, parse, layout, toSVG, check, gridStats, promptFor, toHTML };
});

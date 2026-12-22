// 온라인 숙제 채점 규칙 (2026-11-29)
// classify(정답 글) : 앱 DB 정답 → {kind, answer}
//   mc     : ①~⑤ 하나            → answer '1'~'5'
//   num    : 정수·소수·분수 하나   → answer '-12' / '3/4' / '0.5'  (단위 cm 등은 뗌)
//   manual : 그 밖 (√·π·식·여러 답·그림·서술형) → 선생님 확인, answer는 원래 글
// check(kind, answer, 학생 답) : supabase.sql의 hk_check와 같은 규칙 (학생 화면 시험 모드용)
(function (root) {
  const UNIT = /(cm|mm|m|km|g|kg|L|mL|개|명|번|가지|원|초|분|시간|일|°|도|²|³|㎠|㎤)+$/;
  function plain(t) {
    return String(t)
      .replace(/[−–—－]/g, '-').replace(/＋/g, '+')
      .replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFF10 + 48))
      .replace(/／/g, '/').replace(/．/g, '.');
  }
  function frac(t) {
    if (t == null) return null;
    let s = plain(t).replace(/[\s$]/g, '').replace(UNIT, '');
    if (/^[+-]?\d+(\.\d+)?$/.test(s)) return [Number(s), 1];
    const m = s.match(/^([+-]?)(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/);
    if (m && Number(m[3]) !== 0) return [Number(m[1] + m[2]), Number(m[3])];
    return null;
  }
  function mc(t) {
    const s = String(t || '').replace(/[①②③④⑤]/g, c => '①②③④⑤'.indexOf(c) + 1)
      .replace(/[１-５]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFF10 + 48)).replace(/\s/g, '');
    return /^[1-5]$/.test(s) ? Number(s) : null;
  }
  function check(kind, answer, response) {
    if (kind === 'mc') { const a = mc(answer), r = mc(response); return a != null && a === r; }
    if (kind === 'num') {
      const a = frac(answer), r = frac(response);
      if (!a || !r) return false;
      return Math.abs(a[0] * r[1] - r[0] * a[1]) < 1e-9;
    }
    return null;
  }
  // 앱 정답(LaTeX·html 섞임)을 학생이 칠 만한 꼴로
  function latexToPlain(t) {
    let s = String(t).trim();
    if (/<img|<svg|<table/i.test(s)) return null;
    s = s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ');
    s = s.replace(/\$/g, '');
    s = s.replace(/\\[,;:! ]/g, '').replace(/\\(mathrm|text|rm)\s*\{([^{}]*)\}/g, '$2');
    s = s.replace(/^\\left\(|\\right\)$/g, '');
    for (let i = 0; i < 3; i++) s = s.replace(/\\[dt]?frac\s*\{\s*([^{}]+?)\s*\}\s*\{\s*([^{}]+?)\s*\}/g, '$1/$2');
    s = s.replace(/\s+/g, '');
    return s;
  }
  function classify(ans) {
    if (ans == null) return { kind: 'manual', answer: '' };
    const raw = String(ans).trim();
    if (mc(raw) != null && /^[①②③④⑤]$/.test(raw)) return { kind: 'mc', answer: String(mc(raw)) };
    const p = latexToPlain(raw);
    if (p != null) {
      const s = plain(p).replace(UNIT, '');
      if (/^[+-]?\d+(\.\d+)?$/.test(s) || /^[+-]?\d+(\.\d+)?\/\d+(\.\d+)?$/.test(s)) {
        const f = frac(s);
        if (f) return { kind: 'num', answer: s.replace(/^\+/, '') };
      }
      // '-\frac{1}{2}' 처럼 부호가 분수 밖에 있는 꼴
      const m = s.match(/^([+-]?)\(?(\d+)\/(\d+)\)?$/);
      if (m) return { kind: 'num', answer: (m[1] === '-' ? '-' : '') + m[2] + '/' + m[3] };
    }
    return { kind: 'manual', answer: raw };
  }
  const api = { classify, check, frac, mc };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.HKGrade = api;
})(typeof window !== 'undefined' ? window : globalThis);

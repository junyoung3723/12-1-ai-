'use strict';

/*
 * Standalone search/index validation core for the integrated exam app.
 * CommonJS + browser global; intentionally has no DOM/storage side effects.
 * Input records are adapted from the app's BASE/PRO/RAW/EXTRA shape.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.Exam2SearchIndex = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  const DEFAULT_KINDS = ['기록','카드','퀴즈','포인트','원문','학습앱','비교','치트','서술형'];
  const clean = v => String(v == null ? '' : v).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  const arr = v => Array.isArray(v) ? v : [];
  const textJoin = (...v) => v.flat(Infinity).filter(x => x != null).map(clean).filter(Boolean).join(' ');
  const idOf = x => String(x && x.id != null ? x.id : '');

  function adapt(data) {
    if (!data || typeof data !== 'object') throw new TypeError('data must be an object');
    const out = [];
    const add = (kind, id, subject, label, body, target, meta = {}) => {
      const item = { kind, id: String(id || ''), subject: clean(subject), label: clean(label), text: textJoin(label, body), target: target || null, meta };
      out.push(item);
    };
    for (const r of arr(data.records)) add('기록', `record:${r.d || ''}:${r.p || 0}:${out.length}`, r.s, r.t, [r.k, r.src], { view:'matrix', date:r.d, period:Number(r.p)||0 });
    for (const c of arr(data.cards)) add('카드', idOf(c), c.subj || c.subject, c.q || c.label, [c.a,c.f,c.ex,c.cmp,c.trap,c.keys,c.unit], { action:'card', id:idOf(c) }, { unit:c.unit });
    for (const q of arr(data.quizzes)) add('퀴즈', idOf(q), q.subj || q.subject, q.q || q.label, [q.why,q.trap,q.keys,q.opts,q.unit], { action:'quiz', id:idOf(q) }, { unit:q.unit });
    for (const p of arr(data.points)) add('포인트', p.id || `point:${p.subject}:${p.index}`, p.subject, p.label || p.text, p.text || p.body, { view:'subject', subject:p.subject }, { index:p.index });
    for (const t of arr(data.transcripts)) add('원문', idOf(t), t.subject, t.title, t.body, { action:'raw', id:idOf(t) }, { date:t.date, period:t.period });
    for (const a of arr(data.apps)) add('학습앱', idOf(a), a.subject, a.title || a.name || idOf(a), [a.scope], { action:'app', id:idOf(a) });
    for (const c of arr(data.compares)) add('비교', idOf(c), c.s || c.subject, c.t || c.title, [c.v,c.trap,c.l,c.r], { action:'compare', id:idOf(c) });
    for (const ch of arr(data.cheats)) for (const [i, sec] of arr(ch.secs).entries()) add('치트', `cheat:${ch.s || ch.subject}:${i}`, ch.s || ch.subject, sec.t, sec.rows, { action:'cheat', subject:ch.s || ch.subject, section:i });
    for (const e of arr(data.essays)) add('서술형', idOf(e), e.s || e.subject, e.q, [e.model,e.keys,e.unit], { action:'essay', id:idOf(e) }, { unit:e.unit });
    return out;
  }

  function validate(index, options = {}) {
    const errors = [], warnings = [];
    if (!Array.isArray(index)) return { ok:false, errors:['index must be an array'], warnings, counts:{} };
    const seen = new Set(), counts = {};
    index.forEach((x, i) => {
      if (!x || typeof x !== 'object') { errors.push(`item[${i}] is not an object`); return; }
      if (!DEFAULT_KINDS.includes(x.kind)) errors.push(`item[${i}] unknown kind: ${x.kind}`);
      if (!x.id) errors.push(`item[${i}] missing id`);
      else if (seen.has(`${x.kind}\0${x.id}`)) errors.push(`duplicate ${x.kind} id: ${x.id}`);
      seen.add(`${x.kind}\0${x.id}`); counts[x.kind] = (counts[x.kind] || 0) + 1;
      if (!clean(x.label)) errors.push(`item[${i}] empty label`);
      if (!clean(x.text)) warnings.push(`item[${i}] empty searchable text (${x.kind}/${x.id})`);
      if (x.kind === '기록' && x.target && (!x.target.date || !Number.isInteger(x.target.period) || x.target.period < 0)) errors.push(`item[${i}] invalid record target`);
      if (['카드','퀴즈','원문','학습앱','비교','서술형'].includes(x.kind) && (!x.target || !x.target.id)) errors.push(`item[${i}] missing actionable target`);
      if (options.subjects && x.subject && !options.subjects.includes(x.subject)) warnings.push(`item[${i}] subject not in known subjects: ${x.subject}`);
      if (options.targets && x.target && x.target.id && !options.targets[x.kind]?.has(x.target.id)) errors.push(`item[${i}] unresolved target: ${x.kind}/${x.target.id}`);
    });
    return { ok:errors.length === 0, errors, warnings, counts, total:index.length };
  }

  function build(data) { const index = adapt(data); return { index, report:validate(index, data.validation || {}) }; }

  function search(index, query, options = {}) {
    const terms = clean(query).toLocaleLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    const limit = Math.max(0, Math.min(Number(options.limit) || 80, 500));
    const kind = options.kind && options.kind !== '전체' ? options.kind : null;
    return index.map(item => {
      if (kind && item.kind !== kind) return null;
      const label = clean(item.label).toLocaleLowerCase(), text = clean(item.text).toLocaleLowerCase(), meta = `${item.subject} ${item.meta && item.meta.unit || ''}`.toLocaleLowerCase();
      let score = 0;
      for (const term of terms) {
        if (label.includes(term)) score += 6;
        else if (text.includes(term)) score += 2;
        else if (meta.includes(term)) score += 1;
        else return null;
      }
      return { item, score };
    }).filter(Boolean).sort((a,b) => b.score-a.score || a.item.kind.localeCompare(b.item.kind) || a.item.id.localeCompare(b.item.id)).slice(0,limit);
  }

  // Deliberately returns a typed target, never constructs unsafe HTML or arbitrary URLs.
  function resolveTarget(item) { return item && item.target ? Object.freeze({ ...item.target }) : null; }
  return { DEFAULT_KINDS, adapt, validate, build, search, resolveTarget };
});

'use strict';

// Standalone helpers matching PR #15's pro.v2 backup payload; deliberately no DOM/storage writes.
const BACKUP_KEYS = ['cards', 'recall', 'done', 'quiz', 'book', 'wrong', 'memo', 'plan', 'essay', 'timer'];
const POISON = new Set(['__proto__', 'prototype', 'constructor']);
const isRecord = x => x !== null && typeof x === 'object' && !Array.isArray(x);

function validateBackup(input) {
  const errors = [];
  if (!isRecord(input)) return { ok: false, errors: ['Backup must be a JSON object.'], keys: [] };
  if (input.app !== undefined && input.app !== 'exam2-integrated-pro') errors.push('Unexpected app identifier.');
  if (input.version !== undefined && input.version !== 2) errors.push('Unsupported backup version.');
  const keys = BACKUP_KEYS.filter(k => Object.prototype.hasOwnProperty.call(input, k));
  if (!keys.length) errors.push('No recognized progress fields found.');
  for (const k of keys) {
    const v = input[k];
    if (v === null || !(isRecord(v) || Array.isArray(v))) errors.push(`${k} must be an object or array.`);
    else if (Object.keys(v).some(x => POISON.has(x))) errors.push(`${k} contains an unsafe property name.`);
  }
  return { ok: errors.length === 0, errors, keys };
}

// Returns fresh data; does not mutate either argument. Missing incoming fields are preserved.
// Merge semantics mirror Object.assign({}, current, backup) for object-valued fields.
function applyBackup(current, incoming, mode) {
  const check = validateBackup(incoming);
  if (!check.ok) throw new TypeError(check.errors.join(' '));
  if (!['merge', 'overwrite'].includes(mode)) throw new TypeError('mode must be merge or overwrite.');
  const result = isRecord(current) ? { ...current } : {};
  for (const key of check.keys) {
    const next = incoming[key];
    if (mode === 'overwrite') result[key] = structuredClone(next);
    else if (isRecord(next) && isRecord(result[key])) result[key] = { ...result[key], ...structuredClone(next) };
    else if (Array.isArray(next) && Array.isArray(result[key])) result[key] = [...result[key], ...structuredClone(next)];
    else result[key] = structuredClone(next);
  }
  return result;
}

function validateOxBank(bank, subjects) {
  const errors = [];
  if (!isRecord(bank) || bank.schema !== 'issue13.ox.v1' || !Array.isArray(bank.items))
    return { ok: false, errors: ['Expected issue13.ox.v1 with items array.'], count: 0 };
  const ids = new Set();
  bank.items.forEach((item, i) => {
    const at = `items[${i}]`;
    if (!isRecord(item)) { errors.push(`${at} must be an object.`); return; }
    for (const k of ['id', 'subject', 'statement', 'explanation'])
      if (typeof item[k] !== 'string' || !item[k].trim()) errors.push(`${at}.${k} must be a non-empty string.`);
    if (typeof item.answer !== 'boolean') errors.push(`${at}.answer must be boolean.`);
    if (subjects && !subjects.includes(item.subject)) errors.push(`${at}.subject is not in the six-subject set.`);
    if (typeof item.id === 'string' && ids.has(item.id)) errors.push(`${at}.id is duplicated.`);
    if (typeof item.id === 'string') ids.add(item.id);
    if (!isRecord(item.provenance) || item.provenance.kind !== 'existing_app_quiz') errors.push(`${at}.provenance missing source label.`);
  });
  return { ok: errors.length === 0, errors, count: bank.items.length };
}

module.exports = { BACKUP_KEYS, validateBackup, applyBackup, validateOxBank };

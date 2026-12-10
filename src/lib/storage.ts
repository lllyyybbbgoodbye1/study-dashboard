import type { Goals, StudyRecord, SubjectNames } from '../types';
import { isValidDateKey } from './date';
import { DEFAULT_GOALS, DEFAULT_SUBJECT_NAMES, SUBJECT_IDS, SUBJECT_NAME_MAX, isSubjectId } from './subjects';
import { MAX_MINUTES_PER_DAY } from './validation';

export const STORAGE_KEYS = {
  records: 'study-dashboard:records',
  goals: 'study-dashboard:goals',
  subjectNames: 'study-dashboard:subject-names',
} as const;

function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    // 손상된 JSON 또는 저장소 접근 불가 → 기본값 사용
    return null;
  }
}

/** 저장 성공 여부 반환 (용량 초과·사생활 보호 모드 등 대비) */
export function writeJson(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** 형식이 맞지 않는 기록은 버리고 유효한 기록만 남긴다 */
export function sanitizeRecords(data: unknown): StudyRecord[] {
  if (!Array.isArray(data)) return [];
  const seen = new Set<string>();
  const result: StudyRecord[] = [];
  for (const item of data) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    if (typeof r.id !== 'string' || r.id === '' || seen.has(r.id)) continue;
    if (!isValidDateKey(r.date)) continue;
    if (!isSubjectId(r.subjectId)) continue;
    if (typeof r.minutes !== 'number' || !Number.isInteger(r.minutes)) continue;
    if (r.minutes <= 0 || r.minutes > MAX_MINUTES_PER_DAY) continue;
    seen.add(r.id);
    result.push({
      id: r.id,
      date: r.date,
      subjectId: r.subjectId,
      minutes: r.minutes,
      createdAt: typeof r.createdAt === 'number' ? r.createdAt : 0,
    });
  }
  return result;
}

/** 목표 비중이 손상되었거나 합계가 100이 아니면 기본값으로 복구 */
export function sanitizeGoals(data: unknown): Goals {
  if (!data || typeof data !== 'object') return { ...DEFAULT_GOALS };
  const g = data as Record<string, unknown>;
  const goals = {} as Goals;
  let sum = 0;
  for (const id of SUBJECT_IDS) {
    const v = g[id];
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > 100) return { ...DEFAULT_GOALS };
    goals[id] = v;
    sum += v;
  }
  return sum === 100 ? goals : { ...DEFAULT_GOALS };
}

export function sanitizeSubjectNames(data: unknown): SubjectNames {
  const names = { ...DEFAULT_SUBJECT_NAMES };
  if (!data || typeof data !== 'object') return names;
  const n = data as Record<string, unknown>;
  for (const id of ['inquiry1', 'inquiry2'] as const) {
    const v = n[id];
    if (typeof v === 'string' && v.trim() !== '' && v.trim().length <= SUBJECT_NAME_MAX) names[id] = v.trim();
  }
  if (names.inquiry1 === names.inquiry2) return { ...DEFAULT_SUBJECT_NAMES };
  return names;
}

export const loadRecords = () => sanitizeRecords(readJson(STORAGE_KEYS.records));
export const loadGoals = () => sanitizeGoals(readJson(STORAGE_KEYS.goals));
export const loadSubjectNames = () => sanitizeSubjectNames(readJson(STORAGE_KEYS.subjectNames));

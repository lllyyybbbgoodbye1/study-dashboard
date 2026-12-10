import type { Goals, Subject, SubjectId, SubjectNames } from '../types';

/** 과목 표시 순서 (모든 그래프·목록에서 동일한 순서 사용) */
export const SUBJECT_IDS: SubjectId[] = ['korean', 'math', 'english', 'history', 'inquiry1', 'inquiry2'];

/**
 * 과목별 고정 색상. 색상은 과목에 묶여 있어 필터·기간이 바뀌어도 변하지 않는다.
 * 인접 색상 간 색각이상(CVD) 구분도 검증된 팔레트.
 */
export const SUBJECT_COLORS: Record<SubjectId, string> = {
  korean: '#2563EB',
  math: '#F59E0B',
  english: '#0D9488',
  history: '#E11D48',
  inquiry1: '#38BDF8',
  inquiry2: '#8B5CF6',
};

const FIXED_NAMES: Record<SubjectId, string> = {
  korean: '국어',
  math: '수학',
  english: '영어',
  history: '한국사',
  inquiry1: '탐구 1',
  inquiry2: '탐구 2',
};

export const DEFAULT_SUBJECT_NAMES: SubjectNames = {
  inquiry1: FIXED_NAMES.inquiry1,
  inquiry2: FIXED_NAMES.inquiry2,
};

export const DEFAULT_GOALS: Goals = {
  korean: 20,
  math: 25,
  english: 20,
  history: 5,
  inquiry1: 15,
  inquiry2: 15,
};

export const SUBJECT_NAME_MAX = 12;

export function isSubjectId(value: unknown): value is SubjectId {
  return typeof value === 'string' && (SUBJECT_IDS as string[]).includes(value);
}

export function isRenamable(id: SubjectId): id is 'inquiry1' | 'inquiry2' {
  return id === 'inquiry1' || id === 'inquiry2';
}

export function buildSubjects(names: SubjectNames): Subject[] {
  return SUBJECT_IDS.map((id) => ({
    id,
    name: isRenamable(id) ? names[id] : FIXED_NAMES[id],
    color: SUBJECT_COLORS[id],
    renamable: isRenamable(id),
  }));
}

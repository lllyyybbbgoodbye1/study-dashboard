import type { Goals, StudyRecord, Subject, SubjectId, SubjectNames } from '../types';
import { isValidDateKey } from './date';
import { SUBJECT_IDS, SUBJECT_NAME_MAX, isSubjectId } from './subjects';

export const MIN_DATE = '2000-01-01';
export const MAX_MINUTES_PER_DAY = 24 * 60;

export interface RecordInput {
  date: string;
  subjectId: string;
  hours: string;
  minutes: string;
}

export interface RecordErrors {
  date?: string;
  subjectId?: string;
  time?: string;
}

export type RecordValidation =
  | { ok: true; value: { date: string; subjectId: SubjectId; minutes: number } }
  | { ok: false; errors: RecordErrors };

const INTEGER = /^\d+$/;

/** 빈 칸은 0으로 보고, 숫자가 아니면 null */
function parseWholeNumber(raw: string): number | null {
  const text = raw.trim();
  if (text === '') return 0;
  if (!INTEGER.test(text)) return null;
  return Number(text);
}

export function validateRecord(
  input: RecordInput,
  records: StudyRecord[],
  today: string,
  editingId: string | null = null,
): RecordValidation {
  const errors: RecordErrors = {};

  if (!input.date) {
    errors.date = '날짜를 선택해 주세요.';
  } else if (!isValidDateKey(input.date)) {
    errors.date = '올바른 날짜 형식이 아닙니다.';
  } else if (input.date > today) {
    errors.date = '미래 날짜는 기록할 수 없습니다.';
  } else if (input.date < MIN_DATE) {
    errors.date = '2000년 이후 날짜만 기록할 수 있습니다.';
  }

  if (!input.subjectId) {
    errors.subjectId = '과목을 선택해 주세요.';
  } else if (!isSubjectId(input.subjectId)) {
    errors.subjectId = '알 수 없는 과목입니다.';
  }

  const hours = parseWholeNumber(input.hours);
  const mins = parseWholeNumber(input.minutes);
  let total = 0;
  if (hours === null || mins === null) {
    errors.time = '시간과 분은 0 이상의 정수로 입력해 주세요.';
  } else if (hours > 24) {
    errors.time = '시간은 0~24 사이로 입력해 주세요.';
  } else if (mins > 59) {
    errors.time = '분은 0~59 사이로 입력해 주세요.';
  } else {
    total = hours * 60 + mins;
    if (total <= 0) {
      errors.time = '공부 시간을 1분 이상 입력해 주세요.';
    } else if (total > MAX_MINUTES_PER_DAY) {
      errors.time = '하루 공부 시간은 24시간을 넘을 수 없습니다.';
    }
  }

  if (!errors.date && !errors.time) {
    const sameDay = records
      .filter((r) => r.date === input.date && r.id !== editingId)
      .reduce((sum, r) => sum + r.minutes, 0);
    if (sameDay + total > MAX_MINUTES_PER_DAY) {
      const remain = MAX_MINUTES_PER_DAY - sameDay;
      errors.time = `이 날짜의 총 공부 시간이 24시간을 넘습니다. (남은 시간: ${Math.floor(remain / 60)}시간 ${remain % 60}분)`;
    }
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { date: input.date, subjectId: input.subjectId as SubjectId, minutes: total } };
}

export type GoalDraft = Record<SubjectId, string>;

export interface GoalValidation {
  ok: boolean;
  sum: number;
  goals: Goals | null;
  fieldErrors: Partial<Record<SubjectId, string>>;
  message: string | null;
}

export function validateGoals(draft: GoalDraft): GoalValidation {
  const fieldErrors: Partial<Record<SubjectId, string>> = {};
  const goals = {} as Goals;
  let sum = 0;

  for (const id of SUBJECT_IDS) {
    const text = (draft[id] ?? '').trim();
    if (text === '') {
      fieldErrors[id] = '값을 입력하세요';
      continue;
    }
    if (!INTEGER.test(text)) {
      fieldErrors[id] = '0~100 정수';
      continue;
    }
    const value = Number(text);
    if (value > 100) {
      fieldErrors[id] = '0~100 정수';
      continue;
    }
    goals[id] = value;
    sum += value;
  }

  const hasFieldError = Object.keys(fieldErrors).length > 0;
  let message: string | null = null;
  if (hasFieldError) {
    message = '각 과목의 목표 비중은 0~100 사이의 정수로 입력해 주세요.';
  } else if (sum !== 100) {
    message = sum < 100 ? `합계가 100%가 되도록 ${100 - sum}%를 더 배분해 주세요.` : `합계가 100%를 ${sum - 100}% 초과했습니다.`;
  }

  const ok = !hasFieldError && sum === 100;
  return { ok, sum, goals: ok ? goals : null, fieldErrors, message };
}

/** 탐구 과목명 검증. 오류가 없으면 null */
export function validateSubjectName(
  name: string,
  id: SubjectId,
  subjects: Subject[],
  draftNames?: Partial<SubjectNames>,
): string | null {
  const trimmed = name.trim();
  if (trimmed === '') return '과목명을 입력해 주세요.';
  if (trimmed.length > SUBJECT_NAME_MAX) return `과목명은 ${SUBJECT_NAME_MAX}자 이내로 입력해 주세요.`;
  const others = subjects
    .filter((s) => s.id !== id)
    .map((s) => (draftNames && s.id in draftNames ? (draftNames as Record<string, string>)[s.id] : s.name).trim());
  if (others.includes(trimmed)) return '다른 과목과 이름이 겹칩니다.';
  return null;
}

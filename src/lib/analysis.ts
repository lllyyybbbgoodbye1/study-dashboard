import type { Goals, Period, StudyRecord, SubjectId } from '../types';
import { addDays, lastNDays } from './date';
import { SUBJECT_IDS } from './subjects';

export const ANALYSIS_DAYS = 7;
/** 목표 대비 이 값(%p) 이상 차이 나면 부족/초과로 판단 */
export const GAP_THRESHOLD = 3;

export type GapStatus = 'under' | 'balanced' | 'over';

export interface SubjectAnalysis {
  id: SubjectId;
  minutes: number;
  /** 실제 비중(%) — 소수점 포함 원값 */
  actual: number;
  /** 화면 표시용 비중, 소수점 첫째 자리 (합계 100.0) */
  actualRounded: number;
  goal: number;
  /** 목표 - 화면 표시 실제 비중 (%p, 소수점 첫째 자리). 양수면 부족 */
  gap: number;
  status: GapStatus;
  /** 내일 추천 비중(%) — 정수, 합계 100 */
  recommended: number;
  /** 하루 평균 학습 시간 기준 추천 분량 */
  recommendedMinutes: number;
}

export interface Analysis {
  startDate: string;
  endDate: string;
  totalMinutes: number;
  activeDays: number;
  dailyAverage: number;
  subjects: SubjectAnalysis[];
  /** 부족한 과목 (부족 폭 큰 순) */
  deficient: SubjectAnalysis[];
}

export function emptyMinutes(): Record<SubjectId, number> {
  return { korean: 0, math: 0, english: 0, history: 0, inquiry1: 0, inquiry2: 0 };
}

export function filterByDateRange(records: StudyRecord[], start: string, end: string): StudyRecord[] {
  return records.filter((r) => r.date >= start && r.date <= end);
}

export function filterByPeriod(records: StudyRecord[], period: Period, today: string): StudyRecord[] {
  if (period === 'all') return records.filter((r) => r.date <= today);
  const days = period === '7d' ? 7 : 30;
  return filterByDateRange(records, addDays(today, -(days - 1)), today);
}

export function sumBySubject(records: StudyRecord[]): Record<SubjectId, number> {
  const sums = emptyMinutes();
  for (const r of records) sums[r.subjectId] += r.minutes;
  return sums;
}

/**
 * 최대 잔여법(largest remainder) 반올림 — 합계가 정확히 100이 된다.
 * decimals는 남길 소수 자릿수. values 합계가 0이면 모두 0.
 */
export function roundToHundred(values: Record<SubjectId, number>, decimals = 0): Record<SubjectId, number> {
  const scale = 10 ** decimals;
  const total = SUBJECT_IDS.reduce((s, id) => s + Math.max(0, values[id]), 0);
  const result = emptyMinutes();
  if (total <= 0) return result;

  const scaled = SUBJECT_IDS.map((id) => {
    const exact = (Math.max(0, values[id]) * 100 * scale) / total;
    return { id, floor: Math.floor(exact), rest: exact - Math.floor(exact) };
  });
  let remaining = 100 * scale - scaled.reduce((s, x) => s + x.floor, 0);
  for (const x of scaled) result[x.id] = x.floor;
  // 나머지가 큰 순서대로 한 단위씩 배분 (동률이면 과목 순서 유지)
  const order = [...scaled].sort((a, b) => b.rest - a.rest);
  for (let i = 0; remaining > 0; i = (i + 1) % order.length, remaining--) {
    result[order[i].id] += 1;
  }
  for (const id of SUBJECT_IDS) result[id] /= scale;
  return result;
}

/**
 * 내일 추천 비중 계산.
 * 추천 = 목표 + (목표 - 실제)  → 부족한 만큼 더하고, 초과한 만큼 덜어낸다.
 * 음수는 0으로 자른 뒤 합계 100으로 정규화한다.
 * (목표 합 100, 실제 합 100이므로 자르기 전 합계는 항상 100)
 */
export function recommendShares(goals: Goals, actual: Record<SubjectId, number>): Record<SubjectId, number> {
  const raw = emptyMinutes();
  for (const id of SUBJECT_IDS) raw[id] = Math.max(0, 2 * goals[id] - actual[id]);
  return roundToHundred(raw);
}

export function classifyGap(gap: number): GapStatus {
  if (gap >= GAP_THRESHOLD) return 'under';
  if (gap <= -GAP_THRESHOLD) return 'over';
  return 'balanced';
}

/** 최근 7일(오늘 포함) 기록 기준 분석. 기록이 없으면 null */
export function analyze(records: StudyRecord[], goals: Goals, today: string): Analysis | null {
  const days = lastNDays(ANALYSIS_DAYS, today);
  const startDate = days[0];
  const recent = filterByDateRange(records, startDate, today);
  const totalMinutes = recent.reduce((s, r) => s + r.minutes, 0);
  if (recent.length === 0 || totalMinutes <= 0) return null;

  const minutes = sumBySubject(recent);
  const actual = emptyMinutes();
  for (const id of SUBJECT_IDS) actual[id] = (minutes[id] / totalMinutes) * 100;
  const actualRounded = roundToHundred(minutes, 1);
  const recommended = recommendShares(goals, actual);
  const activeDays = new Set(recent.map((r) => r.date)).size;
  const dailyAverage = totalMinutes / activeDays;

  const subjects: SubjectAnalysis[] = SUBJECT_IDS.map((id) => {
    // 화면에 보이는 두 수치의 차이와 항상 일치하도록 표시값으로 계산
    const gap = Math.round((goals[id] - actualRounded[id]) * 10) / 10;
    return {
      id,
      minutes: minutes[id],
      actual: actual[id],
      actualRounded: actualRounded[id],
      goal: goals[id],
      gap,
      status: classifyGap(gap),
      recommended: recommended[id],
      recommendedMinutes: Math.round((dailyAverage * recommended[id]) / 100 / 5) * 5,
    };
  });

  const deficient = subjects.filter((s) => s.status === 'under').sort((a, b) => b.gap - a.gap);

  return { startDate, endDate: today, totalMinutes, activeDays, dailyAverage, subjects, deficient };
}

export type DailyPoint = { date: string; total: number } & Record<SubjectId, number>;

/** 날짜별·과목별 공부 시간(분). period가 all이면 기록이 있는 날짜만 */
export function dailySeries(records: StudyRecord[], period: Period, today: string): DailyPoint[] {
  const scoped = filterByPeriod(records, period, today);
  const dates =
    period === 'all'
      ? [...new Set(scoped.map((r) => r.date))].sort()
      : lastNDays(period === '7d' ? 7 : 30, today);
  const map = new Map<string, DailyPoint>();
  for (const date of dates) map.set(date, { date, total: 0, ...emptyMinutes() });
  for (const r of scoped) {
    const point = map.get(r.date);
    if (!point) continue;
    point[r.subjectId] += r.minutes;
    point.total += r.minutes;
  }
  return dates.map((d) => map.get(d)!);
}

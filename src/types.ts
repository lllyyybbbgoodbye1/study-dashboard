export type SubjectId = 'korean' | 'math' | 'english' | 'history' | 'inquiry1' | 'inquiry2';

export interface Subject {
  id: SubjectId;
  /** 화면에 표시되는 과목명 (탐구 과목만 사용자가 변경 가능) */
  name: string;
  /** 그래프 전체에서 일관되게 쓰는 과목 고유 색상 */
  color: string;
  /** 과목명 변경 가능 여부 */
  renamable: boolean;
}

export interface StudyRecord {
  id: string;
  /** YYYY-MM-DD (로컬 날짜) */
  date: string;
  subjectId: SubjectId;
  /** 공부 시간(분), 1 ~ 1440 정수 */
  minutes: number;
  createdAt: number;
}

/** 과목별 목표 비중(%). 정수이며 합계는 항상 100 */
export type Goals = Record<SubjectId, number>;

export type SubjectNames = Pick<Record<SubjectId, string>, 'inquiry1' | 'inquiry2'>;

export type Period = '7d' | '30d' | 'all';

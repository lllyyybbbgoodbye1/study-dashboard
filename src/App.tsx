import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Goals, Period, StudyRecord, SubjectId, SubjectNames } from './types';
import { buildSubjects } from './lib/subjects';
import { STORAGE_KEYS, loadGoals, loadRecords, loadSubjectNames, writeJson } from './lib/storage';
import { analyze, filterByPeriod } from './lib/analysis';
import { todayKey } from './lib/date';
import Header from './components/Header';
import StatCards from './components/StatCards';
import RecordForm from './components/RecordForm';
import GoalSettings from './components/GoalSettings';
import SubjectPieChart from './components/SubjectPieChart';
import DailyBarChart from './components/DailyBarChart';
import GoalComparison from './components/GoalComparison';
import Recommendation from './components/Recommendation';
import RecordList from './components/RecordList';
import PeriodTabs from './components/PeriodTabs';
import Toast, { type ToastMessage } from './components/Toast';

function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function App() {
  const [records, setRecords] = useState<StudyRecord[]>(loadRecords);
  const [goals, setGoals] = useState<Goals>(loadGoals);
  const [subjectNames, setSubjectNames] = useState<SubjectNames>(loadSubjectNames);
  const [period, setPeriod] = useState<Period>('7d');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const today = todayKey();
  const subjects = useMemo(() => buildSubjects(subjectNames), [subjectNames]);

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    setToast({ id: Date.now(), text, tone });
  }, []);

  // LocalStorage 동기화 (저장 실패 시 사용자에게 알림)
  const persist = useCallback(
    (key: string, value: unknown) => {
      if (!writeJson(key, value)) notify('브라우저 저장소에 저장하지 못했습니다. 저장 공간을 확인해 주세요.', 'error');
    },
    [notify],
  );
  useEffect(() => persist(STORAGE_KEYS.records, records), [records, persist]);
  useEffect(() => persist(STORAGE_KEYS.goals, goals), [goals, persist]);
  useEffect(() => persist(STORAGE_KEYS.subjectNames, subjectNames), [subjectNames, persist]);

  const analysis = useMemo(() => analyze(records, goals, today), [records, goals, today]);
  const periodRecords = useMemo(() => filterByPeriod(records, period, today), [records, period, today]);
  const editingRecord = records.find((r) => r.id === editingId) ?? null;

  const handleSubmit = (value: { date: string; subjectId: SubjectId; minutes: number }) => {
    if (editingId) {
      setRecords((prev) => prev.map((r) => (r.id === editingId ? { ...r, ...value } : r)));
      setEditingId(null);
      notify('학습 기록을 수정했습니다.');
    } else {
      setRecords((prev) => [...prev, { id: createId(), createdAt: Date.now(), ...value }]);
      notify('학습 기록을 추가했습니다.');
    }
  };

  const handleEdit = (id: string) => {
    setEditingId(id);
    formRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  };

  const handleDelete = (id: string) => {
    setRecords((prev) => prev.filter((r) => r.id !== id));
    if (editingId === id) setEditingId(null);
    notify('학습 기록을 삭제했습니다.');
  };

  const handleSaveSettings = (nextGoals: Goals, nextNames: SubjectNames) => {
    setGoals(nextGoals);
    setSubjectNames(nextNames);
    notify('목표 비중과 과목 설정을 저장했습니다.');
  };

  return (
    <div className="app">
      <Header today={today} />

      <main className="layout">
        <aside className="sidebar">
          <div ref={formRef}>
            <RecordForm
              key={editingRecord?.id ?? 'new'}
              subjects={subjects}
              records={records}
              today={today}
              editingRecord={editingRecord}
              onSubmit={handleSubmit}
              onCancel={() => setEditingId(null)}
            />
          </div>
          <GoalSettings subjects={subjects} goals={goals} subjectNames={subjectNames} onSave={handleSaveSettings} />
        </aside>

        <section className="content">
          <StatCards analysis={analysis} subjects={subjects} />

          <div className="section-head">
            <div>
              <h2>학습 시간 현황</h2>
              <p>과목별 비율과 날짜별 학습 시간을 확인하세요.</p>
            </div>
            <PeriodTabs value={period} onChange={setPeriod} />
          </div>
          <div className="grid-2">
            <SubjectPieChart records={periodRecords} subjects={subjects} />
            <DailyBarChart records={records} subjects={subjects} period={period} today={today} />
          </div>

          <div className="section-head">
            <div>
              <h2>목표 대비 분석</h2>
              <p>
                최근 7일 기록을 기준으로 목표 비중과 실제 비중을 비교합니다. 공부 시간의 많고 적음이 아니라 <b>목표 대비 부족한 정도</b>로
                판단합니다.
              </p>
            </div>
          </div>
          {analysis ? (
            <div className="grid-2 grid-analysis">
              <GoalComparison analysis={analysis} subjects={subjects} />
              <Recommendation analysis={analysis} subjects={subjects} />
            </div>
          ) : (
            <div className="card empty-analysis" role="status">
              <div className="empty-icon" aria-hidden>
                📊
              </div>
              <h3>최근 7일 학습 기록이 없습니다</h3>
              <p>학습 기록을 추가하면 목표 대비 분석과 내일의 추천 학습 비중이 표시됩니다.</p>
            </div>
          )}

          <RecordList
            records={records}
            subjects={subjects}
            editingId={editingId}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        </section>
      </main>

      <footer className="footer">데이터는 이 브라우저의 LocalStorage에만 저장됩니다.</footer>
      <Toast message={toast} onClose={() => setToast(null)} />
    </div>
  );
}

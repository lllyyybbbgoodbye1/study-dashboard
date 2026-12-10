import { useEffect, useMemo, useState } from 'react';
import type { Goals, Subject, SubjectNames } from '../types';
import { DEFAULT_GOALS, SUBJECT_COLORS, SUBJECT_IDS, SUBJECT_NAME_MAX } from '../lib/subjects';
import { validateGoals, validateSubjectName, type GoalDraft } from '../lib/validation';

interface Props {
  subjects: Subject[];
  goals: Goals;
  subjectNames: SubjectNames;
  onSave: (goals: Goals, names: SubjectNames) => void;
}

function toDraft(goals: Goals): GoalDraft {
  return Object.fromEntries(SUBJECT_IDS.map((id) => [id, String(goals[id])])) as GoalDraft;
}

export default function GoalSettings({ subjects, goals, subjectNames, onSave }: Props) {
  const [draft, setDraft] = useState<GoalDraft>(() => toDraft(goals));
  const [names, setNames] = useState<SubjectNames>(subjectNames);

  // 저장된 값이 바뀌면 입력값도 맞춰 준다
  useEffect(() => setDraft(toDraft(goals)), [goals]);
  useEffect(() => setNames(subjectNames), [subjectNames]);

  const goalCheck = useMemo(() => validateGoals(draft), [draft]);
  const nameErrors = {
    inquiry1: validateSubjectName(names.inquiry1, 'inquiry1', subjects, names),
    inquiry2: validateSubjectName(names.inquiry2, 'inquiry2', subjects, names),
  };
  const namesValid = !nameErrors.inquiry1 && !nameErrors.inquiry2;
  const dirty =
    SUBJECT_IDS.some((id) => draft[id].trim() !== String(goals[id])) ||
    names.inquiry1.trim() !== subjectNames.inquiry1 ||
    names.inquiry2.trim() !== subjectNames.inquiry2;
  const canSave = goalCheck.ok && namesValid && dirty;

  const handleSave = () => {
    if (!goalCheck.ok || !goalCheck.goals || !namesValid) return;
    onSave(goalCheck.goals, { inquiry1: names.inquiry1.trim(), inquiry2: names.inquiry2.trim() });
  };

  const sumPct = Math.min(goalCheck.sum, 100);
  const sumState = goalCheck.sum === 100 ? 'ok' : goalCheck.sum > 100 ? 'over' : 'under';

  return (
    <section className="card goal-card" aria-label="목표 비중 설정">
      <div className="card-head">
        <div>
          <h2>목표 학습 비중</h2>
          <p>과목별 목표 비중을 정하세요. 합계는 100%여야 합니다.</p>
        </div>
      </div>

      <div className="goal-list">
        {subjects.map((s) => (
          <div className="goal-row" key={s.id}>
            <span className="swatch" style={{ background: s.color }} aria-hidden />
            <span className="goal-name ellipsis" title={s.name}>
              {s.name}
            </span>
            <div className="input-suffix goal-input">
              <input
                type="text"
                inputMode="numeric"
                value={draft[s.id]}
                onChange={(e) => setDraft((prev) => ({ ...prev, [s.id]: e.target.value }))}
                aria-label={`${s.name} 목표 비중`}
                aria-invalid={!!goalCheck.fieldErrors[s.id]}
              />
              <span>%</span>
            </div>
          </div>
        ))}
      </div>

      <fieldset className="inquiry-names">
        <legend>탐구 과목명</legend>
        {(['inquiry1', 'inquiry2'] as const).map((id, i) => (
          <label className="inquiry-row" key={id}>
            <span className="swatch" style={{ background: SUBJECT_COLORS[id] }} aria-hidden />
            <span className="inquiry-label">탐구 {i + 1}</span>
            <input
              type="text"
              value={names[id]}
              maxLength={SUBJECT_NAME_MAX + 5}
              onChange={(e) => setNames((prev) => ({ ...prev, [id]: e.target.value }))}
              aria-label={`탐구 ${i + 1} 과목명`}
              aria-invalid={!!nameErrors[id]}
              placeholder="예: 생활과 윤리"
            />
            {nameErrors[id] && <span className="field-error">{nameErrors[id]}</span>}
          </label>
        ))}
      </fieldset>

      <div className={`goal-sum goal-sum-${sumState}`}>
        <div className="goal-sum-top">
          <span>합계</span>
          <strong data-testid="goal-sum">{goalCheck.sum}%</strong>
        </div>
        <div className="sum-track">
          <div className="sum-fill" style={{ width: `${sumPct}%` }} />
        </div>
        {goalCheck.message && (
          <p className="field-error" role="alert">
            {goalCheck.message}
          </p>
        )}
      </div>

      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={() => setDraft(toDraft(DEFAULT_GOALS))}>
          기본값
        </button>
        <button type="button" className="btn btn-primary" onClick={handleSave} disabled={!canSave}>
          설정 저장
        </button>
      </div>
    </section>
  );
}

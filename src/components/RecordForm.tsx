import { useState, type FormEvent } from 'react';
import type { StudyRecord, Subject, SubjectId } from '../types';
import { validateRecord, type RecordErrors, MIN_DATE } from '../lib/validation';

interface Props {
  subjects: Subject[];
  records: StudyRecord[];
  today: string;
  editingRecord: StudyRecord | null;
  onSubmit: (value: { date: string; subjectId: SubjectId; minutes: number }) => void;
  onCancel: () => void;
}

const QUICK = [30, 60, 90, 120];

export default function RecordForm({ subjects, records, today, editingRecord, onSubmit, onCancel }: Props) {
  const isEdit = editingRecord !== null;
  const [date, setDate] = useState(editingRecord?.date ?? today);
  const [subjectId, setSubjectId] = useState<string>(editingRecord?.subjectId ?? '');
  const [hours, setHours] = useState(editingRecord ? String(Math.floor(editingRecord.minutes / 60)) : '');
  const [minutes, setMinutes] = useState(editingRecord ? String(editingRecord.minutes % 60) : '');
  const [errors, setErrors] = useState<RecordErrors>({});

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const result = validateRecord({ date, subjectId, hours, minutes }, records, today, editingRecord?.id ?? null);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    onSubmit(result.value);
    if (!isEdit) {
      // 같은 날짜로 연속 입력하기 쉽도록 날짜는 유지
      setHours('');
      setMinutes('');
    }
  };

  const applyQuick = (m: number) => {
    setHours(String(Math.floor(m / 60)));
    setMinutes(String(m % 60));
    setErrors((prev) => ({ ...prev, time: undefined }));
  };

  return (
    <form className={`card form-card${isEdit ? ' is-editing' : ''}`} onSubmit={handleSubmit} noValidate aria-label="학습 기록 입력">
      <div className="card-head">
        <div>
          <h2>{isEdit ? '학습 기록 수정' : '학습 기록 추가'}</h2>
          <p>{isEdit ? '내용을 고친 뒤 수정 완료를 누르세요.' : '오늘 공부한 내용을 기록하세요.'}</p>
        </div>
        {isEdit && <span className="badge badge-blue">수정 중</span>}
      </div>

      <label className="field">
        <span className="field-label">날짜</span>
        <input
          type="date"
          value={date}
          min={MIN_DATE}
          max={today}
          onChange={(e) => setDate(e.target.value)}
          aria-invalid={!!errors.date}
          aria-label="날짜"
        />
        {errors.date && <span className="field-error">{errors.date}</span>}
      </label>

      <div className="field">
        <span className="field-label" id="subject-label">
          과목
        </span>
        <div className="subject-picker" role="radiogroup" aria-labelledby="subject-label">
          {subjects.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={subjectId === s.id}
              className={`subject-chip${subjectId === s.id ? ' selected' : ''}`}
              style={{ ['--chip' as string]: s.color }}
              onClick={() => {
                setSubjectId(s.id);
                setErrors((prev) => ({ ...prev, subjectId: undefined }));
              }}
            >
              <span className="swatch" style={{ background: s.color }} aria-hidden />
              <span className="chip-label">
                {s.name}
              </span>
            </button>
          ))}
        </div>
        {errors.subjectId && <span className="field-error">{errors.subjectId}</span>}
      </div>

      <div className="field">
        <span className="field-label">공부 시간</span>
        <div className="time-inputs">
          <div className="input-suffix">
            <input
              type="text"
              inputMode="numeric"
              placeholder="0"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              aria-label="시간"
              aria-invalid={!!errors.time}
            />
            <span>시간</span>
          </div>
          <div className="input-suffix">
            <input
              type="text"
              inputMode="numeric"
              placeholder="0"
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              aria-label="분"
              aria-invalid={!!errors.time}
            />
            <span>분</span>
          </div>
        </div>
        <div className="quick">
          {QUICK.map((m) => (
            <button key={m} type="button" className="quick-btn" onClick={() => applyQuick(m)}>
              {m >= 60 ? `${m / 60}시간` : `${m}분`}
            </button>
          ))}
        </div>
        {errors.time && <span className="field-error">{errors.time}</span>}
      </div>

      <div className="form-actions">
        {isEdit && (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            취소
          </button>
        )}
        <button type="submit" className="btn btn-primary">
          {isEdit ? '수정 완료' : '기록 추가'}
        </button>
      </div>
    </form>
  );
}

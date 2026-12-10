import { useState } from 'react';
import type { StudyRecord, Subject } from '../types';
import { formatMinutes, formatShortDate } from '../lib/date';

interface Props {
  records: StudyRecord[];
  subjects: Subject[];
  editingId: string | null;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}

const PAGE = 10;

export default function RecordList({ records, subjects, editingId, onEdit, onDelete }: Props) {
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('all');
  const [visible, setVisible] = useState(PAGE);

  const sorted = [...records]
    .filter((r) => filter === 'all' || r.subjectId === filter)
    .sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1));
  const shown = sorted.slice(0, visible);

  return (
    <section className="card" aria-label="학습 기록 목록">
      <div className="card-head">
        <div>
          <h3>학습 기록</h3>
          <p>총 {records.length}건 · 최신순</p>
        </div>
        <select className="select-sm" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="과목 필터">
          <option value="all">전체 과목</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {sorted.length === 0 ? (
        <div className="chart-empty">{records.length === 0 ? '아직 기록이 없습니다. 왼쪽에서 첫 학습 기록을 추가해 보세요.' : '해당 과목의 기록이 없습니다.'}</div>
      ) : (
        <>
          <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>날짜</th>
                <th>과목</th>
                <th className="num">공부 시간</th>
                <th className="actions-col">관리</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => {
                const subject = subjects.find((s) => s.id === r.subjectId)!;
                return (
                  <tr key={r.id} className={editingId === r.id ? 'row-editing' : ''}>
                    <td>{formatShortDate(r.date)}</td>
                    <td>
                      <span className="tag">
                        <span className="swatch" style={{ background: subject.color }} aria-hidden />
                        {subject.name}
                      </span>
                    </td>
                    <td className="num">{formatMinutes(r.minutes)}</td>
                    <td className="actions-col">
                      {confirmId === r.id ? (
                        <span className="confirm">
                          <span>삭제할까요?</span>
                          <button type="button" className="link" onClick={() => setConfirmId(null)}>
                            취소
                          </button>
                          <button
                            type="button"
                            className="link danger"
                            onClick={() => {
                              onDelete(r.id);
                              setConfirmId(null);
                            }}
                          >
                            삭제 확인
                          </button>
                        </span>
                      ) : (
                        <>
                          <button type="button" className="link" onClick={() => onEdit(r.id)} aria-label={`${formatShortDate(r.date)} ${subject.name} 기록 수정`}>
                            수정
                          </button>
                          <button
                            type="button"
                            className="link danger"
                            onClick={() => setConfirmId(r.id)}
                            aria-label={`${formatShortDate(r.date)} ${subject.name} 기록 삭제`}
                          >
                            삭제
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
          {sorted.length > visible && (
            <button type="button" className="btn btn-ghost btn-block" onClick={() => setVisible((v) => v + PAGE)}>
              더 보기 ({sorted.length - visible}건 남음)
            </button>
          )}
        </>
      )}
    </section>
  );
}

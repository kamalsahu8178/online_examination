import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import {
  Clock,
  Award,
  AlertCircle,
  CheckCircle2,
  PlayCircle,
  ArrowLeft,
  ShieldCheck,
  HelpCircle
} from 'lucide-react';

export const ExamInstructionsPage = ({ examId, onConfirmStart, onBack }) => {
  const [exam, setExam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [agreed, setAgreed] = useState(false);

  useEffect(() => {
    const fetchDetails = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/exams/${examId}`);
        setExam(res.data.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load examination details.');
      } finally {
        setLoading(false);
      }
    };
    fetchDetails();
  }, [examId]);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '80px 20px', color: 'var(--text-muted)' }}>
        Loading examination instructions...
      </div>
    );
  }

  if (error || !exam) {
    return (
      <div className="card" style={{ maxWidth: 560, margin: '40px auto', textAlign: 'center', padding: 36 }}>
        <AlertCircle size={44} style={{ color: '#ef4444', margin: '0 auto 14px' }} />
        <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>Cannot Open Instructions</h3>
        <p style={{ color: 'var(--text-muted)', margin: '10px 0 22px' }}>{error}</p>
        <button type="button" className="btn btn-secondary" onClick={onBack}>
          <ArrowLeft size={16} /> Back to Dashboard
        </button>
      </div>
    );
  }

  const isInProgress = exam.userAttempt?.status === 'in_progress';

  return (
    <div style={{ maxWidth: 820, margin: '0 auto' }}>
      <button type="button" className="btn btn-outline btn-sm" style={{ marginBottom: 18 }} onClick={onBack}>
        <ArrowLeft size={15} /> Back to My Examinations
      </button>

      <div className="card" style={{ padding: 32 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
          <div>
            <span className="badge badge-primary" style={{ marginBottom: 8 }}>{exam.course}</span>
            <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>{exam.title}</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: 4 }}>
              Instructor: {exam.facultyId?.name || 'Faculty'}
            </p>
          </div>
          <span className="badge badge-success" style={{ fontSize: '0.8rem' }}>
            <ShieldCheck size={14} /> Ready to Launch
          </span>
        </div>

        {exam.description && (
          <p style={{ color: 'var(--text-main)', fontSize: '0.92rem', marginBottom: 22 }}>
            {exam.description}
          </p>
        )}

        {/* Key Exam Parameters */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: 14,
            marginBottom: 24
          }}
        >
          <div style={{ background: '#f8fafc', padding: 14, borderRadius: 10, border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>DURATION</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
              <Clock size={18} style={{ color: 'var(--primary)' }} /> {exam.durationMinutes} mins
            </div>
          </div>
          <div style={{ background: '#f8fafc', padding: 14, borderRadius: 10, border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>QUESTIONS</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
              <HelpCircle size={18} style={{ color: 'var(--secondary)' }} /> {exam.questionCount ?? 'Timed'}
            </div>
          </div>
          <div style={{ background: '#f8fafc', padding: 14, borderRadius: 10, border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>TOTAL MARKS</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
              <Award size={18} style={{ color: '#f59e0b' }} /> {exam.totalMarks}
            </div>
          </div>
          <div style={{ background: '#f8fafc', padding: 14, borderRadius: 10, border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>PASSING MARKS</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
              <CheckCircle2 size={18} style={{ color: '#10b981' }} /> {exam.passingMarks}
            </div>
          </div>
        </div>

        {/* Exam Instructions */}
        <div
          style={{
            background: '#fffbeb',
            border: '1px solid #fde68a',
            borderRadius: 12,
            padding: 18,
            marginBottom: 22
          }}
        >
          <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#92400e', marginBottom: 10 }}>
            Examination Instructions & Rules
          </h3>
          <div style={{ fontSize: '0.88rem', color: '#78350f', whiteSpace: 'pre-line', lineHeight: 1.6 }}>
            {exam.instructions || 'Read all questions carefully. The countdown timer is strictly enforced on the server.'}
          </div>
          <ul style={{ marginTop: 12, paddingLeft: 18, fontSize: '0.85rem', color: '#78350f', lineHeight: 1.7 }}>
            <li>Your answers are automatically saved as you select options or navigate questions.</li>
            <li>Use <strong>Mark for Review</strong> to flag questions you wish to revisit before submitting.</li>
            <li>
              {exam.settings?.negativeMarking
                ? 'Negative marking IS enabled for incorrect objective answers.'
                : 'No negative marking applies in this examination.'}
            </li>
            <li>When the timer reaches 00:00, your attempt will be automatically submitted.</li>
          </ul>
        </div>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            fontSize: '0.9rem',
            fontWeight: 600,
            marginBottom: 22,
            cursor: 'pointer'
          }}
        >
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
          />
          I have read and understood the examination rules and am ready to begin.
        </label>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
          <button type="button" className="btn btn-secondary" onClick={onBack}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary btn-lg"
            disabled={!agreed}
            onClick={onConfirmStart}
          >
            <PlayCircle size={18} />
            {isInProgress ? 'Resume Timed Examination' : 'Begin Timed Examination'}
          </button>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import { CheckCircle2, Award, Clock, ArrowLeft, History } from 'lucide-react';

export const SubmissionConfirmationPage = ({ submissionInfo, onViewResult, onViewHistory, onBackDashboard }) => {
  const isReleased = Boolean(submissionInfo?.isResultReleased);
  const score = submissionInfo?.score;

  return (
    <div style={{ maxWidth: 640, margin: '40px auto' }}>
      <div className="card" style={{ textAlign: 'center', padding: 40 }}>
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: '50%',
            background: '#ecfdf5',
            color: '#10b981',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 18px'
          }}
        >
          <CheckCircle2 size={40} />
        </div>

        <span className="badge badge-success" style={{ marginBottom: 10 }}>
          Submission Recorded
        </span>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: 8 }}>
          Examination Submitted Successfully!
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginBottom: 24 }}>
          {submissionInfo?.message ||
            'Your responses have been securely locked and recorded on the server.'}
        </p>

        <div
          style={{
            background: '#f8fafc',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: 18,
            marginBottom: 24,
            textAlign: 'left',
            fontSize: '0.86rem',
            display: 'grid',
            gap: 8
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--text-muted)' }}>Attempt Status:</span>
            <strong style={{ textTransform: 'uppercase' }}>{submissionInfo?.status || 'SUBMITTED'}</strong>
          </div>
          {submissionInfo?.submittedAt && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Submitted At:</span>
              <strong>{new Date(submissionInfo.submittedAt).toLocaleString()}</strong>
            </div>
          )}
          {isReleased && score && (
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: 8, marginTop: 4 }}>
              <span style={{ color: 'var(--text-muted)' }}>Evaluated Score:</span>
              <strong style={{ color: score.passed ? '#059669' : '#dc2626' }}>
                {score.totalScore} / {score.maxScore} ({score.percentage}%)
              </strong>
            </div>
          )}
        </div>

        {!isReleased && (
          <div
            style={{
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              borderRadius: 10,
              padding: 12,
              color: '#1e40af',
              fontSize: '0.84rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              marginBottom: 24
            }}
          >
            <Clock size={16} />
            <span>
              Detailed results will appear in your Result History once released by the instructor.
            </span>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={onBackDashboard}>
            <ArrowLeft size={16} /> Back to Dashboard
          </button>
          <button type="button" className="btn btn-outline" onClick={onViewHistory}>
            <History size={16} /> Result History
          </button>
          {isReleased && submissionInfo?.attemptId && (
            <button type="button" className="btn btn-primary" onClick={() => onViewResult(submissionInfo.attemptId)}>
              <Award size={16} /> View Detailed Result
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

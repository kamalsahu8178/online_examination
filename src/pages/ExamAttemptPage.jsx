import React, { useState, useEffect, useRef } from 'react';
import api from '../api/axios';
import {
  Clock,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Send,
  Save,
  HelpCircle,
  Bookmark
} from 'lucide-react';
import { Modal } from '../components/Modal';

export const ExamAttemptPage = ({ examId, onComplete, onExit }) => {
  const [attemptData, setAttemptData] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [responses, setResponses] = useState({});
  const [markedIds, setMarkedIds] = useState([]);
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [lastSavedTime, setLastSavedTime] = useState(null);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const timerRef = useRef(null);
  const submittedRef = useRef(false);
  const responsesRef = useRef({});
  const attemptIdRef = useRef(null);

  useEffect(() => {
    responsesRef.current = responses;
  }, [responses]);

  useEffect(() => {
    const startOrResume = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.post(`/attempts/exams/${examId}/start`);
        const data = res.data.data;
        setAttemptData(data);
        attemptIdRef.current = data.attemptId;
        setSecondsRemaining(data.timeRemainingSeconds || 0);
        setMarkedIds((data.markedForReview || []).map((id) => id.toString()));

        if (data.savedResponses && Array.isArray(data.savedResponses)) {
          const respMap = {};
          data.savedResponses.forEach((r) => {
            respMap[r.questionId] = {
              selectedOption: r.selectedOption || null,
              descriptiveAnswer: r.descriptiveAnswer || ''
            };
          });
          setResponses(respMap);
          responsesRef.current = respMap;
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to initiate examination attempt');
      } finally {
        setLoading(false);
      }
    };

    startOrResume();
  }, [examId]);

  useEffect(() => {
    if (secondsRemaining <= 0) return;

    timerRef.current = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleSubmitExam(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [secondsRemaining > 0]);

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const autoSaveAnswer = async (questionId, payload) => {
    if (!attemptIdRef.current) return;
    setSaving(true);
    try {
      await api.post(`/attempts/${attemptIdRef.current}/save-answer`, {
        questionId,
        ...payload
      });
      setLastSavedTime(new Date().toLocaleTimeString());
    } catch (err) {
      console.error('Auto-save error:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleSelectOption = async (questionId, optionId) => {
    const updated = {
      ...responses,
      [questionId]: {
        ...responses[questionId],
        selectedOption: optionId
      }
    };
    setResponses(updated);
    await autoSaveAnswer(questionId, {
      selectedOption: optionId,
      descriptiveAnswer: responses[questionId]?.descriptiveAnswer || ''
    });
  };

  const handleTextChange = (questionId, text) => {
    setResponses({
      ...responses,
      [questionId]: {
        ...responses[questionId],
        descriptiveAnswer: text
      }
    });
  };

  const handleTextBlur = async (questionId) => {
    const current = responses[questionId];
    if (current?.descriptiveAnswer !== undefined) {
      await autoSaveAnswer(questionId, {
        selectedOption: current?.selectedOption || null,
        descriptiveAnswer: current.descriptiveAnswer
      });
    }
  };

  const handleToggleMarkForReview = async (questionId) => {
    const isCurrentlyMarked = markedIds.includes(questionId);
    const nextMarkedState = !isCurrentlyMarked;
    setMarkedIds((prev) =>
      nextMarkedState ? [...prev, questionId] : prev.filter((id) => id !== questionId)
    );
    await autoSaveAnswer(questionId, { isMarkedForReview: nextMarkedState });
  };

  const handleSubmitExam = async (isAutoSubmit = false) => {
    if (submittedRef.current || !attemptIdRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    try {
      const formattedResponses = Object.entries(responsesRef.current).map(([qId, val]) => ({
        questionId: qId,
        selectedOption: val.selectedOption || null,
        descriptiveAnswer: val.descriptiveAnswer || ''
      }));

      const res = await api.post(`/attempts/${attemptIdRef.current}/submit`, {
        isAutoSubmit,
        responses: formattedResponses
      });

      onComplete({
        ...res.data.data,
        message: res.data.message
      });
    } catch (err) {
      submittedRef.current = false;
      setError(err.response?.data?.message || 'Submission failed');
      setSubmitting(false);
      setIsSubmitModalOpen(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '100px 20px', color: 'var(--text-muted)' }}>
        <Clock size={36} className="pulse-anim" style={{ margin: '0 auto 16px', color: 'var(--primary)' }} />
        <h2>Launching Secure Examination Environment...</h2>
        <p style={{ fontSize: '0.9rem', marginTop: 8 }}>Configuring questions and synchronizing timer.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card" style={{ maxWidth: 550, margin: '60px auto', textAlign: 'center', padding: 40 }}>
        <AlertTriangle size={48} style={{ color: '#ef4444', margin: '0 auto 16px' }} />
        <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Cannot Launch Examination</h3>
        <p style={{ color: 'var(--text-muted)', margin: '12px 0 24px' }}>{error}</p>
        <button type="button" className="btn btn-secondary" onClick={onExit}>
          Back to Dashboard
        </button>
      </div>
    );
  }

  const questions = attemptData?.questions || [];
  const currentQuestion = questions[currentIndex] || {};
  const currentAnswer = responses[currentQuestion.questionId] || {};
  const isCurrentMarked = markedIds.includes(currentQuestion.questionId);
  const isObjective = currentQuestion.type === 'mcq' || currentQuestion.type === 'true_false';

  const totalAnswered = questions.filter(
    (q) => responses[q.questionId]?.selectedOption || responses[q.questionId]?.descriptiveAnswer?.trim()
  ).length;

  const isLowTime = secondsRemaining < 300;

  return (
    <div>
      {/* Top Sticky Header */}
      <div
        style={{
          background: '#ffffff',
          borderBottom: '1px solid var(--border)',
          padding: '12px 24px',
          margin: '-24px -24px 24px -24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          position: 'sticky',
          top: 0,
          zIndex: 90,
          boxShadow: 'var(--shadow-sm)'
        }}
      >
        <div>
          <div style={{ fontSize: '0.95rem', fontWeight: 800 }}>
            {attemptData?.examTitle || 'Live Examination'}
          </div>
          <div style={{ fontSize: '0.76rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>
              Question {currentIndex + 1} of {questions.length}
            </span>
            <span>•</span>
            <Save size={12} />
            <span>{saving ? 'Saving...' : lastSavedTime ? `Saved at ${lastSavedTime}` : 'Auto-save active'}</span>
          </div>
        </div>

        {/* Countdown Timer */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: '1.15rem',
            fontWeight: 800,
            fontFamily: 'JetBrains Mono, monospace',
            color: isLowTime ? '#ef4444' : 'var(--text-main)',
            background: isLowTime ? '#fef2f2' : 'var(--bg-surface)',
            padding: '6px 16px',
            borderRadius: '9999px',
            border: `1px solid ${isLowTime ? '#fca5a5' : 'var(--border)'}`
          }}
        >
          <Clock size={18} className={isLowTime ? 'pulse-anim' : ''} />
          <span>{formatTime(secondsRemaining)}</span>
        </div>

        <button
          type="button"
          className="btn btn-danger"
          onClick={() => setIsSubmitModalOpen(true)}
        >
          <Send size={15} /> Submit Exam
        </button>
      </div>

      {/* Main Layout */}
      <div className="exam-layout">
        {/* Left: Question Canvas */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <span className="badge badge-primary">Q{currentIndex + 1}</span>
                <span className="badge badge-neutral">{currentQuestion.topic || currentQuestion.subject}</span>
                <span className="badge badge-neutral">{currentQuestion.type?.replace('_', ' ').toUpperCase()}</span>
                {isCurrentMarked && (
                  <span className="badge badge-warning">Marked for Review</span>
                )}
              </div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--primary)' }}>
                +{currentQuestion.marks} Marks
              </div>
            </div>

            <h2 style={{ fontSize: '1.18rem', fontWeight: 700, lineHeight: 1.45, marginBottom: 24 }}>
              {currentQuestion.title}
            </h2>

            {/* MCQ & True/False Options */}
            {isObjective && (
              <div>
                {currentQuestion.options?.map((opt) => {
                  const isSelected = currentAnswer.selectedOption === opt.id;
                  return (
                    <div
                      key={opt.id}
                      className={`option-item ${isSelected ? 'selected' : ''}`}
                      onClick={() => handleSelectOption(currentQuestion.questionId, opt.id)}
                    >
                      <div
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: '50%',
                          border: `2px solid ${isSelected ? 'var(--primary)' : '#cbd5e1'}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          marginTop: 2
                        }}
                      >
                        {isSelected && (
                          <div style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--primary)' }} />
                        )}
                      </div>
                      <div style={{ fontSize: '0.94rem', fontWeight: 500 }}>
                        {currentQuestion.type === 'mcq' && <strong style={{ marginRight: 6 }}>{opt.id}.</strong>}
                        {opt.text}
                      </div>
                    </div>
                  );
                })}
                {currentAnswer.selectedOption && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ marginTop: 6, color: 'var(--text-muted)' }}
                    onClick={() => handleSelectOption(currentQuestion.questionId, null)}
                  >
                    Clear Selection
                  </button>
                )}
              </div>
            )}

            {/* Short-Answer / Descriptive Box */}
            {!isObjective && (
              <div>
                <label className="form-label" style={{ marginBottom: 8 }}>
                  {currentQuestion.type === 'short_answer'
                    ? 'Write your concise answer below:'
                    : 'Write your detailed response below:'}
                </label>
                <textarea
                  className="form-textarea"
                  style={{ minHeight: currentQuestion.type === 'short_answer' ? 110 : 190, fontSize: '0.95rem' }}
                  placeholder="Type your response here..."
                  value={currentAnswer.descriptiveAnswer || ''}
                  onChange={(e) => handleTextChange(currentQuestion.questionId, e.target.value)}
                  onBlur={() => handleTextBlur(currentQuestion.questionId)}
                />
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
                  Automatically saved when you click outside or navigate questions.
                </div>
              </div>
            )}
          </div>

          {/* Bottom Controls */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
              borderTop: '1px solid var(--border)',
              paddingTop: 18,
              marginTop: 32
            }}
          >
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              >
                <ArrowLeft size={16} /> Previous
              </button>

              <button
                type="button"
                className={`btn ${isCurrentMarked ? 'btn-primary' : 'btn-outline'}`}
                style={isCurrentMarked ? { background: '#d97706', borderColor: '#d97706' } : { color: '#b45309', borderColor: '#fcd34d' }}
                onClick={() => handleToggleMarkForReview(currentQuestion.questionId)}
              >
                <Bookmark size={15} /> {isCurrentMarked ? 'Unmark Review' : 'Mark for Review'}
              </button>
            </div>

            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={async () => {
                  if (!isObjective) {
                    await handleTextBlur(currentQuestion.questionId);
                  }
                  setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1));
                }}
              >
                Save & Next <ArrowRight size={16} />
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-success"
                onClick={async () => {
                  if (!isObjective) {
                    await handleTextBlur(currentQuestion.questionId);
                  }
                  setIsSubmitModalOpen(true);
                }}
              >
                <Send size={15} /> Review & Submit
              </button>
            )}
          </div>
        </div>

        {/* Right: Question Palette */}
        <div>
          <div className="card">
            <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 12 }}>Question Palette</h4>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: '0.74rem', marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 12, height: 12, background: 'var(--primary)', borderRadius: 3 }} />
                <span>Answered ({totalAnswered})</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 12, height: 12, background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: 3 }} />
                <span>Pending ({questions.length - totalAnswered})</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 12, height: 12, background: '#fef3c7', border: '1px solid #f59e0b', borderRadius: 3 }} />
                <span>Review ({markedIds.length})</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 12, height: 12, background: '#7c3aed', borderRadius: 3 }} />
                <span>Ans + Review</span>
              </div>
            </div>

            <div className="question-nav-grid">
              {questions.map((q, idx) => {
                const isAnswered =
                  responses[q.questionId]?.selectedOption ||
                  responses[q.questionId]?.descriptiveAnswer?.trim();
                const isMarked = markedIds.includes(q.questionId);
                const isCurrent = idx === currentIndex;

                let statusClass = 'unanswered';
                if (isAnswered && isMarked) statusClass = 'answered-marked';
                else if (isMarked) statusClass = 'marked';
                else if (isAnswered) statusClass = 'answered';

                return (
                  <button
                    key={q.questionId}
                    type="button"
                    className={`q-badge ${isCurrent ? 'current' : ''} ${statusClass}`}
                    onClick={() => setCurrentIndex(idx)}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div style={{ borderTop: '1px solid var(--border)', marginTop: 20, paddingTop: 14, fontSize: '0.8rem', color: 'var(--text-muted)', display: 'grid', gap: 4 }}>
              <div><strong>Total Questions:</strong> {questions.length}</div>
              <div><strong>Answered:</strong> {totalAnswered} of {questions.length}</div>
              <div><strong>Marked for Review:</strong> {markedIds.length}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Submit Confirmation Modal */}
      <Modal
        isOpen={isSubmitModalOpen}
        onClose={() => setIsSubmitModalOpen(false)}
        title="Confirm Examination Submission"
      >
        <div style={{ textAlign: 'center', padding: '10px 0 16px' }}>
          <HelpCircle size={48} style={{ color: 'var(--primary)', margin: '0 auto 12px' }} />
          <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>Ready to finish the examination?</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: 6 }}>
            Once submitted, your answers will be locked and objective questions will be auto-evaluated.
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 10,
              background: '#f8fafc',
              padding: 16,
              borderRadius: 12,
              margin: '20px 0',
              textAlign: 'center'
            }}
          >
            <div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#10b981' }}>{totalAnswered}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>ANSWERED</div>
            </div>
            <div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#d97706' }}>{markedIds.length}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>REVIEW</div>
            </div>
            <div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#ef4444' }}>
                {questions.length - totalAnswered}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>UNANSWERED</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setIsSubmitModalOpen(false)}
              disabled={submitting}
            >
              Continue Exam
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => handleSubmitExam(false)}
              disabled={submitting}
            >
              {submitting ? 'Submitting...' : 'Confirm Final Submission'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import {
  Clock,
  Calendar,
  CheckCircle2,
  PlayCircle,
  FileText,
  Award,
  Search,
  RefreshCw,
  Eye
} from 'lucide-react';

export const StudentPortal = ({ activeSection = 'exams', onOpenInstructions, onResumeExam, onViewResults }) => {
  const [exams, setExams] = useState([]);
  const [history, setHistory] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'upcoming' | 'completed'
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAssignedExams = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/exams?limit=50');
      setExams(res.data.data.exams || []);
    } catch (err) {
      setError('Failed to fetch assigned examinations');
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/attempts/my-attempts');
      setHistory(res.data.data || []);
    } catch (err) {
      setError('Failed to load your result history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeSection === 'history') {
      fetchHistory();
    } else {
      fetchAssignedExams();
    }
  }, [activeSection]);

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (activeSection === 'history') {
    return (
      <div>
        <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>My Result History</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: 4 }}>
              Track your submitted attempts, scores, and detailed evaluation reports.
            </p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={fetchHistory}>
            <RefreshCw size={14} /> Refresh History
          </button>
        </div>

        {error && (
          <div style={{ padding: 14, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, color: '#b91c1c', marginBottom: 20 }}>
            {error}
          </div>
        )}

        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
            Loading your examination history...
          </div>
        ) : history.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '60px 20px' }}>
            <Award size={48} style={{ color: 'var(--text-light)', margin: '0 auto 14px' }} />
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>No Attempts Recorded Yet</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: 4 }}>
              Once you attempt an examination, your submission status and released scores will appear here.
            </p>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Examination</th>
                  <th>Attempt #</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>Score</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{item.examTitle}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{item.examCourse}</div>
                    </td>
                    <td>#{item.attemptNumber}</td>
                    <td style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                      {item.submittedAt ? new Date(item.submittedAt).toLocaleString() : 'In Progress'}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          item.status === 'evaluated'
                            ? 'badge-success'
                            : item.status === 'submitted'
                            ? 'badge-primary'
                            : item.status === 'in_progress'
                            ? 'badge-warning'
                            : 'badge-danger'
                        }`}
                      >
                        {item.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td>
                      {item.isResultReleased && item.score ? (
                        <div>
                          <strong>{item.score.totalScore}</strong> / {item.score.maxScore}{' '}
                          <span className={`badge ${item.score.passed ? 'badge-success' : 'badge-danger'}`} style={{ marginLeft: 6 }}>
                            {item.score.percentage}% ({item.score.passed ? 'PASS' : 'FAIL'})
                          </span>
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          Pending Release
                        </span>
                      )}
                    </td>
                    <td>
                      {item.isResultReleased ? (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => onViewResults(item._id)}
                        >
                          <Eye size={14} /> View Report
                        </button>
                      ) : item.status === 'in_progress' && item.examId ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => onResumeExam(item.examId)}
                        >
                          Resume
                        </button>
                      ) : (
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-light)' }}>Awaiting release</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  // Categorize exams for counts and filtering
  const categorized = exams.map((exam) => {
    const hasSubmitted =
      exam.userAttempt &&
      ['submitted', 'evaluated', 'expired'].includes(exam.userAttempt.status);
    const isInProgress = exam.userAttempt && exam.userAttempt.status === 'in_progress';
    const category = hasSubmitted || exam.isClosed ? 'completed' : exam.isActive ? 'active' : 'upcoming';
    return { ...exam, hasSubmitted, isInProgress, category };
  });

  const filteredExams = categorized.filter((exam) => {
    if (statusFilter !== 'all' && exam.category !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        exam.title.toLowerCase().includes(q) ||
        exam.course.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const activeCount = categorized.filter((e) => e.category === 'active').length;
  const upcomingCount = categorized.filter((e) => e.category === 'upcoming').length;
  const completedCount = categorized.filter((e) => e.category === 'completed').length;

  return (
    <div>
      <div style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Student Assessment Dashboard</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: 4 }}>
            View upcoming, active, and completed examinations assigned to your class.
          </p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={fetchAssignedExams}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Student Summary Cards */}
      <div className="stat-grid" style={{ marginBottom: 20 }}>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
            <PlayCircle size={22} />
          </div>
          <div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800 }}>{activeCount}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Active Exams Now</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#eef2ff', color: 'var(--primary)' }}>
            <Clock size={22} />
          </div>
          <div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800 }}>{upcomingCount}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Upcoming Scheduled</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#fffbeb', color: '#d97706' }}>
            <CheckCircle2 size={22} />
          </div>
          <div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800 }}>{completedCount}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Completed / Closed</div>
          </div>
        </div>
      </div>

      {/* Filter Tabs + Search */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div className="tabs" style={{ marginBottom: 0, borderBottom: 'none' }}>
          <button
            type="button"
            className={`tab-btn ${statusFilter === 'all' ? 'active' : ''}`}
            onClick={() => setStatusFilter('all')}
          >
            All ({categorized.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${statusFilter === 'active' ? 'active' : ''}`}
            onClick={() => setStatusFilter('active')}
          >
            Active Now ({activeCount})
          </button>
          <button
            type="button"
            className={`tab-btn ${statusFilter === 'upcoming' ? 'active' : ''}`}
            onClick={() => setStatusFilter('upcoming')}
          >
            Upcoming ({upcomingCount})
          </button>
          <button
            type="button"
            className={`tab-btn ${statusFilter === 'completed' ? 'active' : ''}`}
            onClick={() => setStatusFilter('completed')}
          >
            Completed ({completedCount})
          </button>
        </div>

        <div style={{ position: 'relative', minWidth: 240 }}>
          <Search size={15} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--text-light)' }} />
          <input
            type="text"
            className="form-input"
            style={{ paddingLeft: 34 }}
            placeholder="Search exam or course..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {error && (
        <div style={{ padding: 14, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, color: '#b91c1c', marginBottom: 20 }}>
          {error}
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
          Loading your assigned examinations...
        </div>
      ) : filteredExams.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '60px 20px' }}>
          <FileText size={48} style={{ color: 'var(--text-light)', margin: '0 auto 16px' }} />
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>No Matching Examinations</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: 4 }}>
            There are no examinations matching this filter right now.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 20 }}>
          {filteredExams.map((exam) => {
            const isResultReleased = exam.settings?.isResultReleased;

            return (
              <div
                key={exam._id}
                className="card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  borderTop: exam.isActive && !exam.hasSubmitted ? '4px solid var(--primary)' : '1px solid var(--border)'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                    <span className="badge badge-primary">{exam.course}</span>

                    {exam.hasSubmitted ? (
                      <span className="badge badge-success">
                        <CheckCircle2 size={12} /> Completed
                      </span>
                    ) : exam.isInProgress ? (
                      <span className="badge badge-warning">In Progress</span>
                    ) : exam.isActive ? (
                      <span className="badge badge-success">Active Now</span>
                    ) : exam.isUpcoming ? (
                      <span className="badge badge-neutral">Upcoming</span>
                    ) : (
                      <span className="badge badge-danger">Closed</span>
                    )}
                  </div>

                  <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 8, lineHeight: 1.3 }}>
                    {exam.title}
                  </h3>

                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 16 }}>
                    {exam.description || 'No additional description provided.'}
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 20 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Clock size={14} style={{ color: 'var(--primary)' }} />
                      <span><strong>Duration:</strong> {exam.durationMinutes} Minutes</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Calendar size={14} style={{ color: 'var(--secondary)' }} />
                      <span><strong>Window:</strong> {formatDate(exam.startTime)} – {formatDate(exam.endTime)}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Award size={14} style={{ color: '#f59e0b' }} />
                      <span>
                        <strong>Total Marks:</strong> {exam.totalMarks} | <strong>Pass:</strong> {exam.passingMarks}
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                  {exam.hasSubmitted ? (
                    isResultReleased ? (
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ width: '100%', color: 'var(--primary)', borderColor: 'var(--primary)' }}
                        onClick={() => onViewResults(exam.userAttempt._id)}
                      >
                        <Award size={15} /> View Released Results
                      </button>
                    ) : (
                      <div
                        style={{
                          textAlign: 'center',
                          fontSize: '0.8rem',
                          color: 'var(--text-muted)',
                          background: '#f8fafc',
                          padding: '8px 12px',
                          borderRadius: 8
                        }}
                      >
                        Submitted. Results pending instructor release.
                      </div>
                    )
                  ) : exam.isInProgress ? (
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ width: '100%', background: '#d97706', borderColor: '#d97706' }}
                      onClick={() => onResumeExam(exam._id)}
                    >
                      <PlayCircle size={16} /> Resume Active Exam
                    </button>
                  ) : exam.isActive ? (
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ width: '100%' }}
                      onClick={() => onOpenInstructions(exam._id)}
                    >
                      <PlayCircle size={16} /> View Instructions & Start
                    </button>
                  ) : exam.isUpcoming ? (
                    <button type="button" className="btn btn-secondary" style={{ width: '100%' }} disabled>
                      Opens {formatDate(exam.startTime)}
                    </button>
                  ) : (
                    <button type="button" className="btn btn-secondary" style={{ width: '100%' }} disabled>
                      Examination Closed
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

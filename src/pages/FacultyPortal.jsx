import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { useSocket } from '../context/SocketContext';
import {
  PlusCircle,
  BarChart3,
  Activity,
  Users,
  Search,
  CheckCircle2,
  Trash2,
  Play,
  PauseCircle,
  Edit3,
  Award,
  Radio,
  Download,
  CheckSquare,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { Modal } from '../components/Modal';
import { ConfirmModal } from '../components/ConfirmModal';

const defaultQuestionState = () => ({
  title: '',
  type: 'mcq',
  subject: 'Computer Science',
  topic: '',
  difficulty: 'medium',
  marks: 2,
  negativeMarks: 0.5,
  options: [
    { id: 'A', text: '' },
    { id: 'B', text: '' },
    { id: 'C', text: '' },
    { id: 'D', text: '' }
  ],
  correctAnswer: 'A',
  explanation: ''
});

const toLocalDateTimeInput = (dateInput) => {
  const d = new Date(dateInput);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const defaultExamState = () => ({
  title: '',
  course: '',
  description: '',
  instructions: 'Read all questions carefully. Time limit is strictly enforced.',
  durationMinutes: 60,
  passingMarks: '',
  startTime: toLocalDateTimeInput(Date.now() + 5 * 60000),
  endTime: toLocalDateTimeInput(Date.now() + 86400000),
  selectedQuestionIds: [],
  assignedGroupIds: [],
  settings: {
    randomizeQuestions: true,
    randomizeOptions: true,
    negativeMarking: false,
    defaultNegativeMarksPerQuestion: 0.5,
    allowRetake: false,
    maxRetakes: 0,
    isResultReleased: false,
    showQuestionReviewToStudent: true
  }
});

export const FacultyPortal = ({ activeSection = 'exams', onChangeSection, selectedExamId, setSelectedExamId }) => {
  const { socket } = useSocket();

  const [exams, setExams] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [questionPagination, setQuestionPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [allBankQuestions, setAllBankQuestions] = useState([]);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Filters
  const [examStatusFilter, setExamStatusFilter] = useState('all');
  const [examSearch, setExamSearch] = useState('');
  const [qSearch, setQSearch] = useState('');
  const [qTypeFilter, setQTypeFilter] = useState('');
  const [qDiffFilter, setQDiffFilter] = useState('');
  const [qPage, setQPage] = useState(1);
  const [builderQSearch, setBuilderQSearch] = useState('');

  // Question Modal (Create or Edit)
  const [isQuestionModalOpen, setIsQuestionModalOpen] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState(null);
  const [questionForm, setQuestionForm] = useState(defaultQuestionState());

  // Exam Builder (Create or Edit)
  const [editingExamId, setEditingExamId] = useState(null);
  const [examForm, setExamForm] = useState(defaultExamState());

  // Grading Modal
  const [isGradingModalOpen, setIsGradingModalOpen] = useState(false);
  const [gradingAttempt, setGradingAttempt] = useState(null);
  const [gradingEvaluations, setGradingEvaluations] = useState([]);

  // Confirm Modal
  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmLabel: 'Confirm',
    onConfirm: null
  });

  // Monitoring & Evaluation data
  const [liveEvents, setLiveEvents] = useState([]);
  const [examAttempts, setExamAttempts] = useState([]);

  // Analytics data
  const [analyticsOverview, setAnalyticsOverview] = useState(null);
  const [analyticsQuestions, setAnalyticsQuestions] = useState([]);
  const [analyticsSections, setAnalyticsSections] = useState([]);
  const [analyticsLeaderboard, setAnalyticsLeaderboard] = useState([]);

  useEffect(() => {
    fetchExams();
    fetchAllBankQuestions();
    fetchGroups();
  }, []);

  useEffect(() => {
    fetchQuestions();
  }, [qPage, qTypeFilter, qDiffFilter, qSearch]);

  useEffect(() => {
    if (!selectedExamId && exams.length > 0) {
      setSelectedExamId(exams[0]._id);
    }
  }, [exams]);

  useEffect(() => {
    if (selectedExamId && (activeSection === 'evaluation' || activeSection === 'monitoring')) {
      fetchExamAttempts(selectedExamId);
    }
    if (selectedExamId && activeSection === 'analytics') {
      loadAnalytics(selectedExamId);
    }
  }, [selectedExamId, activeSection]);

  const fetchExams = async () => {
    try {
      const res = await api.get('/exams?limit=100');
      setExams(res.data.data.exams || []);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchQuestions = async () => {
    try {
      const params = new URLSearchParams({ page: qPage, limit: 10 });
      if (qTypeFilter) params.append('type', qTypeFilter);
      if (qDiffFilter) params.append('difficulty', qDiffFilter);
      if (qSearch.trim()) params.append('search', qSearch.trim());
      const res = await api.get(`/questions?${params.toString()}`);
      setQuestions(res.data.data.questions || []);
      setQuestionPagination(res.data.data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (e) {
      console.error(e);
    }
  };

  const fetchAllBankQuestions = async () => {
    try {
      const res = await api.get('/questions?limit=100');
      setAllBankQuestions(res.data.data.questions || []);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchGroups = async () => {
    try {
      const res = await api.get('/groups');
      setGroups(res.data.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchExamAttempts = async (examId) => {
    if (!examId) return;
    try {
      const res = await api.get(`/attempts/exams/${examId}/attempts?limit=100`);
      setExamAttempts(res.data.data.attempts || []);
    } catch (e) {
      console.error(e);
    }
  };

  const loadAnalytics = async (examId) => {
    if (!examId) return;
    setLoading(true);
    setError('');
    try {
      const [overviewRes, qRes, secRes, leadRes] = await Promise.all([
        api.get(`/analytics/exams/${examId}/overview`),
        api.get(`/analytics/exams/${examId}/questions`),
        api.get(`/analytics/exams/${examId}/sections`),
        api.get(`/analytics/exams/${examId}/leaderboard`)
      ]);
      setAnalyticsOverview(overviewRes.data.data);
      setAnalyticsQuestions(qRes.data.data || []);
      setAnalyticsSections(secRes.data.data || []);
      setAnalyticsLeaderboard(leadRes.data.data || []);
    } catch (e) {
      setError('Failed to load analytics for this examination');
    } finally {
      setLoading(false);
    }
  };

  // Socket.IO Proctoring Room Listener
  useEffect(() => {
    if (!socket || !selectedExamId || activeSection !== 'monitoring') return;

    socket.emit('join:exam_monitoring', selectedExamId);

    const handleStarted = (data) => {
      setLiveEvents((prev) => [
        {
          id: Date.now() + Math.random(),
          type: 'start',
          text: `Student ${data.studentName} (${data.studentEmail}) started attempt #${data.attemptNumber}.`,
          time: new Date().toLocaleTimeString()
        },
        ...prev
      ]);
      fetchExamAttempts(selectedExamId);
    };

    const handleSubmitted = (data) => {
      setLiveEvents((prev) => [
        {
          id: Date.now() + Math.random(),
          type: 'submit',
          text: `Student ${data.studentName} submitted responses (${data.totalScore}/${data.maxScore}).`,
          time: new Date().toLocaleTimeString()
        },
        ...prev
      ]);
      fetchExamAttempts(selectedExamId);
    };

    socket.on('exam:attempt_started', handleStarted);
    socket.on('exam:attempt_submitted', handleSubmitted);

    return () => {
      socket.emit('leave:exam_monitoring', selectedExamId);
      socket.off('exam:attempt_started', handleStarted);
      socket.off('exam:attempt_submitted', handleSubmitted);
    };
  }, [socket, selectedExamId, activeSection]);

  const handleOpenCreateQuestion = () => {
    setEditingQuestionId(null);
    setQuestionForm(defaultQuestionState());
    setIsQuestionModalOpen(true);
  };

  const handleOpenEditQuestion = (q) => {
    setEditingQuestionId(q._id);
    setQuestionForm({
      title: q.title,
      type: q.type,
      subject: q.subject,
      topic: q.topic,
      difficulty: q.difficulty,
      marks: q.marks,
      negativeMarks: q.negativeMarks || 0,
      options:
        q.options && q.options.length > 0
          ? q.options.map((o) => ({ id: o.id, text: o.text }))
          : [
              { id: 'A', text: '' },
              { id: 'B', text: '' },
              { id: 'C', text: '' },
              { id: 'D', text: '' }
            ],
      correctAnswer: q.correctAnswer,
      explanation: q.explanation || ''
    });
    setIsQuestionModalOpen(true);
  };

  const handleSaveQuestion = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const payload = {
        title: questionForm.title.trim(),
        type: questionForm.type,
        subject: questionForm.subject.trim(),
        topic: questionForm.topic.trim(),
        difficulty: questionForm.difficulty,
        marks: Number(questionForm.marks),
        negativeMarks: Number(questionForm.negativeMarks || 0),
        correctAnswer: questionForm.correctAnswer,
        explanation: questionForm.explanation.trim()
      };

      if (questionForm.type === 'mcq') {
        payload.options = questionForm.options;
      } else if (questionForm.type === 'true_false') {
        payload.options = [
          { id: 'True', text: 'True' },
          { id: 'False', text: 'False' }
        ];
      } else {
        payload.options = [];
      }

      if (editingQuestionId) {
        await api.patch(`/questions/${editingQuestionId}`, payload);
        setSuccess('Question updated successfully!');
      } else {
        await api.post('/questions', payload);
        setSuccess('Question added to question bank!');
      }

      setIsQuestionModalOpen(false);
      fetchQuestions();
      fetchAllBankQuestions();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save question');
    }
  };

  const requestDeleteQuestion = (q) => {
    setConfirmState({
      isOpen: true,
      title: 'Delete Question',
      message: `Are you sure you want to permanently delete "${q.title.slice(0, 70)}..." from the Question Bank?`,
      confirmLabel: 'Delete Question',
      onConfirm: async () => {
        try {
          await api.delete(`/questions/${q._id}`);
          setSuccess('Question deleted.');
          fetchQuestions();
          fetchAllBankQuestions();
        } catch (err) {
          setError(err.response?.data?.message || 'Failed to delete question');
        } finally {
          setConfirmState((prev) => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  const handleStartNewExam = () => {
    setEditingExamId(null);
    setExamForm(defaultExamState());
    onChangeSection('create-exam');
  };

  const handleEditExam = (exam) => {
    setEditingExamId(exam._id);
    setExamForm({
      title: exam.title,
      course: exam.course,
      description: exam.description || '',
      instructions: exam.instructions || '',
      durationMinutes: exam.durationMinutes,
      passingMarks: exam.passingMarks ?? '',
      startTime: toLocalDateTimeInput(exam.startTime),
      endTime: toLocalDateTimeInput(exam.endTime),
      selectedQuestionIds: (exam.questions || []).map((q) => q.questionId?._id || q.questionId),
      assignedGroupIds: (exam.assignedGroups || []).map((g) => g._id || g),
      settings: {
        randomizeQuestions: exam.settings?.randomizeQuestions ?? true,
        randomizeOptions: exam.settings?.randomizeOptions ?? true,
        negativeMarking: exam.settings?.negativeMarking ?? false,
        defaultNegativeMarksPerQuestion: exam.settings?.defaultNegativeMarksPerQuestion ?? 0.5,
        allowRetake: exam.settings?.allowRetake ?? false,
        maxRetakes: exam.settings?.maxRetakes ?? 0,
        isResultReleased: exam.settings?.isResultReleased ?? false,
        showQuestionReviewToStudent: exam.settings?.showQuestionReviewToStudent ?? true
      }
    });
    onChangeSection('create-exam');
  };

  const handleSaveExam = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (examForm.selectedQuestionIds.length === 0) {
      setError('Please select at least one question for the examination.');
      return;
    }

    if (new Date(examForm.endTime) <= new Date(examForm.startTime)) {
      setError('End time must be after start time.');
      return;
    }

    try {
      const questionsPayload = examForm.selectedQuestionIds.map((qId) => {
        const qObj = allBankQuestions.find((q) => q._id === qId);
        return {
          questionId: qId,
          marks: qObj?.marks || 2,
          negativeMarks: qObj?.negativeMarks || 0
        };
      });

      const payload = {
        title: examForm.title.trim(),
        course: examForm.course.trim(),
        description: examForm.description.trim(),
        instructions: examForm.instructions.trim(),
        durationMinutes: Number(examForm.durationMinutes),
        startTime: new Date(examForm.startTime).toISOString(),
        endTime: new Date(examForm.endTime).toISOString(),
        assignedGroups: examForm.assignedGroupIds,
        questions: questionsPayload,
        settings: examForm.settings
      };

      if (examForm.passingMarks !== '' && examForm.passingMarks !== null) {
        payload.passingMarks = Number(examForm.passingMarks);
      }

      if (editingExamId) {
        await api.patch(`/exams/${editingExamId}`, payload);
        setSuccess('Examination updated successfully!');
      } else {
        await api.post('/exams', payload);
        setSuccess('Examination scheduled as Draft! Publish it when ready.');
      }

      setEditingExamId(null);
      setExamForm(defaultExamState());
      fetchExams();
      onChangeSection('exams');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save examination');
    }
  };

  const handlePublishExam = async (examId) => {
    setError('');
    setSuccess('');
    try {
      await api.post(`/exams/${examId}/publish`);
      setSuccess('Examination published and visible to assigned students!');
      fetchExams();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to publish examination');
    }
  };

  const handleUnpublishExam = async (examId) => {
    setError('');
    setSuccess('');
    try {
      await api.post(`/exams/${examId}/unpublish`);
      setSuccess('Examination unpublished and moved back to Draft.');
      fetchExams();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to unpublish examination');
    }
  };

  const requestDeleteExam = (exam) => {
    setConfirmState({
      isOpen: true,
      title: 'Delete Examination',
      message: `Delete "${exam.title}"? Only examinations with zero student attempts can be deleted.`,
      confirmLabel: 'Delete Exam',
      onConfirm: async () => {
        try {
          await api.delete(`/exams/${exam._id}`);
          setSuccess('Examination deleted.');
          if (selectedExamId === exam._id) setSelectedExamId(null);
          fetchExams();
        } catch (err) {
          setError(err.response?.data?.message || 'Failed to delete examination');
        } finally {
          setConfirmState((prev) => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  const handleReleaseResults = async (examId) => {
    setError('');
    setSuccess('');
    try {
      await api.post(`/exams/${examId}/release-results`, { showQuestionReview: true });
      setSuccess('Results released to students!');
      fetchExams();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to release results');
    }
  };

  const handleOpenGradingModal = (attempt) => {
    setGradingAttempt(attempt);
    const subjResponses = (attempt.responses || []).filter(
      (r) =>
        r.questionId?.type === 'descriptive' ||
        r.questionId?.type === 'short_answer' ||
        r.isCorrect === null
    );
    setGradingEvaluations(
      subjResponses.map((r) => ({
        questionId: r.questionId?._id || r.questionId,
        marksAwarded: r.marksAwarded || 0,
        feedback: r.facultyFeedback || ''
      }))
    );
    setIsGradingModalOpen(true);
  };

  const handleSubmitEvaluation = async () => {
    if (!gradingEvaluations.length) return;
    try {
      await api.post(`/attempts/${gradingAttempt._id}/evaluate-descriptive`, {
        evaluations: gradingEvaluations
      });
      setSuccess('Answers evaluated and scores recalculated!');
      setIsGradingModalOpen(false);
      fetchExamAttempts(selectedExamId);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit evaluation');
    }
  };

  const handleDownloadCsvReport = () => {
    if (!analyticsLeaderboard.length) return;
    const headers = ['Rank', 'Student Name', 'Roll No', 'Email', 'Section', 'Score', 'Max Score', 'Percentage', 'Status'];
    const rows = analyticsLeaderboard.map((item) => [
      item.rank,
      `"${item.studentName}"`,
      item.studentRollNo || 'N/A',
      item.studentEmail || '',
      `"${item.groupName}"`,
      item.totalScore,
      item.maxScore,
      `${item.percentage}%`,
      item.passed ? 'PASSED' : 'FAILED'
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `exam-analytics-${selectedExamId}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const toggleQuestionSelect = (qId) => {
    setExamForm((prev) => {
      const exists = prev.selectedQuestionIds.includes(qId);
      return {
        ...prev,
        selectedQuestionIds: exists
          ? prev.selectedQuestionIds.filter((id) => id !== qId)
          : [...prev.selectedQuestionIds, qId]
      };
    });
  };

  const toggleGroupSelect = (gId) => {
    setExamForm((prev) => {
      const exists = prev.assignedGroupIds.includes(gId);
      return {
        ...prev,
        assignedGroupIds: exists
          ? prev.assignedGroupIds.filter((id) => id !== gId)
          : [...prev.assignedGroupIds, gId]
      };
    });
  };

  const totalCalculatedMarks = examForm.selectedQuestionIds.reduce((sum, qId) => {
    const qObj = allBankQuestions.find((q) => q._id === qId);
    return sum + (qObj?.marks || 0);
  }, 0);

  const filteredExams = exams.filter((exam) => {
    if (examStatusFilter !== 'all' && exam.status !== examStatusFilter) return false;
    if (examSearch.trim()) {
      const q = examSearch.toLowerCase();
      return exam.title.toLowerCase().includes(q) || exam.course.toLowerCase().includes(q);
    }
    return true;
  });

  const filteredBuilderQuestions = allBankQuestions.filter((q) => {
    if (!builderQSearch.trim()) return true;
    const s = builderQSearch.toLowerCase();
    return (
      q.title.toLowerCase().includes(s) ||
      q.topic.toLowerCase().includes(s) ||
      q.subject.toLowerCase().includes(s)
    );
  });

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Teacher & Examiner Portal</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: 4 }}>
          Manage question banks, schedule timed exams, grade subjective answers, and monitor live sessions.
        </p>
      </div>

      {error && (
        <div style={{ padding: 12, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, color: '#b91c1c', marginBottom: 16 }}>
          {error}
        </div>
      )}
      {success && (
        <div style={{ padding: 12, background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 8, color: '#047857', marginBottom: 16 }}>
          {success}
        </div>
      )}

      {/* SECTION 1: EXAMINATIONS */}
      {activeSection === 'exams' && (
        <div>
          <div className="stat-grid" style={{ marginBottom: 20 }}>
            <div className="stat-card">
              <div className="stat-icon" style={{ background: '#eef2ff', color: 'var(--primary)' }}>
                <CheckSquare size={22} />
              </div>
              <div>
                <div style={{ fontSize: '1.45rem', fontWeight: 800 }}>{exams.length}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total Exams</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
                <Play size={22} />
              </div>
              <div>
                <div style={{ fontSize: '1.45rem', fontWeight: 800 }}>
                  {exams.filter((ex) => ex.status === 'published').length}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Published Exams</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon" style={{ background: '#eff6ff', color: 'var(--secondary)' }}>
                <Award size={22} />
              </div>
              <div>
                <div style={{ fontSize: '1.45rem', fontWeight: 800 }}>{allBankQuestions.length}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Bank Questions</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon" style={{ background: '#fffbeb', color: '#d97706' }}>
                <Users size={22} />
              </div>
              <div>
                <div style={{ fontSize: '1.45rem', fontWeight: 800 }}>{groups.length}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Assigned Classes</div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <select
                className="form-select"
                style={{ width: 'auto' }}
                value={examStatusFilter}
                onChange={(e) => setExamStatusFilter(e.target.value)}
              >
                <option value="all">All Statuses</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
              <div style={{ position: 'relative', minWidth: 220 }}>
                <Search size={15} style={{ position: 'absolute', left: 11, top: 12, color: 'var(--text-light)' }} />
                <input
                  type="text"
                  className="form-input"
                  style={{ paddingLeft: 32 }}
                  placeholder="Search exams..."
                  value={examSearch}
                  onChange={(e) => setExamSearch(e.target.value)}
                />
              </div>
            </div>

            <button type="button" className="btn btn-primary btn-sm" onClick={handleStartNewExam}>
              <PlusCircle size={14} /> Schedule New Exam
            </button>
          </div>

          {filteredExams.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
              No examinations match your filter.
            </div>
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Title & Course</th>
                    <th>Questions / Marks</th>
                    <th>Duration</th>
                    <th>Schedule Window</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredExams.map((exam) => (
                    <tr key={exam._id}>
                      <td>
                        <div style={{ fontWeight: 700 }}>{exam.title}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{exam.course}</div>
                      </td>
                      <td>
                        {exam.questions?.length || 0} Questions
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          Total: {exam.totalMarks} (Pass: {exam.passingMarks})
                        </div>
                      </td>
                      <td>{exam.durationMinutes} mins</td>
                      <td>
                        <div style={{ fontSize: '0.8rem' }}>
                          {new Date(exam.startTime).toLocaleDateString()}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {new Date(exam.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} –{' '}
                          {new Date(exam.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>
                      <td>
                        {exam.status === 'published' ? (
                          <span className="badge badge-success">Published</span>
                        ) : (
                          <span className="badge badge-warning">Draft</span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {exam.status === 'draft' ? (
                            <button
                              type="button"
                              className="btn btn-success btn-sm"
                              onClick={() => handlePublishExam(exam._id)}
                              title="Publish exam to students"
                            >
                              <Play size={12} /> Publish
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => handleUnpublishExam(exam._id)}
                              title="Move back to Draft (if no attempts)"
                            >
                              <PauseCircle size={12} /> Unpublish
                            </button>
                          )}

                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => handleEditExam(exam)}
                            title="Edit Exam"
                          >
                            <Edit3 size={12} /> Edit
                          </button>

                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => {
                              setSelectedExamId(exam._id);
                              onChangeSection('evaluation');
                            }}
                            title="Grade Attempts"
                          >
                            <CheckSquare size={12} /> Evaluate
                          </button>

                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => {
                              setSelectedExamId(exam._id);
                              setLiveEvents([]);
                              onChangeSection('monitoring');
                            }}
                            title="Open Live Proctoring"
                          >
                            <Radio size={12} style={{ color: 'var(--primary)' }} /> Live
                          </button>

                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => {
                              setSelectedExamId(exam._id);
                              onChangeSection('analytics');
                            }}
                            title="View Analytics"
                          >
                            <BarChart3 size={12} style={{ color: 'var(--secondary)' }} /> Analytics
                          </button>

                          {!exam.settings?.isResultReleased ? (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handleReleaseResults(exam._id)}
                            >
                              <Award size={12} /> Release
                            </button>
                          ) : (
                            <span className="badge badge-neutral" style={{ fontSize: '0.7rem' }}>Released</span>
                          )}

                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ color: '#ef4444' }}
                            onClick={() => requestDeleteExam(exam)}
                            title="Delete Exam"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SECTION 2: QUESTION BANK */}
      {activeSection === 'questions' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ position: 'relative', minWidth: 200 }}>
                <Search size={15} style={{ position: 'absolute', left: 11, top: 12, color: 'var(--text-light)' }} />
                <input
                  type="text"
                  className="form-input"
                  style={{ paddingLeft: 32 }}
                  placeholder="Search question, subject, topic..."
                  value={qSearch}
                  onChange={(e) => {
                    setQPage(1);
                    setQSearch(e.target.value);
                  }}
                />
              </div>

              <select
                className="form-select"
                style={{ width: 'auto' }}
                value={qTypeFilter}
                onChange={(e) => {
                  setQPage(1);
                  setQTypeFilter(e.target.value);
                }}
              >
                <option value="">All Types</option>
                <option value="mcq">MCQ</option>
                <option value="true_false">True / False</option>
                <option value="short_answer">Short Answer</option>
                <option value="descriptive">Descriptive</option>
              </select>

              <select
                className="form-select"
                style={{ width: 'auto' }}
                value={qDiffFilter}
                onChange={(e) => {
                  setQPage(1);
                  setQDiffFilter(e.target.value);
                }}
              >
                <option value="">All Difficulties</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>

            <button type="button" className="btn btn-primary btn-sm" onClick={handleOpenCreateQuestion}>
              <PlusCircle size={15} /> Add Question
            </button>
          </div>

          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: '42%' }}>Question</th>
                  <th>Type</th>
                  <th>Subject / Topic</th>
                  <th>Difficulty</th>
                  <th>Marks</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {questions.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
                      No questions match your search or filter.
                    </td>
                  </tr>
                ) : (
                  questions.map((q) => (
                    <tr key={q._id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{q.title}</div>
                        {(q.type === 'mcq' || q.type === 'true_false') && (
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
                            Answer Key: <strong>{q.correctAnswer}</strong>
                          </div>
                        )}
                      </td>
                      <td>
                        <span className="badge badge-neutral">{q.type.replace('_', ' ').toUpperCase()}</span>
                      </td>
                      <td>
                        <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>{q.subject}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{q.topic}</div>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            q.difficulty === 'easy'
                              ? 'badge-success'
                              : q.difficulty === 'hard'
                              ? 'badge-danger'
                              : 'badge-warning'
                          }`}
                        >
                          {q.difficulty}
                        </span>
                      </td>
                      <td>
                        +{q.marks} {q.negativeMarks > 0 && <span style={{ color: '#ef4444' }}>(-{q.negativeMarks})</span>}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => handleOpenEditQuestion(q)}
                            title="Edit Question"
                          >
                            <Edit3 size={13} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ color: '#ef4444' }}
                            onClick={() => requestDeleteQuestion(q)}
                            title="Delete Question"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {questionPagination.pages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, fontSize: '0.85rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>
                Page {questionPagination.page} of {questionPagination.pages} ({questionPagination.total} questions)
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={qPage <= 1}
                  onClick={() => setQPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={14} /> Prev
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={qPage >= questionPagination.pages}
                  onClick={() => setQPage((p) => p + 1)}
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION 3: EXAM BUILDER (CREATE / EDIT) */}
      {activeSection === 'create-exam' && (
        <div className="card" style={{ maxWidth: 880 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <h3 style={{ fontSize: '1.3rem', fontWeight: 800 }}>
              {editingExamId ? 'Edit Examination Schedule' : 'Create & Schedule Examination'}
            </h3>
            {editingExamId && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setEditingExamId(null);
                  setExamForm(defaultExamState());
                }}
              >
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSaveExam}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div className="form-group">
                <label className="form-label">Examination Title *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. CS301 - Mid-Term Assessment"
                  required
                  value={examForm.title}
                  onChange={(e) => setExamForm({ ...examForm, title: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Course Code / Name *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. CS301 - Data Structures"
                  required
                  value={examForm.course}
                  onChange={(e) => setExamForm({ ...examForm, course: e.target.value })}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Brief summary of topics covered"
                  value={examForm.description}
                  onChange={(e) => setExamForm({ ...examForm, description: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Passing Marks (Optional — defaults to 40%)</label>
                <input
                  type="number"
                  className="form-input"
                  min="0"
                  placeholder={`Auto (~${Math.round(totalCalculatedMarks * 0.4)})`}
                  value={examForm.passingMarks}
                  onChange={(e) => setExamForm({ ...examForm, passingMarks: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Candidate Instructions</label>
              <textarea
                className="form-textarea"
                style={{ minHeight: 72 }}
                value={examForm.instructions}
                onChange={(e) => setExamForm({ ...examForm, instructions: e.target.value })}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
              <div className="form-group">
                <label className="form-label">Duration (Minutes) *</label>
                <input
                  type="number"
                  className="form-input"
                  min="1"
                  max="720"
                  required
                  value={examForm.durationMinutes}
                  onChange={(e) => setExamForm({ ...examForm, durationMinutes: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Start Time *</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  required
                  value={examForm.startTime}
                  onChange={(e) => setExamForm({ ...examForm, startTime: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">End Time *</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  required
                  value={examForm.endTime}
                  onChange={(e) => setExamForm({ ...examForm, endTime: e.target.value })}
                />
              </div>
            </div>

            {/* Academic Groups */}
            <div className="form-group">
              <label className="form-label">Assign to Classes / Sections:</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {groups.map((g) => {
                  const isChecked = examForm.assignedGroupIds.includes(g._id);
                  return (
                    <button
                      type="button"
                      key={g._id}
                      className={`btn btn-sm ${isChecked ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => toggleGroupSelect(g._id)}
                    >
                      <Users size={13} /> {g.name} ({g.code})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Question Selector */}
            <div className="form-group" style={{ marginTop: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                <label className="form-label" style={{ margin: 0 }}>
                  Select Questions ({examForm.selectedQuestionIds.length} Selected)
                </label>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input
                    type="text"
                    className="form-input"
                    style={{ width: 200, padding: '5px 10px', fontSize: '0.8rem' }}
                    placeholder="Filter bank..."
                    value={builderQSearch}
                    onChange={(e) => setBuilderQSearch(e.target.value)}
                  />
                  <span className="badge badge-primary" style={{ fontSize: '0.82rem' }}>
                    Total Marks: {totalCalculatedMarks}
                  </span>
                </div>
              </div>

              <div
                style={{
                  maxHeight: 240,
                  overflowY: 'auto',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: 10,
                  background: '#f8fafc'
                }}
              >
                {filteredBuilderQuestions.map((q) => {
                  const isSelected = examForm.selectedQuestionIds.includes(q._id);
                  return (
                    <div
                      key={q._id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 12px',
                        background: isSelected ? '#eef2ff' : '#ffffff',
                        border: `1px solid ${isSelected ? 'var(--primary)' : 'var(--border)'}`,
                        borderRadius: 6,
                        marginBottom: 6,
                        cursor: 'pointer'
                      }}
                      onClick={() => toggleQuestionSelect(q._id)}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <input type="checkbox" checked={isSelected} readOnly />
                        <div>
                          <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>{q.title}</div>
                          <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                            {q.subject} • {q.topic}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                        <span className="badge badge-neutral">{q.type.replace('_', ' ')}</span>
                        <span className="badge badge-primary">+{q.marks}M</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Settings */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, margin: '18px 0' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem' }}>
                <input
                  type="checkbox"
                  checked={examForm.settings.randomizeQuestions}
                  onChange={(e) =>
                    setExamForm({
                      ...examForm,
                      settings: { ...examForm.settings, randomizeQuestions: e.target.checked }
                    })
                  }
                />
                Randomize Question Order
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem' }}>
                <input
                  type="checkbox"
                  checked={examForm.settings.randomizeOptions}
                  onChange={(e) =>
                    setExamForm({
                      ...examForm,
                      settings: { ...examForm.settings, randomizeOptions: e.target.checked }
                    })
                  }
                />
                Randomize MCQ Options
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem' }}>
                <input
                  type="checkbox"
                  checked={examForm.settings.negativeMarking}
                  onChange={(e) =>
                    setExamForm({
                      ...examForm,
                      settings: { ...examForm.settings, negativeMarking: e.target.checked }
                    })
                  }
                />
                Enable Negative Marking
              </label>

              {examForm.settings.negativeMarking && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem' }}>
                  <span>Default Penalty:</span>
                  <input
                    type="number"
                    className="form-input"
                    style={{ width: 90, padding: '5px 8px' }}
                    min="0"
                    step="0.25"
                    value={examForm.settings.defaultNegativeMarksPerQuestion}
                    onChange={(e) =>
                      setExamForm({
                        ...examForm,
                        settings: {
                          ...examForm.settings,
                          defaultNegativeMarksPerQuestion: Number(e.target.value)
                        }
                      })
                    }
                  />
                </div>
              )}

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem' }}>
                <input
                  type="checkbox"
                  checked={examForm.settings.allowRetake}
                  onChange={(e) =>
                    setExamForm({
                      ...examForm,
                      settings: { ...examForm.settings, allowRetake: e.target.checked, maxRetakes: e.target.checked ? 1 : 0 }
                    })
                  }
                />
                Allow Retake (1 retry)
              </label>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: 12 }}>
              {editingExamId ? 'Update Examination Schedule' : 'Save Examination Schedule'}
            </button>
          </form>
        </div>
      )}

      {/* SECTION 4: EVALUATION QUEUE */}
      {activeSection === 'evaluation' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <label className="form-label" style={{ margin: 0 }}>Select Examination:</label>
              <select
                className="form-select"
                style={{ width: 320 }}
                value={selectedExamId || ''}
                onChange={(e) => setSelectedExamId(e.target.value)}
              >
                {exams.map((ex) => (
                  <option key={ex._id} value={ex._id}>{ex.title}</option>
                ))}
              </select>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => fetchExamAttempts(selectedExamId)}>
              Refresh Attempts
            </button>
          </div>

          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Attempt #</th>
                  <th>Status</th>
                  <th>Current Score</th>
                  <th>Pending Manual Grade</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {examAttempts.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
                      No student attempts recorded for this examination yet.
                    </td>
                  </tr>
                ) : (
                  examAttempts.map((att) => {
                    const pendingCount = (att.responses || []).filter((r) => r.isCorrect === null).length;
                    const hasSubjective = (att.responses || []).some(
                      (r) =>
                        r.questionId?.type === 'descriptive' ||
                        r.questionId?.type === 'short_answer' ||
                        r.isCorrect === null
                    );

                    return (
                      <tr key={att._id}>
                        <td>
                          <strong>{att.studentId?.name}</strong>
                          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                            {att.studentId?.studentId || att.studentId?.email}
                          </div>
                        </td>
                        <td>#{att.attemptNumber}</td>
                        <td>
                          <span
                            className={`badge ${
                              att.status === 'evaluated'
                                ? 'badge-success'
                                : att.status === 'submitted'
                                ? 'badge-primary'
                                : 'badge-warning'
                            }`}
                          >
                            {att.status}
                          </span>
                        </td>
                        <td>
                          <strong>{att.score?.totalScore}</strong> / {att.score?.maxScore} ({att.score?.percentage}%)
                        </td>
                        <td>
                          {pendingCount > 0 ? (
                            <span className="badge badge-warning">{pendingCount} Pending</span>
                          ) : (
                            <span className="badge badge-success">All Graded</span>
                          )}
                        </td>
                        <td>
                          {hasSubjective ? (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handleOpenGradingModal(att)}
                            >
                              <CheckSquare size={13} /> Grade Answers
                            </button>
                          ) : (
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Objective Only</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECTION 5: LIVE PROCTORING */}
      {activeSection === 'monitoring' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="badge badge-danger">
                  <Radio size={12} className="pulse-anim" /> LIVE PROCTOR ROOM
                </span>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Real-time Session Monitoring</h3>
              </div>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: 4 }}>
                Listening to live Socket.IO events for the selected examination.
              </p>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <select
                className="form-select"
                style={{ width: 260 }}
                value={selectedExamId || ''}
                onChange={(e) => setSelectedExamId(e.target.value)}
              >
                {exams.map((ex) => (
                  <option key={ex._id} value={ex._id}>{ex.title}</option>
                ))}
              </select>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => fetchExamAttempts(selectedExamId)}>
                Refresh
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20 }}>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Roll No</th>
                    <th>Status</th>
                    <th>Score</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {examAttempts.length === 0 ? (
                    <tr>
                      <td colSpan="5" style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                        No students have initiated an attempt yet.
                      </td>
                    </tr>
                  ) : (
                    examAttempts.map((att) => (
                      <tr key={att._id}>
                        <td>
                          <strong>{att.studentId?.name}</strong>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{att.studentId?.email}</div>
                        </td>
                        <td>{att.studentId?.studentId || 'N/A'}</td>
                        <td>
                          <span
                            className={`badge ${
                              att.status === 'in_progress'
                                ? 'badge-warning'
                                : att.status === 'evaluated'
                                ? 'badge-success'
                                : 'badge-primary'
                            }`}
                          >
                            {att.status}
                          </span>
                        </td>
                        <td>
                          <strong>{att.score?.totalScore}</strong> / {att.score?.maxScore}
                        </td>
                        <td>
                          {att.responses?.some(
                            (r) =>
                              r.questionId?.type === 'descriptive' ||
                              r.questionId?.type === 'short_answer' ||
                              r.isCorrect === null
                          ) && (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => handleOpenGradingModal(att)}
                            >
                              Grade
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="card">
              <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Activity size={16} style={{ color: 'var(--primary)' }} /> Live Event Stream
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 380, overflowY: 'auto' }}>
                {liveEvents.length === 0 ? (
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', padding: '40px 0' }}>
                    Awaiting live candidate actions...
                  </div>
                ) : (
                  liveEvents.map((ev) => (
                    <div
                      key={ev.id}
                      style={{
                        padding: 10,
                        background: '#f8fafc',
                        borderLeft: `3px solid ${ev.type === 'submit' ? '#10b981' : '#4f46e5'}`,
                        borderRadius: 6,
                        fontSize: '0.8rem'
                      }}
                    >
                      <div>{ev.text}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 2 }}>{ev.time}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 6: ANALYTICS & REPORTS */}
      {activeSection === 'analytics' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <label className="form-label" style={{ margin: 0 }}>Examination:</label>
              <select
                className="form-select"
                style={{ width: 320 }}
                value={selectedExamId || ''}
                onChange={(e) => setSelectedExamId(e.target.value)}
              >
                {exams.map((ex) => (
                  <option key={ex._id} value={ex._id}>{ex.title}</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={!analyticsLeaderboard.length}
                onClick={handleDownloadCsvReport}
              >
                <Download size={14} /> Export CSV Report
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => loadAnalytics(selectedExamId)}>
                Refresh
              </button>
            </div>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>Loading analytics...</div>
          ) : (
            <>
              {analyticsOverview && (
                <div className="stat-grid">
                  <div className="stat-card">
                    <div className="stat-icon" style={{ background: '#e0e7ff', color: 'var(--primary)' }}>
                      <Users size={24} />
                    </div>
                    <div>
                      <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{analyticsOverview.totalSubmissions}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total Submissions</div>
                    </div>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon" style={{ background: '#ecfdf5', color: '#10b981' }}>
                      <CheckCircle2 size={24} />
                    </div>
                    <div>
                      <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{analyticsOverview.passRatePercentage}%</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        Pass Rate ({analyticsOverview.passedCount} Passed)
                      </div>
                    </div>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon" style={{ background: '#eff6ff', color: 'var(--secondary)' }}>
                      <Award size={24} />
                    </div>
                    <div>
                      <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{analyticsOverview.averageScore}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        Avg Marks (Max: {analyticsOverview.highestScore})
                      </div>
                    </div>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
                      <Activity size={24} />
                    </div>
                    <div>
                      <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{analyticsOverview.activeAttemptsCount}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Active Attempts</div>
                    </div>
                  </div>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 20, marginBottom: 24 }}>
                <div className="card">
                  <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 12 }}>Question-Wise Analysis</h4>
                  <div className="table-container">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Question</th>
                          <th>Attempts</th>
                          <th>Accuracy</th>
                        </tr>
                      </thead>
                      <tbody>
                        {analyticsQuestions.map((q) => (
                          <tr key={q.questionId}>
                            <td>
                              <div style={{ fontWeight: 600, fontSize: '0.82rem' }}>{q.title}</div>
                              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{q.topic}</div>
                            </td>
                            <td>{q.totalAttempts}</td>
                            <td>
                              <strong style={{ color: q.accuracyRatePercentage < 50 ? '#ef4444' : '#10b981' }}>
                                {q.accuracyRatePercentage}%
                              </strong>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="card">
                  <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 12 }}>Section-Wise Performance</h4>
                  <div className="table-container">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Section</th>
                          <th>Submissions</th>
                          <th>Avg Score</th>
                          <th>Pass Rate</th>
                        </tr>
                      </thead>
                      <tbody>
                        {analyticsSections.map((sec) => (
                          <tr key={sec.groupCode}>
                            <td>
                              <strong>{sec.groupName}</strong>
                              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{sec.groupCode}</div>
                            </td>
                            <td>{sec.totalSubmissions}</td>
                            <td>{sec.averageScore}</td>
                            <td>
                              <span className="badge badge-success">{sec.passRatePercentage}%</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="card">
                <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 12 }}>Student Rank Leaderboard</h4>
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Rank</th>
                        <th>Student</th>
                        <th>Roll No</th>
                        <th>Section</th>
                        <th>Score</th>
                        <th>Percentage</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analyticsLeaderboard.map((item) => (
                        <tr key={item._id}>
                          <td><strong>#{item.rank}</strong></td>
                          <td><strong>{item.studentName}</strong></td>
                          <td>{item.studentRollNo || 'N/A'}</td>
                          <td>{item.groupName}</td>
                          <td><strong>{item.totalScore}</strong> / {item.maxScore}</td>
                          <td>{item.percentage}%</td>
                          <td>
                            <span className={`badge ${item.passed ? 'badge-success' : 'badge-danger'}`}>
                              {item.passed ? 'PASSED' : 'FAILED'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* MODAL: CREATE / EDIT QUESTION */}
      <Modal
        isOpen={isQuestionModalOpen}
        onClose={() => setIsQuestionModalOpen(false)}
        title={editingQuestionId ? 'Edit Question' : 'Add Question to Question Bank'}
      >
        <form onSubmit={handleSaveQuestion}>
          <div className="form-group">
            <label className="form-label">Question Text *</label>
            <textarea
              className="form-textarea"
              placeholder="Enter question statement..."
              required
              value={questionForm.title}
              onChange={(e) => setQuestionForm({ ...questionForm, title: e.target.value })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Question Type</label>
              <select
                className="form-select"
                value={questionForm.type}
                onChange={(e) => {
                  const nextType = e.target.value;
                  setQuestionForm((prev) => ({
                    ...prev,
                    type: nextType,
                    correctAnswer:
                      nextType === 'true_false'
                        ? 'True'
                        : nextType === 'mcq'
                        ? 'A'
                        : ''
                  }));
                }}
              >
                <option value="mcq">Multiple Choice (MCQ)</option>
                <option value="true_false">True / False</option>
                <option value="short_answer">Short Answer</option>
                <option value="descriptive">Descriptive / Long Answer</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Difficulty</label>
              <select
                className="form-select"
                value={questionForm.difficulty}
                onChange={(e) => setQuestionForm({ ...questionForm, difficulty: e.target.value })}
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Subject *</label>
              <input
                type="text"
                className="form-input"
                required
                value={questionForm.subject}
                onChange={(e) => setQuestionForm({ ...questionForm, subject: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Topic *</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Trees, Paging"
                required
                value={questionForm.topic}
                onChange={(e) => setQuestionForm({ ...questionForm, topic: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Marks *</label>
              <input
                type="number"
                className="form-input"
                min="0.5"
                step="0.5"
                required
                value={questionForm.marks}
                onChange={(e) => setQuestionForm({ ...questionForm, marks: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Negative Marks</label>
              <input
                type="number"
                className="form-input"
                min="0"
                step="0.25"
                value={questionForm.negativeMarks}
                onChange={(e) => setQuestionForm({ ...questionForm, negativeMarks: e.target.value })}
              />
            </div>
          </div>

          {questionForm.type === 'mcq' && (
            <div style={{ marginBottom: 14 }}>
              <label className="form-label">Options & Correct Answer</label>
              {questionForm.options.map((opt, idx) => (
                <div key={opt.id} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <span style={{ fontWeight: 700, width: 24 }}>{opt.id}.</span>
                  <input
                    type="text"
                    className="form-input"
                    placeholder={`Option ${opt.id} text`}
                    required
                    value={opt.text}
                    onChange={(e) => {
                      const updated = [...questionForm.options];
                      updated[idx] = { ...updated[idx], text: e.target.value };
                      setQuestionForm({ ...questionForm, options: updated });
                    }}
                  />
                  <input
                    type="radio"
                    name="correctAnswerSelect"
                    checked={questionForm.correctAnswer === opt.id}
                    onChange={() => setQuestionForm({ ...questionForm, correctAnswer: opt.id })}
                  />
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Correct</span>
                </div>
              ))}
            </div>
          )}

          {questionForm.type === 'true_false' && (
            <div className="form-group">
              <label className="form-label">Correct Answer *</label>
              <select
                className="form-select"
                value={questionForm.correctAnswer}
                onChange={(e) => setQuestionForm({ ...questionForm, correctAnswer: e.target.value })}
              >
                <option value="True">True</option>
                <option value="False">False</option>
              </select>
            </div>
          )}

          {(questionForm.type === 'descriptive' || questionForm.type === 'short_answer') && (
            <div className="form-group">
              <label className="form-label">Evaluation Rubric / Model Answer *</label>
              <textarea
                className="form-textarea"
                placeholder="Key points or model answer for manual grading..."
                required
                value={questionForm.correctAnswer}
                onChange={(e) => setQuestionForm({ ...questionForm, correctAnswer: e.target.value })}
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Explanation (Shown on review)</label>
            <input
              type="text"
              className="form-input"
              placeholder="Why this answer is correct..."
              value={questionForm.explanation}
              onChange={(e) => setQuestionForm({ ...questionForm, explanation: e.target.value })}
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 8 }}>
            {editingQuestionId ? 'Update Question' : 'Save Question'}
          </button>
        </form>
      </Modal>

      {/* MODAL: GRADE SUBJECTIVE ANSWERS */}
      <Modal
        isOpen={isGradingModalOpen}
        onClose={() => setIsGradingModalOpen(false)}
        title={`Grade Responses — ${gradingAttempt?.studentId?.name || 'Student'}`}
      >
        <div>
          {(gradingAttempt?.responses || [])
            .filter(
              (r) =>
                r.questionId?.type === 'descriptive' ||
                r.questionId?.type === 'short_answer' ||
                r.isCorrect === null
            )
            .map((resp, idx) => {
              const qId = resp.questionId?._id || resp.questionId;
              const evalObj = gradingEvaluations.find((ev) => ev.questionId === qId) || {
                marksAwarded: 0,
                feedback: ''
              };

              return (
                <div key={idx} style={{ padding: 14, background: '#f8fafc', borderRadius: 8, marginBottom: 14, border: '1px solid var(--border)' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', marginBottom: 6 }}>
                    Q: {resp.questionId?.title || 'Subjective Question'}
                  </div>

                  {resp.questionId?.correctAnswer && (
                    <div style={{ fontSize: '0.78rem', color: '#047857', background: '#ecfdf5', padding: '6px 10px', borderRadius: 6, marginBottom: 8 }}>
                      <strong>Model Rubric:</strong> {resp.questionId.correctAnswer}
                    </div>
                  )}

                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                    Student Response:
                  </div>
                  <div style={{ padding: 10, background: '#fff', border: '1px solid var(--border)', borderRadius: 6, fontSize: '0.88rem', marginBottom: 12 }}>
                    {resp.descriptiveAnswer || <em>No answer submitted</em>}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '130px 1fr', gap: 10 }}>
                    <div>
                      <label className="form-label">Marks (Max {resp.maxMarks}):</label>
                      <input
                        type="number"
                        className="form-input"
                        min="0"
                        max={resp.maxMarks}
                        step="0.5"
                        value={evalObj.marksAwarded}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setGradingEvaluations((prev) =>
                            prev.map((item) =>
                              item.questionId === qId ? { ...item, marksAwarded: val } : item
                            )
                          );
                        }}
                      />
                    </div>
                    <div>
                      <label className="form-label">Feedback for Student:</label>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Constructive remarks..."
                        value={evalObj.feedback}
                        onChange={(e) => {
                          const val = e.target.value;
                          setGradingEvaluations((prev) =>
                            prev.map((item) =>
                              item.questionId === qId ? { ...item, feedback: val } : item
                            )
                          );
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}

          <button type="button" className="btn btn-primary" style={{ width: '100%', marginTop: 8 }} onClick={handleSubmitEvaluation}>
            Submit Evaluation & Update Score
          </button>
        </div>
      </Modal>

      <ConfirmModal
        isOpen={confirmState.isOpen}
        onClose={() => setConfirmState((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={confirmState.onConfirm}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
      />
    </div>
  );
};

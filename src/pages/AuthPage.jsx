import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import {
  GraduationCap,
  Shield,
  UserCheck,
  BookOpen,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  KeyRound
} from 'lucide-react';

export const AuthPage = ({ initialMode = 'login', onBackHome }) => {
  const { login, register, quickLogin } = useAuth();
  const [mode, setMode] = useState(initialMode); // 'login' | 'register' | 'forgot' | 'reset'
  const [groups, setGroups] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
    studentId: '',
    facultyId: '',
    academicGroup: ''
  });
  const [resetData, setResetData] = useState({
    email: '',
    token: '',
    newPassword: ''
  });
  const [demoTokenHint, setDemoTokenHint] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setError('');
    setSuccess('');
  }, [initialMode]);

  useEffect(() => {
    const fetchPublicGroups = async () => {
      try {
        const res = await api.get('/groups/public');
        setGroups(res.data.data || []);
      } catch (e) {
        // Ignore if groups fail to load on public screen
      }
    };
    fetchPublicGroups();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if ((mode === 'register' && formData.password.length < 6) || (mode === 'reset' && resetData.newPassword.length < 6)) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        await login(formData.email, formData.password);
      } else if (mode === 'register') {
        const payload = {
          name: formData.name.trim(),
          email: formData.email.trim(),
          password: formData.password,
          role: formData.role
        };
        if (formData.role === 'student') {
          if (formData.studentId.trim()) payload.studentId = formData.studentId.trim();
          if (formData.academicGroup) payload.academicGroup = formData.academicGroup;
        } else if (formData.role === 'faculty' && formData.facultyId.trim()) {
          payload.facultyId = formData.facultyId.trim();
        }
        await register(payload);
      } else if (mode === 'forgot') {
        const res = await api.post('/auth/forgot-password', { email: resetData.email.trim() });
        const tokenPreview = res.data?.data?.demoResetToken || '';
        setDemoTokenHint(tokenPreview);
        setResetData((prev) => ({ ...prev, token: tokenPreview }));
        setSuccess(res.data.message || 'Reset code generated.');
        setMode('reset');
      } else if (mode === 'reset') {
        const res = await api.post('/auth/reset-password', {
          email: resetData.email.trim(),
          token: resetData.token.trim(),
          newPassword: resetData.newPassword
        });
        setSuccess(res.data.message || 'Password reset successfully! Please sign in.');
        setFormData((prev) => ({ ...prev, email: resetData.email.trim(), password: '' }));
        setDemoTokenHint('');
        setMode('login');
      }
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      if (Array.isArray(apiErrors) && apiErrors.length > 0) {
        setError(apiErrors.map((item) => item.message).join(' '));
      } else {
        setError(err.response?.data?.message || 'Request failed. Please check your inputs.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleQuick = async (role) => {
    setError('');
    setLoading(true);
    try {
      await quickLogin(role);
    } catch (err) {
      setError('Quick login failed. Make sure database is seeded.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #f8fafc 0%, #e0e7ff 100%)',
        padding: 20
      }}
    >
      <div
        className="card"
        style={{
          maxWidth: 500,
          width: '100%',
          padding: 36,
          boxShadow: '0 25px 50px -12px rgba(79, 70, 229, 0.15)'
        }}
      >
        {onBackHome && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ marginBottom: 16 }}
            onClick={onBackHome}
          >
            <ArrowLeft size={14} /> Back to Home
          </button>
        )}

        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div
            style={{
              width: 56,
              height: 56,
              margin: '0 auto 12px',
              background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
              borderRadius: 14,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white'
            }}
          >
            {mode === 'forgot' || mode === 'reset' ? <KeyRound size={28} /> : <GraduationCap size={32} />}
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>
            {mode === 'login' && 'Sign In to ExamPortal'}
            {mode === 'register' && 'Create Your Account'}
            {mode === 'forgot' && 'Forgot Password'}
            {mode === 'reset' && 'Reset Password'}
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: 4 }}>
            Online Examination & Assessment Management Platform
          </p>
        </div>

        {/* Quick Demo Login Buttons */}
        {(mode === 'login' || mode === 'register') && (
          <div style={{ marginBottom: 22, padding: 14, background: '#f8fafc', borderRadius: 12, border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 10, letterSpacing: '0.05em' }}>
              Instant Demo Sign-in:
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ fontSize: '0.78rem', background: '#fff' }}
                onClick={() => handleQuick('admin')}
                disabled={loading}
              >
                <Shield size={13} style={{ color: '#ef4444' }} /> Admin
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ fontSize: '0.78rem', background: '#fff' }}
                onClick={() => handleQuick('faculty')}
                disabled={loading}
              >
                <BookOpen size={13} style={{ color: '#4f46e5' }} /> Teacher
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ fontSize: '0.78rem', background: '#fff' }}
                onClick={() => handleQuick('student')}
                disabled={loading}
              >
                <UserCheck size={13} style={{ color: '#10b981' }} /> Student
              </button>
            </div>
          </div>
        )}

        {error && (
          <div
            style={{
              padding: '10px 14px',
              background: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: 8,
              color: '#b91c1c',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginBottom: 16
            }}
          >
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div
            style={{
              padding: '10px 14px',
              background: '#ecfdf5',
              border: '1px solid #a7f3d0',
              borderRadius: 8,
              color: '#047857',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginBottom: 16
            }}
          >
            <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
            <span>{success}</span>
          </div>
        )}

        {demoTokenHint && mode === 'reset' && (
          <div
            style={{
              padding: '10px 14px',
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              borderRadius: 8,
              color: '#1e40af',
              fontSize: '0.83rem',
              marginBottom: 16
            }}
          >
            Demo Reset Code: <strong style={{ fontFamily: 'monospace', fontSize: '0.95rem' }}>{demoTokenHint}</strong>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {(mode === 'login' || mode === 'register') && (
            <>
              {mode === 'register' && (
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Aarav Mehta"
                    required
                    minLength={2}
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Email Address *</label>
                <input
                  type="email"
                  className="form-input"
                  placeholder="e.g. rahul.verma@student.edu"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>

              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label className="form-label">Password *</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setResetData({ email: formData.email, token: '', newPassword: '' });
                        setError('');
                        setSuccess('');
                        setMode('forgot');
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--primary)',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        marginBottom: 6
                      }}
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  className="form-input"
                  placeholder="Minimum 6 characters"
                  required
                  minLength={6}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
              </div>

              {mode === 'register' && (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div className="form-group">
                      <label className="form-label">Register As</label>
                      <select
                        className="form-select"
                        value={formData.role}
                        onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                      >
                        <option value="student">Student</option>
                        <option value="faculty">Teacher / Faculty</option>
                      </select>
                    </div>

                    {formData.role === 'student' ? (
                      <div className="form-group">
                        <label className="form-label">Roll / Student ID</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g. 2026CSE099"
                          value={formData.studentId}
                          onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
                        />
                      </div>
                    ) : (
                      <div className="form-group">
                        <label className="form-label">Faculty ID</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g. FAC-CSE-010"
                          value={formData.facultyId}
                          onChange={(e) => setFormData({ ...formData, facultyId: e.target.value })}
                        />
                      </div>
                    )}
                  </div>

                  {formData.role === 'student' && groups.length > 0 && (
                    <div className="form-group">
                      <label className="form-label">Class / Academic Section</label>
                      <select
                        className="form-select"
                        value={formData.academicGroup}
                        onChange={(e) => setFormData({ ...formData, academicGroup: e.target.value })}
                      >
                        <option value="">Select your class/section (optional)</option>
                        {groups.map((g) => (
                          <option key={g._id} value={g._id}>
                            {g.name} ({g.code})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {mode === 'forgot' && (
            <div className="form-group">
              <label className="form-label">Registered Email Address *</label>
              <input
                type="email"
                className="form-input"
                placeholder="Enter your account email"
                required
                value={resetData.email}
                onChange={(e) => setResetData({ ...resetData, email: e.target.value })}
              />
            </div>
          )}

          {mode === 'reset' && (
            <>
              <div className="form-group">
                <label className="form-label">Email Address *</label>
                <input
                  type="email"
                  className="form-input"
                  required
                  value={resetData.email}
                  onChange={(e) => setResetData({ ...resetData, email: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Reset Code *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="6-character reset code"
                  required
                  value={resetData.token}
                  onChange={(e) => setResetData({ ...resetData, token: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">New Password *</label>
                <input
                  type="password"
                  className="form-input"
                  placeholder="Minimum 6 characters"
                  required
                  minLength={6}
                  value={resetData.newPassword}
                  onChange={(e) => setResetData({ ...resetData, newPassword: e.target.value })}
                />
              </div>
            </>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 8 }}
            disabled={loading}
          >
            {loading
              ? 'Processing...'
              : mode === 'login'
              ? 'Sign In'
              : mode === 'register'
              ? 'Create Account'
              : mode === 'forgot'
              ? 'Send Reset Code'
              : 'Reset Password'}
            <ArrowRight size={16} />
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: 20, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          {mode === 'login' && (
            <>
              Don't have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                  setSuccess('');
                }}
                style={{ background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 700, cursor: 'pointer' }}
              >
                Sign Up
              </button>
            </>
          )}
          {mode === 'register' && (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setSuccess('');
                }}
                style={{ background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 700, cursor: 'pointer' }}
              >
                Sign In
              </button>
            </>
          )}
          {(mode === 'forgot' || mode === 'reset') && (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setSuccess('');
              }}
              style={{ background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 700, cursor: 'pointer' }}
            >
              Back to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

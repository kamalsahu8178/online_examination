import React from 'react';
import { useAuth } from '../context/AuthContext';
import {
  GraduationCap,
  Shield,
  BookOpen,
  UserCheck,
  Clock,
  CheckCircle2,
  BarChart3,
  Lock,
  Radio,
  ArrowRight,
  Layers,
  Award
} from 'lucide-react';

export const LandingPage = ({ onGoToAuth }) => {
  const { quickLogin } = useAuth();
  const [loadingRole, setLoadingRole] = React.useState(null);
  const [error, setError] = React.useState('');

  const handleQuickDemo = async (role) => {
    setError('');
    setLoadingRole(role);
    try {
      await quickLogin(role);
    } catch (err) {
      setError('Demo sign-in failed. Ensure the database has been seeded.');
    } finally {
      setLoadingRole(null);
    }
  };

  const modules = [
    {
      icon: BookOpen,
      title: 'Multi-Format Question Bank',
      desc: 'Create and organize MCQ, True/False, Short-Answer, and Descriptive questions tagged by subject, topic, and difficulty.'
    },
    {
      icon: Clock,
      title: 'Timed Exams & Mark for Review',
      desc: 'Server-enforced timing windows, question palette navigation, mark-for-review flags, auto-save, and timeout auto-submit.'
    },
    {
      icon: CheckCircle2,
      title: 'Auto & Manual Evaluation',
      desc: 'Instant auto-grading for objective questions with negative marking support plus a dedicated teacher grading queue.'
    },
    {
      icon: Radio,
      title: 'Live Socket.IO Proctoring',
      desc: 'Real-time proctoring stream notifying faculty as candidates start, save progress, and submit examinations.'
    },
    {
      icon: BarChart3,
      title: 'Performance & Analytics',
      desc: 'MongoDB aggregation pipelines for exam pass rates, question accuracy, section comparisons, and CSV/printable reports.'
    },
    {
      icon: Lock,
      title: 'RBAC & Audit Trails',
      desc: 'Strict role separation for Admin, Teacher/Faculty, and Student with bcrypt hashing, JWT rotation, and tamper-evident logs.'
    }
  ];

  const workflow = [
    'Teacher builds question bank',
    'Schedules exam & assigns class',
    'Student reads instructions & starts',
    'Auto-save & Mark for Review',
    'Submit or timer auto-submit',
    'Auto-eval + Teacher grading',
    'Results & analytics published'
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(180deg, #f8fafc 0%, #eef2ff 45%, #f8fafc 100%)' }}>
      {/* Top Bar */}
      <header
        style={{
          background: 'rgba(255,255,255,0.9)',
          backdropFilter: 'blur(8px)',
          borderBottom: '1px solid var(--border)',
          position: 'sticky',
          top: 0,
          zIndex: 50
        }}
      >
        <div className="navbar-inner">
          <div className="brand">
            <div className="brand-icon">
              <GraduationCap size={22} />
            </div>
            <div>
              <div style={{ lineHeight: 1.1 }}>ExamPortal</div>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                Online Examination & Assessment Platform
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => onGoToAuth('login')}>
              Sign In
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => onGoToAuth('register')}>
              Create Account <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section style={{ maxWidth: 1200, margin: '0 auto', padding: '56px 24px 36px', textAlign: 'center' }}>
        <span className="badge badge-primary" style={{ marginBottom: 16 }}>
          Full-Stack Capstone Assessment Platform
        </span>
        <h1
          style={{
            fontSize: 'clamp(2rem, 4.5vw, 3.1rem)',
            fontWeight: 800,
            lineHeight: 1.15,
            color: 'var(--text-main)',
            maxWidth: 820,
            margin: '0 auto 16px'
          }}
        >
          Secure Online Examinations, Auto-Evaluation & Real-Time Analytics
        </h1>
        <p
          style={{
            fontSize: '1.05rem',
            color: 'var(--text-muted)',
            maxWidth: 680,
            margin: '0 auto 28px'
          }}
        >
          A complete role-based examination platform for institutions: teachers build question banks and schedule
          timed tests, students take distraction-free assessments, and admins audit every action.
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 32 }}>
          <button type="button" className="btn btn-primary btn-lg" onClick={() => onGoToAuth('login')}>
            Sign In to Portal <ArrowRight size={17} />
          </button>
          <button type="button" className="btn btn-outline btn-lg" style={{ background: '#fff' }} onClick={() => onGoToAuth('register')}>
            Register as Student / Teacher
          </button>
        </div>

        {/* Instant Demo Access Box */}
        <div
          className="card"
          style={{
            maxWidth: 740,
            margin: '0 auto',
            padding: 20,
            background: '#ffffff',
            border: '1px solid #c7d2fe',
            boxShadow: 'var(--shadow-lg)'
          }}
        >
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 12 }}>
            One-Click Evaluator Demo Access
          </div>
          {error && (
            <div style={{ color: '#dc2626', fontSize: '0.84rem', marginBottom: 10 }}>{error}</div>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => handleQuickDemo('admin')}
              disabled={!!loadingRole}
            >
              <Shield size={16} style={{ color: '#ef4444' }} />
              {loadingRole === 'admin' ? 'Signing in...' : 'Demo Admin'}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => handleQuickDemo('faculty')}
              disabled={!!loadingRole}
            >
              <BookOpen size={16} style={{ color: '#4f46e5' }} />
              {loadingRole === 'faculty' ? 'Signing in...' : 'Demo Teacher'}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => handleQuickDemo('student')}
              disabled={!!loadingRole}
            >
              <UserCheck size={16} style={{ color: '#10b981' }} />
              {loadingRole === 'student' ? 'Signing in...' : 'Demo Student'}
            </button>
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 10 }}>
            Seeded accounts: <code>admin@examportal.edu</code> • <code>prof.sharma@examportal.edu</code> • <code>rahul.verma@student.edu</code>
          </div>
        </div>
      </section>

      {/* Core Modules Grid */}
      <section style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 24px 48px' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, textAlign: 'center', marginBottom: 24 }}>
          Core Platform Capabilities
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <div key={mod.title} className="card">
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 10,
                    background: 'var(--primary-light)',
                    color: 'var(--primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 14
                  }}
                >
                  <Icon size={20} />
                </div>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: 6 }}>{mod.title}</h3>
                <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>{mod.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* End-to-End Workflow Strip */}
      <section style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px 56px' }}>
        <div className="card" style={{ background: '#0f172a', color: '#ffffff', border: 'none', padding: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <Layers size={18} style={{ color: '#818cf8' }} />
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800 }}>End-to-End Assessment Workflow</h3>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 12 }}>
            {workflow.map((step, idx) => (
              <div
                key={step}
                style={{
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 10,
                  padding: 12
                }}
              >
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#818cf8', marginBottom: 4 }}>
                  STEP {idx + 1}
                </div>
                <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>{step}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

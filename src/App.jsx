import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { NotificationToast } from './components/NotificationToast';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { StudentPortal } from './pages/StudentPortal';
import { FacultyPortal } from './pages/FacultyPortal';
import { AdminPortal } from './pages/AdminPortal';
import { ExamInstructionsPage } from './pages/ExamInstructionsPage';
import { ExamAttemptPage } from './pages/ExamAttemptPage';
import { SubmissionConfirmationPage } from './pages/SubmissionConfirmationPage';
import { ExamResultPage } from './pages/ExamResultPage';
import { ProfilePage } from './pages/ProfilePage';
import { NotFoundPage } from './pages/NotFoundPage';

const KNOWN_PUBLIC_PATHS = new Set(['/', '/login', '/register', '/forgot-password']);
const KNOWN_AUTH_PATHS = new Set(['/', '/dashboard', '/profile']);

const AppContent = () => {
  const { user, isAuthenticated, loading } = useAuth();
  const [pathname, setPathname] = useState(() => window.location.pathname || '/');
  const [publicView, setPublicView] = useState(() => {
    const p = window.location.pathname;
    if (p === '/login') return 'login';
    if (p === '/register') return 'register';
    if (p === '/forgot-password') return 'forgot';
    return 'landing';
  });

  // Authenticated view state
  const [studentSection, setStudentSection] = useState('exams');
  const [facultySection, setFacultySection] = useState('exams');
  const [adminSection, setAdminSection] = useState('users');
  const [selectedFacultyExamId, setSelectedFacultyExamId] = useState(null);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Student exam workflow state
  const [instructionsExamId, setInstructionsExamId] = useState(null);
  const [activeExamId, setActiveExamId] = useState(null);
  const [submissionInfo, setSubmissionInfo] = useState(null);
  const [viewResultAttemptId, setViewResultAttemptId] = useState(null);

  useEffect(() => {
    const handlePopState = () => {
      setPathname(window.location.pathname || '/');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Reset sub-workflows cleanly when switching accounts / personas
  useEffect(() => {
    setInstructionsExamId(null);
    setActiveExamId(null);
    setSubmissionInfo(null);
    setViewResultAttemptId(null);
    setSelectedFacultyExamId(null);
    setStudentSection('exams');
    setFacultySection('exams');
    setAdminSection('users');
  }, [user?._id]);

  const navigatePath = (nextPath) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setPathname(nextPath);
  };

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--text-muted)'
        }}
      >
        Initializing ExamPortal...
      </div>
    );
  }

  if (!isAuthenticated) {
    if (!KNOWN_PUBLIC_PATHS.has(pathname)) {
      return (
        <NotFoundPage
          isAuthenticated={false}
          onBack={() => {
            setPublicView('landing');
            navigatePath('/');
          }}
        />
      );
    }

    if (publicView === 'landing' && pathname === '/') {
      return (
        <LandingPage
          onGoToAuth={(mode) => {
            setPublicView(mode);
            navigatePath(mode === 'register' ? '/register' : '/login');
          }}
        />
      );
    }

    return (
      <AuthPage
        initialMode={
          pathname === '/register'
            ? 'register'
            : pathname === '/forgot-password'
            ? 'forgot'
            : publicView === 'register'
            ? 'register'
            : publicView === 'forgot'
            ? 'forgot'
            : 'login'
        }
        onBackHome={() => {
          setPublicView('landing');
          navigatePath('/');
        }}
      />
    );
  }

  // Handle unknown authenticated path -> 404 Not Found
  if (!KNOWN_AUTH_PATHS.has(pathname) && !KNOWN_PUBLIC_PATHS.has(pathname)) {
    return (
      <div className="app-container">
        <Navbar
          onNavigate={(target) => {
            navigatePath(target === 'profile' ? '/profile' : '/dashboard');
          }}
        />
        <NotFoundPage
          isAuthenticated={true}
          onBack={() => navigatePath('/dashboard')}
        />
      </div>
    );
  }

  const resetWorkflowViews = () => {
    setInstructionsExamId(null);
    setActiveExamId(null);
    setSubmissionInfo(null);
    setViewResultAttemptId(null);
  };

  const getActiveSidebarSection = () => {
    if (pathname === '/profile') return 'profile';
    if (user?.role === 'student') return studentSection;
    if (user?.role === 'faculty') return facultySection;
    return adminSection;
  };

  const handleSelectSidebarSection = (sectionId) => {
    resetWorkflowViews();
    if (sectionId === 'profile') {
      navigatePath('/profile');
      return;
    }
    navigatePath('/dashboard');
    if (user?.role === 'student') setStudentSection(sectionId);
    else if (user?.role === 'faculty') setFacultySection(sectionId);
    else if (user?.role === 'admin') setAdminSection(sectionId);
  };

  // Active examination in-progress view (distraction-free)
  if (activeExamId) {
    return (
      <div className="app-container">
        <NotificationToast />
        <main className="main-content" style={{ maxWidth: 1200 }}>
          <ExamAttemptPage
            examId={activeExamId}
            onComplete={(info) => {
              setActiveExamId(null);
              setSubmissionInfo(info);
            }}
            onExit={() => setActiveExamId(null)}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="app-container">
      <Navbar
        showSidebarToggle={true}
        onToggleMobileSidebar={() => setIsMobileSidebarOpen((v) => !v)}
        onNavigate={(target) => {
          resetWorkflowViews();
          if (target === 'profile') {
            navigatePath('/profile');
          } else {
            navigatePath('/dashboard');
          }
        }}
      />
      <NotificationToast />

      <div className="dashboard-shell">
        <Sidebar
          role={user?.role}
          activeSection={getActiveSidebarSection()}
          onSelectSection={handleSelectSidebarSection}
          isMobileOpen={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
          hasSelectedExam={Boolean(selectedFacultyExamId)}
        />

        <main className="dashboard-main">
          {pathname === '/profile' ? (
            <ProfilePage />
          ) : instructionsExamId ? (
            <ExamInstructionsPage
              examId={instructionsExamId}
              onConfirmStart={() => {
                const targetId = instructionsExamId;
                setInstructionsExamId(null);
                setActiveExamId(targetId);
              }}
              onBack={() => setInstructionsExamId(null)}
            />
          ) : submissionInfo ? (
            <SubmissionConfirmationPage
              submissionInfo={submissionInfo}
              onViewResult={(attemptId) => {
                setSubmissionInfo(null);
                setViewResultAttemptId(attemptId);
              }}
              onViewHistory={() => {
                setSubmissionInfo(null);
                setStudentSection('history');
              }}
              onBackDashboard={() => {
                setSubmissionInfo(null);
                setStudentSection('exams');
              }}
            />
          ) : viewResultAttemptId ? (
            <ExamResultPage
              attemptId={viewResultAttemptId}
              onBack={() => setViewResultAttemptId(null)}
            />
          ) : user?.role === 'admin' ? (
            <AdminPortal activeSection={adminSection} />
          ) : user?.role === 'faculty' ? (
            <FacultyPortal
              activeSection={facultySection}
              onChangeSection={setFacultySection}
              selectedExamId={selectedFacultyExamId}
              setSelectedExamId={setSelectedFacultyExamId}
            />
          ) : (
            <StudentPortal
              activeSection={studentSection}
              onOpenInstructions={(examId) => setInstructionsExamId(examId)}
              onResumeExam={(examId) => setActiveExamId(examId)}
              onViewResults={(attemptId) => setViewResultAttemptId(attemptId)}
            />
          )}
        </main>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <SocketProvider>
          <AppContent />
        </SocketProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

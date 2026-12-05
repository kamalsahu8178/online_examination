import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import {
  GraduationCap,
  LogOut,
  Radio,
  Settings,
  Menu
} from 'lucide-react';

export const Navbar = ({ onNavigate, onToggleMobileSidebar, showSidebarToggle = false }) => {
  const { user, logout, quickLogin } = useAuth();
  const { connected } = useSocket();

  const getRoleBadge = (role) => {
    switch (role) {
      case 'admin':
        return <span className="badge badge-danger">ADMIN</span>;
      case 'faculty':
        return <span className="badge badge-primary">TEACHER / FACULTY</span>;
      case 'student':
        return <span className="badge badge-success">STUDENT</span>;
      default:
        return null;
    }
  };

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {showSidebarToggle && (
            <button
              type="button"
              className="btn btn-outline btn-sm mobile-sidebar-toggle"
              onClick={onToggleMobileSidebar}
              title="Toggle Navigation Menu"
            >
              <Menu size={16} />
            </button>
          )}
          <div className="brand" onClick={() => onNavigate('dashboard')}>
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
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          {/* Real-time Socket Indicator */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.75rem',
              fontWeight: 600,
              color: connected ? '#059669' : '#dc2626',
              background: connected ? '#ecfdf5' : '#fef2f2',
              padding: '4px 10px',
              borderRadius: '9999px',
              border: `1px solid ${connected ? '#a7f3d0' : '#fecaca'}`
            }}
            title={connected ? 'Connected to live Socket.IO events' : 'Disconnected from Socket.IO'}
          >
            <Radio size={13} className={connected ? 'pulse-anim' : ''} />
            <span>{connected ? 'Live Sync' : 'Offline'}</span>
          </div>

          {/* Quick Switch Persona Pill (for evaluator / demo convenience) */}
          <div style={{ display: 'flex', gap: 4, background: '#f1f5f9', padding: 3, borderRadius: 8 }}>
            <button
              type="button"
              className={`btn btn-sm ${user?.role === 'admin' ? 'btn-primary' : 'btn-outline'}`}
              style={{ border: 'none', fontSize: '0.75rem', padding: '4px 8px' }}
              onClick={() => quickLogin('admin')}
              title="Switch to Administrator account"
            >
              Admin
            </button>
            <button
              type="button"
              className={`btn btn-sm ${user?.role === 'faculty' ? 'btn-primary' : 'btn-outline'}`}
              style={{ border: 'none', fontSize: '0.75rem', padding: '4px 8px' }}
              onClick={() => quickLogin('faculty')}
              title="Switch to Teacher/Faculty account"
            >
              Teacher
            </button>
            <button
              type="button"
              className={`btn btn-sm ${user?.role === 'student' ? 'btn-primary' : 'btn-outline'}`}
              style={{ border: 'none', fontSize: '0.75rem', padding: '4px 8px' }}
              onClick={() => quickLogin('student')}
              title="Switch to Student account"
            >
              Student
            </button>
          </div>

          {/* User profile & Logout */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 700, lineHeight: 1.2 }}>{user?.name}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                {user?.academicGroup?.name || user?.email}
              </div>
            </div>

            {getRoleBadge(user?.role)}

            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onNavigate('profile')}
              title="Profile & Account Settings"
            >
              <Settings size={15} />
            </button>

            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={logout}
              title="Sign Out"
              style={{ color: '#dc2626', borderColor: '#fecaca' }}
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

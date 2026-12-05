import React from 'react';
import {
  FileText,
  BookOpen,
  PlusCircle,
  CheckSquare,
  Radio,
  BarChart3,
  Award,
  Users,
  Layers,
  History,
  UserCog,
  ClipboardList
} from 'lucide-react';

export const Sidebar = ({
  role,
  activeSection,
  onSelectSection,
  isMobileOpen,
  onCloseMobile,
  hasSelectedExam
}) => {
  const getMenuItems = () => {
    if (role === 'student') {
      return [
        { id: 'exams', label: 'My Examinations', icon: FileText },
        { id: 'history', label: 'Result History', icon: Award },
        { id: 'profile', label: 'Profile & Settings', icon: UserCog }
      ];
    }

    if (role === 'faculty') {
      const items = [
        { id: 'exams', label: 'My Examinations', icon: FileText },
        { id: 'questions', label: 'Question Bank', icon: BookOpen },
        { id: 'create-exam', label: 'Exam Builder', icon: PlusCircle },
        { id: 'evaluation', label: 'Evaluation Queue', icon: CheckSquare },
        { id: 'analytics', label: 'Reports & Analytics', icon: BarChart3 }
      ];
      if (hasSelectedExam) {
        items.push({ id: 'monitoring', label: 'Live Proctoring', icon: Radio });
      }
      items.push({ id: 'profile', label: 'Profile & Settings', icon: UserCog });
      return items;
    }

    if (role === 'admin') {
      return [
        { id: 'users', label: 'Users & Roles', icon: Users },
        { id: 'groups', label: 'Classes & Sections', icon: Layers },
        { id: 'exams', label: 'All Exams & Attempts', icon: ClipboardList },
        { id: 'audit', label: 'Audit Logs', icon: History },
        { id: 'profile', label: 'Profile & Settings', icon: UserCog }
      ];
    }

    return [];
  };

  const items = getMenuItems();

  return (
    <aside className={`sidebar ${isMobileOpen ? '' : 'collapsed-mobile'}`}>
      <div className="sidebar-section-label">
        {role === 'faculty' ? 'Teacher Workspace' : role === 'admin' ? 'Administration' : 'Student Workspace'}
      </div>
      <nav className="sidebar-nav">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`sidebar-link ${isActive ? 'active' : ''}`}
              onClick={() => {
                onSelectSection(item.id);
                if (onCloseMobile) onCloseMobile();
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Icon size={17} />
                <span>{item.label}</span>
              </span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
};

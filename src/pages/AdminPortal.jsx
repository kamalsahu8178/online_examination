import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import {
  PlusCircle,
  Search,
  Edit3,
  Trash2,
  Eye,
  RefreshCw,
  CheckCircle2,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { Modal } from '../components/Modal';
import { ConfirmModal } from '../components/ConfirmModal';

const defaultUserForm = () => ({
  name: '',
  email: '',
  password: '',
  role: 'student',
  studentId: '',
  facultyId: '',
  academicGroup: ''
});

const defaultGroupForm = () => ({
  name: '',
  code: '',
  department: 'Computer Science',
  semester: 6,
  academicYear: '2025-2026',
  description: ''
});

export const AdminPortal = ({ activeSection = 'users' }) => {
  const [users, setUsers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [exams, setExams] = useState([]);
  const [selectedExamAttempts, setSelectedExamAttempts] = useState([]);
  const [selectedExamTitle, setSelectedExamTitle] = useState('');
  const [isAttemptsModalOpen, setIsAttemptsModalOpen] = useState(false);

  const [auditLogs, setAuditLogs] = useState([]);
  const [auditActionFilter, setAuditActionFilter] = useState('');
  const [auditPage, setAuditPage] = useState(1);
  const [auditPagination, setAuditPagination] = useState({ page: 1, pages: 1, total: 0 });

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // User Modal (Create / Edit)
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);
  const [userForm, setUserForm] = useState(defaultUserForm());

  // Group Modal (Create / Edit)
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [editingGroupId, setEditingGroupId] = useState(null);
  const [groupForm, setGroupForm] = useState(defaultGroupForm());

  // Confirm Modal
  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmLabel: 'Confirm',
    confirmVariant: 'danger',
    onConfirm: null
  });

  useEffect(() => {
    fetchUsers();
    fetchGroups();
    fetchAllExams();
  }, []);

  useEffect(() => {
    fetchAuditLogs();
  }, [auditPage, auditActionFilter]);

  const fetchUsers = async () => {
    try {
      const res = await api.get('/users?limit=100');
      setUsers(res.data.data.users || []);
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

  const fetchAllExams = async () => {
    try {
      const res = await api.get('/exams?limit=100');
      setExams(res.data.data.exams || []);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchAuditLogs = async () => {
    try {
      const params = new URLSearchParams({ page: auditPage, limit: 20 });
      if (auditActionFilter) params.append('action', auditActionFilter);
      const res = await api.get(`/audit-logs?${params.toString()}`);
      setAuditLogs(res.data.data.logs || []);
      setAuditPagination(res.data.data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpenCreateUser = () => {
    setEditingUserId(null);
    setUserForm(defaultUserForm());
    setIsUserModalOpen(true);
  };

  const handleOpenEditUser = (u) => {
    setEditingUserId(u._id);
    setUserForm({
      name: u.name,
      email: u.email,
      password: '',
      role: u.role,
      studentId: u.studentId || '',
      facultyId: u.facultyId || '',
      academicGroup: u.academicGroup?._id || u.academicGroup || ''
    });
    setIsUserModalOpen(true);
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      if (editingUserId) {
        const payload = {
          name: userForm.name.trim(),
          role: userForm.role,
          studentId: userForm.studentId.trim(),
          facultyId: userForm.facultyId.trim(),
          academicGroup: userForm.academicGroup || null
        };
        await api.patch(`/users/${editingUserId}`, payload);
        setSuccess('User updated successfully.');
      } else {
        await api.post('/users', userForm);
        setSuccess('User created successfully.');
      }
      setIsUserModalOpen(false);
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save user');
    }
  };

  const requestToggleUserStatus = (u) => {
    const nextActive = !u.isActive;
    setConfirmState({
      isOpen: true,
      title: nextActive ? 'Reactivate User' : 'Deactivate User',
      message: nextActive
        ? `Restore portal access for ${u.name} (${u.email})?`
        : `Deactivate ${u.name} (${u.email})? They will no longer be able to log in.`,
      confirmLabel: nextActive ? 'Reactivate' : 'Deactivate',
      confirmVariant: nextActive ? 'primary' : 'danger',
      onConfirm: async () => {
        try {
          if (nextActive) {
            await api.patch(`/users/${u._id}`, { isActive: true });
            setSuccess(`User ${u.name} reactivated.`);
          } else {
            await api.delete(`/users/${u._id}`);
            setSuccess(`User ${u.name} deactivated.`);
          }
          fetchUsers();
        } catch (err) {
          setError('Failed to update user status');
        } finally {
          setConfirmState((prev) => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  const handleOpenCreateGroup = () => {
    setEditingGroupId(null);
    setGroupForm(defaultGroupForm());
    setIsGroupModalOpen(true);
  };

  const handleOpenEditGroup = (g) => {
    setEditingGroupId(g._id);
    setGroupForm({
      name: g.name,
      code: g.code,
      department: g.department,
      semester: g.semester,
      academicYear: g.academicYear,
      description: g.description || ''
    });
    setIsGroupModalOpen(true);
  };

  const handleSaveGroup = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      if (editingGroupId) {
        await api.patch(`/groups/${editingGroupId}`, groupForm);
        setSuccess('Academic section updated successfully.');
      } else {
        await api.post('/groups', groupForm);
        setSuccess('Academic section created successfully.');
      }
      setIsGroupModalOpen(false);
      fetchGroups();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save academic section');
    }
  };

  const requestDeleteGroup = (g) => {
    setConfirmState({
      isOpen: true,
      title: 'Delete Academic Section',
      message: `Delete "${g.name} (${g.code})"? Any assigned users will become unassigned.`,
      confirmLabel: 'Delete Section',
      confirmVariant: 'danger',
      onConfirm: async () => {
        try {
          await api.delete(`/groups/${g._id}`);
          setSuccess('Academic section deleted.');
          fetchGroups();
          fetchUsers();
        } catch (err) {
          setError('Failed to delete academic section');
        } finally {
          setConfirmState((prev) => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  const handleViewExamAttempts = async (exam) => {
    setError('');
    try {
      const res = await api.get(`/attempts/exams/${exam._id}/attempts?limit=100`);
      setSelectedExamAttempts(res.data.data.attempts || []);
      setSelectedExamTitle(exam.title);
      setIsAttemptsModalOpen(true);
    } catch (err) {
      setError('Failed to fetch attempts for examination');
    }
  };

  const filteredUsers = users.filter((u) => {
    if (roleFilter && u.role !== roleFilter) return false;
    if (search.trim()) {
      const s = search.toLowerCase();
      return (
        u.name.toLowerCase().includes(s) ||
        u.email.toLowerCase().includes(s) ||
        (u.studentId && u.studentId.toLowerCase().includes(s))
      );
    }
    return true;
  });

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Administrator Portal</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: 4 }}>
          Manage institutional users, academic classes, system-wide examinations, and security audit trails.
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

      {/* SECTION 1: USERS */}
      {activeSection === 'users' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ position: 'relative', minWidth: 240 }}>
                <Search size={16} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--text-light)' }} />
                <input
                  type="text"
                  className="form-input"
                  style={{ paddingLeft: 36 }}
                  placeholder="Search user, email, or roll no..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <select
                className="form-select"
                style={{ width: 'auto' }}
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
              >
                <option value="">All Roles</option>
                <option value="student">Students</option>
                <option value="faculty">Teachers / Faculty</option>
                <option value="admin">Admins</option>
              </select>
            </div>

            <button type="button" className="btn btn-primary btn-sm" onClick={handleOpenCreateUser}>
              <PlusCircle size={15} /> Add New User
            </button>
          </div>

          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>User Details</th>
                  <th>Role</th>
                  <th>ID / Roll No</th>
                  <th>Section / Class</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => (
                  <tr key={u._id}>
                    <td>
                      <strong>{u.name}</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{u.email}</div>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          u.role === 'admin'
                            ? 'badge-danger'
                            : u.role === 'faculty'
                            ? 'badge-primary'
                            : 'badge-success'
                        }`}
                      >
                        {u.role === 'faculty' ? 'TEACHER' : u.role.toUpperCase()}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.84rem' }}>{u.studentId || u.facultyId || '—'}</td>
                    <td>{u.academicGroup?.name || 'Unassigned'}</td>
                    <td>
                      {u.isActive ? (
                        <span className="badge badge-success">Active</span>
                      ) : (
                        <span className="badge badge-danger">Inactive</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleOpenEditUser(u)}
                          title="Edit User"
                        >
                          <Edit3 size={13} />
                        </button>
                        {u.role !== 'admin' && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ color: u.isActive ? '#ef4444' : '#059669' }}
                            onClick={() => requestToggleUserStatus(u)}
                            title={u.isActive ? 'Deactivate user' : 'Reactivate user'}
                          >
                            {u.isActive ? <Trash2 size={13} /> : <CheckCircle2 size={13} />}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECTION 2: ACADEMIC GROUPS */}
      {activeSection === 'groups' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Academic Classes / Sections ({groups.length})</h3>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleOpenCreateGroup}>
              <PlusCircle size={15} /> Create Section
            </button>
          </div>

          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Section Name</th>
                  <th>Code</th>
                  <th>Department</th>
                  <th>Semester</th>
                  <th>Academic Year</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {groups.map((g) => (
                  <tr key={g._id}>
                    <td><strong>{g.name}</strong></td>
                    <td><span className="badge badge-primary">{g.code}</span></td>
                    <td>{g.department}</td>
                    <td>Semester {g.semester}</td>
                    <td>{g.academicYear}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleOpenEditGroup(g)}
                          title="Edit Section"
                        >
                          <Edit3 size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ color: '#ef4444' }}
                          onClick={() => requestDeleteGroup(g)}
                          title="Delete Section"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECTION 3: ALL EXAMS & ATTEMPTS */}
      {activeSection === 'exams' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>All Institutional Examinations ({exams.length})</h3>
            <button type="button" className="btn btn-secondary btn-sm" onClick={fetchAllExams}>
              <RefreshCw size={14} /> Refresh
            </button>
          </div>

          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Exam & Course</th>
                  <th>Created By</th>
                  <th>Marks / Duration</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {exams.map((exam) => (
                  <tr key={exam._id}>
                    <td>
                      <strong>{exam.title}</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{exam.course}</div>
                    </td>
                    <td>{exam.facultyId?.name || 'Faculty'}</td>
                    <td>
                      {exam.totalMarks} Marks • {exam.durationMinutes} mins
                    </td>
                    <td>
                      <span className={`badge ${exam.status === 'published' ? 'badge-success' : 'badge-warning'}`}>
                        {exam.status}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => handleViewExamAttempts(exam)}
                      >
                        <Eye size={13} /> View Attempts
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECTION 4: AUDIT LOGS */}
      {activeSection === 'audit' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Security Audit Trail</h3>
              <select
                className="form-select"
                style={{ width: 'auto' }}
                value={auditActionFilter}
                onChange={(e) => {
                  setAuditPage(1);
                  setAuditActionFilter(e.target.value);
                }}
              >
                <option value="">All Events</option>
                <option value="AUTH_LOGIN">AUTH_LOGIN</option>
                <option value="AUTH_LOGOUT">AUTH_LOGOUT</option>
                <option value="USER_CREATE">USER_CREATE</option>
                <option value="EXAM_CREATE">EXAM_CREATE</option>
                <option value="EXAM_PUBLISH">EXAM_PUBLISH</option>
                <option value="ATTEMPT_START">ATTEMPT_START</option>
                <option value="ATTEMPT_SUBMIT">ATTEMPT_SUBMIT</option>
                <option value="ATTEMPT_AUTO_SUBMIT">ATTEMPT_AUTO_SUBMIT</option>
                <option value="DESCRIPTIVE_EVALUATE">DESCRIPTIVE_EVALUATE</option>
                <option value="RESULT_RELEASE">RESULT_RELEASE</option>
              </select>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={fetchAuditLogs}>
              <RefreshCw size={14} /> Refresh Logs
            </button>
          </div>

          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Action Event</th>
                  <th>User</th>
                  <th>Exam / Details</th>
                  <th>IP Address</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((log) => (
                  <tr key={log._id}>
                    <td>
                      <span className="badge badge-neutral" style={{ fontFamily: 'monospace' }}>
                        {log.action}
                      </span>
                    </td>
                    <td>
                      <div><strong>{log.userId?.name || 'System / Unauth'}</strong></div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{log.userRole || 'N/A'}</div>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.8rem' }}>
                        {log.examId?.title || JSON.stringify(log.details || {})}
                      </div>
                    </td>
                    <td><code style={{ fontSize: '0.75rem' }}>{log.ipAddress || '127.0.0.1'}</code></td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {auditPagination.pages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, fontSize: '0.85rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>
                Page {auditPagination.page} of {auditPagination.pages} ({auditPagination.total} events)
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={auditPage <= 1}
                  onClick={() => setAuditPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={14} /> Prev
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={auditPage >= auditPagination.pages}
                  onClick={() => setAuditPage((p) => p + 1)}
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL: CREATE / EDIT USER */}
      <Modal
        isOpen={isUserModalOpen}
        onClose={() => setIsUserModalOpen(false)}
        title={editingUserId ? 'Edit User Account' : 'Create User Account'}
      >
        <form onSubmit={handleSaveUser}>
          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input
              type="text"
              className="form-input"
              required
              value={userForm.name}
              onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Email Address *</label>
            <input
              type="email"
              className="form-input"
              required
              disabled={!!editingUserId}
              value={userForm.email}
              onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
            />
          </div>

          {!editingUserId && (
            <div className="form-group">
              <label className="form-label">Temporary Password *</label>
              <input
                type="password"
                className="form-input"
                required
                minLength={6}
                value={userForm.password}
                onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
              />
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Role</label>
              <select
                className="form-select"
                value={userForm.role}
                onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
              >
                <option value="student">Student</option>
                <option value="faculty">Teacher / Faculty</option>
                <option value="admin">Administrator</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Academic Section</label>
              <select
                className="form-select"
                value={userForm.academicGroup}
                onChange={(e) => setUserForm({ ...userForm, academicGroup: e.target.value })}
              >
                <option value="">None / Unassigned</option>
                {groups.map((g) => (
                  <option key={g._id} value={g._id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {userForm.role === 'student' && (
            <div className="form-group">
              <label className="form-label">Student Roll Number</label>
              <input
                type="text"
                className="form-input"
                value={userForm.studentId}
                onChange={(e) => setUserForm({ ...userForm, studentId: e.target.value })}
              />
            </div>
          )}

          {userForm.role === 'faculty' && (
            <div className="form-group">
              <label className="form-label">Faculty ID</label>
              <input
                type="text"
                className="form-input"
                value={userForm.facultyId}
                onChange={(e) => setUserForm({ ...userForm, facultyId: e.target.value })}
              />
            </div>
          )}

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 12 }}>
            {editingUserId ? 'Update User' : 'Create Account'}
          </button>
        </form>
      </Modal>

      {/* MODAL: CREATE / EDIT GROUP */}
      <Modal
        isOpen={isGroupModalOpen}
        onClose={() => setIsGroupModalOpen(false)}
        title={editingGroupId ? 'Edit Academic Section' : 'Create Academic Group / Section'}
      >
        <form onSubmit={handleSaveGroup}>
          <div className="form-group">
            <label className="form-label">Section Name *</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Computer Science Section C"
              required
              value={groupForm.name}
              onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Section Code *</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. CSE-2026-C"
                required
                value={groupForm.code}
                onChange={(e) => setGroupForm({ ...groupForm, code: e.target.value.toUpperCase() })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Department *</label>
              <input
                type="text"
                className="form-input"
                required
                value={groupForm.department}
                onChange={(e) => setGroupForm({ ...groupForm, department: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Semester *</label>
              <input
                type="number"
                className="form-input"
                min="1"
                max="12"
                required
                value={groupForm.semester}
                onChange={(e) => setGroupForm({ ...groupForm, semester: Number(e.target.value) })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Academic Year *</label>
              <input
                type="text"
                className="form-input"
                required
                value={groupForm.academicYear}
                onChange={(e) => setGroupForm({ ...groupForm, academicYear: e.target.value })}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 12 }}>
            {editingGroupId ? 'Update Section' : 'Save Section'}
          </button>
        </form>
      </Modal>

      {/* MODAL: EXAM ATTEMPTS INSPECTOR */}
      <Modal
        isOpen={isAttemptsModalOpen}
        onClose={() => setIsAttemptsModalOpen(false)}
        title={`Attempts — ${selectedExamTitle}`}
      >
        {selectedExamAttempts.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 24 }}>
            No student attempts found for this examination.
          </p>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Status</th>
                  <th>Score</th>
                  <th>Submitted</th>
                </tr>
              </thead>
              <tbody>
                {selectedExamAttempts.map((att) => (
                  <tr key={att._id}>
                    <td>
                      <strong>{att.studentId?.name}</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {att.studentId?.studentId || att.studentId?.email}
                      </div>
                    </td>
                    <td><span className="badge badge-neutral">{att.status}</span></td>
                    <td><strong>{att.score?.totalScore}</strong> / {att.score?.maxScore}</td>
                    <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {att.submittedAt ? new Date(att.submittedAt).toLocaleString() : 'In Progress'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>

      <ConfirmModal
        isOpen={confirmState.isOpen}
        onClose={() => setConfirmState((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={confirmState.onConfirm}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        confirmVariant={confirmState.confirmVariant}
      />
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { User, Lock, Save, CheckCircle2, AlertCircle } from 'lucide-react';

export const ProfilePage = () => {
  const { user, updateUser } = useAuth();
  const [groups, setGroups] = useState([]);
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    studentId: user?.studentId || '',
    facultyId: user?.facultyId || '',
    department: user?.department || '',
    bio: user?.bio || '',
    academicGroup: user?.academicGroup?._id || user?.academicGroup || ''
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setProfileForm({
      name: user?.name || '',
      studentId: user?.studentId || '',
      facultyId: user?.facultyId || '',
      department: user?.department || '',
      bio: user?.bio || '',
      academicGroup: user?.academicGroup?._id || user?.academicGroup || ''
    });
  }, [user?._id]);

  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const res = await api.get('/groups');
        setGroups(res.data.data || []);
      } catch (e) {
        // ignore
      }
    };
    fetchGroups();
  }, []);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSavingProfile(true);
    try {
      const payload = {
        name: profileForm.name.trim(),
        department: profileForm.department.trim(),
        bio: profileForm.bio.trim()
      };
      if (user?.role === 'student') {
        payload.studentId = profileForm.studentId.trim();
        payload.academicGroup = profileForm.academicGroup || null;
      } else if (user?.role === 'faculty') {
        payload.facultyId = profileForm.facultyId.trim();
      }
      const res = await api.patch('/auth/profile', payload);
      updateUser(res.data.data);
      setMessage('Profile details updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (passwordForm.newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await api.post('/auth/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      });
      setMessage('Password updated successfully.');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to change password.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div style={{ maxWidth: 880 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Profile & Account Settings</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: 4 }}>
          Manage your account details, academic association, and security credentials.
        </p>
      </div>

      {error && (
        <div style={{ padding: 12, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, color: '#b91c1c', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertCircle size={16} /> {error}
        </div>
      )}
      {message && (
        <div style={{ padding: 12, background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 8, color: '#047857', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
          <CheckCircle2 size={16} /> {message}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 24 }}>
        {/* Profile Form */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
            <User size={20} style={{ color: 'var(--primary)' }} />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Personal & Academic Details</h3>
          </div>

          <form onSubmit={handleProfileSave}>
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input
                type="text"
                className="form-input"
                required
                minLength={2}
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input type="email" className="form-input" value={user?.email || ''} disabled style={{ background: '#f8fafc' }} />
            </div>

            {user?.role === 'student' && (
              <>
                <div className="form-group">
                  <label className="form-label">Student / Roll Number</label>
                  <input
                    type="text"
                    className="form-input"
                    value={profileForm.studentId}
                    onChange={(e) => setProfileForm({ ...profileForm, studentId: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Academic Class / Section</label>
                  <select
                    className="form-select"
                    value={profileForm.academicGroup}
                    onChange={(e) => setProfileForm({ ...profileForm, academicGroup: e.target.value })}
                  >
                    <option value="">Unassigned</option>
                    {groups.map((g) => (
                      <option key={g._id} value={g._id}>
                        {g.name} ({g.code})
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            {user?.role === 'faculty' && (
              <div className="form-group">
                <label className="form-label">Faculty ID</label>
                <input
                  type="text"
                  className="form-input"
                  value={profileForm.facultyId}
                  onChange={(e) => setProfileForm({ ...profileForm, facultyId: e.target.value })}
                />
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Department</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Computer Science"
                value={profileForm.department}
                onChange={(e) => setProfileForm({ ...profileForm, department: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Short Bio / Notes</label>
              <textarea
                className="form-textarea"
                placeholder="Academic focus or designation..."
                value={profileForm.bio}
                onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={savingProfile} style={{ width: '100%' }}>
              <Save size={16} /> {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </div>

        {/* Change Password Form */}
        <div className="card" style={{ alignSelf: 'start' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
            <Lock size={20} style={{ color: 'var(--secondary)' }} />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Change Password</h3>
          </div>

          <form onSubmit={handlePasswordChange}>
            <div className="form-group">
              <label className="form-label">Current Password *</label>
              <input
                type="password"
                className="form-input"
                required
                value={passwordForm.currentPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">New Password *</label>
              <input
                type="password"
                className="form-input"
                required
                minLength={6}
                placeholder="Minimum 6 characters"
                value={passwordForm.newPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Confirm New Password *</label>
              <input
                type="password"
                className="form-input"
                required
                minLength={6}
                value={passwordForm.confirmPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
              />
            </div>

            <button type="submit" className="btn btn-secondary" disabled={savingPassword} style={{ width: '100%' }}>
              <Lock size={15} /> {savingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

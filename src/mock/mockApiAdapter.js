import {
  loadDb,
  saveDb,
  generateId,
  sanitizeUser,
  addAuditLog,
  prepareShuffledQuestions,
  evaluateAttempt,
  evaluateDescriptiveResponses
} from './mockDb';
import { mockSocket } from './mockSocket';

const ok = (config, statusCode, data, message = 'Success') => ({
  data: { success: true, statusCode, data, message },
  status: statusCode,
  statusText: 'OK',
  headers: {},
  config
});

const fail = (config, statusCode, message, errors = []) => {
  const err = new Error(message);
  err.response = {
    status: statusCode,
    data: { success: false, statusCode, message, errors }
  };
  err.config = config;
  return Promise.reject(err);
};

const parseBody = (data) => {
  if (!data) return {};
  if (typeof data === 'string') {
    try {
      return JSON.parse(data);
    } catch {
      return {};
    }
  }
  return data;
};

const parseUrl = (config) => {
  const rawUrl = config.url || '';
  const base = config.baseURL || '/api/v1';
  let path = rawUrl;
  if (path.startsWith(base)) {
    path = path.slice(base.length);
  }
  const [pathname, queryStr] = path.split('?');
  const normalizedPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const query = new URLSearchParams(queryStr || '');
  if (config.params) {
    Object.entries(config.params).forEach(([k, v]) => {
      if (v !== undefined && v !== null) query.set(k, String(v));
    });
  }
  return { path: normalizedPath, query };
};

const makeTokens = (user) => ({
  accessToken: `mock-access.${user._id}.${user.role}.${Date.now()}`,
  refreshToken: `mock-refresh.${user._id}.${user.role}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}`
});

const getAuthUser = (db, config) => {
  const authHeader = config.headers?.Authorization || config.headers?.authorization || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token || !token.startsWith('mock-access.')) return null;
  const parts = token.split('.');
  const userId = parts[1];
  const user = db.users.find((u) => u._id === userId);
  if (!user || !user.isActive) return null;
  return user;
};

const populateExam = (db, exam) => {
  const faculty = db.users.find((u) => u._id === exam.facultyId);
  const groupMap = new Map(db.groups.map((g) => [g._id, g]));
  const userMap = new Map(db.users.map((u) => [u._id, u]));
  const qMap = new Map(db.questions.map((q) => [q._id, q]));

  return {
    ...exam,
    facultyId: faculty ? { _id: faculty._id, name: faculty.name, email: faculty.email } : exam.facultyId,
    assignedGroups: (exam.assignedGroups || [])
      .map((gId) => groupMap.get(gId?._id || gId))
      .filter(Boolean)
      .map((g) => ({
        _id: g._id,
        name: g.name,
        code: g.code,
        department: g.department,
        semester: g.semester
      })),
    assignedStudents: (exam.assignedStudents || [])
      .map((sId) => userMap.get(sId?._id || sId))
      .filter(Boolean)
      .map((s) => ({
        _id: s._id,
        name: s.name,
        email: s.email,
        studentId: s.studentId
      })),
    questions: (exam.questions || []).map((eq) => {
      const qObj = qMap.get(eq.questionId?._id || eq.questionId);
      return {
        ...eq,
        questionId: qObj || eq.questionId
      };
    })
  };
};

const populateAttempt = (db, attempt) => {
  const student = db.users.find((u) => u._id === attempt.studentId);
  const qMap = new Map(db.questions.map((q) => [q._id, q]));
  return {
    ...attempt,
    studentId: student
      ? {
          _id: student._id,
          name: student.name,
          email: student.email,
          studentId: student.studentId,
          academicGroup: student.academicGroup
        }
      : attempt.studentId,
    responses: (attempt.responses || []).map((r) => {
      const qObj = qMap.get(r.questionId?._id || r.questionId);
      return {
        ...r,
        questionId: qObj
          ? {
              _id: qObj._id,
              title: qObj.title,
              type: qObj.type,
              marks: qObj.marks,
              correctAnswer: qObj.correctAnswer,
              options: qObj.options,
              explanation: qObj.explanation
            }
          : r.questionId
      };
    })
  };
};

const round2 = (n) => Math.round((n || 0) * 100) / 100;

export const mockApiAdapter = async (config) => {
  const db = loadDb();
  const method = (config.method || 'GET').toUpperCase();
  const { path, query } = parseUrl(config);
  const body = parseBody(config.data);

  // ---------------- PUBLIC ROUTES ----------------
  if (method === 'GET' && path === '/groups/public') {
    const sorted = [...db.groups].sort((a, b) => a.name.localeCompare(b.name));
    return ok(config, 200, sorted, 'Groups retrieved successfully');
  }

  if (method === 'POST' && path === '/auth/login') {
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || user.password !== password) {
      return fail(config, 401, 'Invalid email or password');
    }
    if (!user.isActive) {
      return fail(config, 403, 'Your account has been deactivated. Please contact administrator.');
    }
    const tokens = makeTokens(user);
    db.refreshTokens.push({ userId: user._id, token: tokens.refreshToken });
    addAuditLog(db, {
      action: 'AUTH_LOGIN',
      userId: user._id,
      userRole: user.role,
      details: { email: user.email }
    });
    saveDb(db);
    return ok(config, 200, { user: sanitizeUser(db, user), tokens }, 'Login successful');
  }

  if (method === 'POST' && path === '/auth/register') {
    const name = (body.name || '').trim();
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';
    const role = body.role === 'faculty' ? 'faculty' : 'student';

    if (name.length < 2) return fail(config, 400, 'Name must be at least 2 characters.');
    if (!email) return fail(config, 400, 'Email is required.');
    if (password.length < 6) return fail(config, 400, 'Password must be at least 6 characters long.');

    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      return fail(config, 400, 'User with this email already exists');
    }

    const newUser = {
      _id: generateId('usr'),
      name,
      email,
      password,
      role,
      studentId: role === 'student' ? body.studentId || '' : undefined,
      facultyId: role === 'faculty' ? body.facultyId || '' : undefined,
      department: body.department || '',
      bio: '',
      academicGroup: role === 'student' ? body.academicGroup || null : null,
      isActive: true,
      createdAt: new Date().toISOString()
    };

    db.users.push(newUser);
    const tokens = makeTokens(newUser);
    db.refreshTokens.push({ userId: newUser._id, token: tokens.refreshToken });
    addAuditLog(db, {
      action: 'USER_CREATE',
      userId: newUser._id,
      userRole: newUser.role,
      details: { email: newUser.email, role: newUser.role }
    });
    saveDb(db);
    return ok(config, 201, { user: sanitizeUser(db, newUser), tokens }, 'User registered successfully');
  }

  if (method === 'POST' && path === '/auth/refresh-token') {
    const tokenStr = body.refreshToken;
    const found = db.refreshTokens.find((t) => t.token === tokenStr);
    if (!found) {
      return fail(config, 401, 'Invalid or expired refresh token');
    }
    const user = db.users.find((u) => u._id === found.userId && u.isActive);
    if (!user) {
      return fail(config, 401, 'User no longer exists or is deactivated');
    }
    const tokens = makeTokens(user);
    return ok(config, 200, { accessToken: tokens.accessToken }, 'Access token refreshed successfully');
  }

  if (method === 'POST' && path === '/auth/forgot-password') {
    const email = (body.email || '').trim().toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      return ok(config, 200, null, 'If an account exists with this email, a password reset code has been generated.');
    }
    const plainToken = Math.random().toString(16).slice(2, 8).toUpperCase().padEnd(6, 'A');
    db.resetTokens = db.resetTokens.filter((t) => t.email !== email);
    db.resetTokens.push({
      email,
      token: plainToken,
      expiresAt: Date.now() + 15 * 60 * 1000
    });
    saveDb(db);
    return ok(
      config,
      200,
      { demoResetToken: plainToken },
      'Password reset code generated (valid for 15 minutes).'
    );
  }

  if (method === 'POST' && path === '/auth/reset-password') {
    const email = (body.email || '').trim().toLowerCase();
    const token = (body.token || '').trim().toUpperCase();
    const newPassword = body.newPassword || '';

    if (newPassword.length < 6) {
      return fail(config, 400, 'Password must be at least 6 characters long.');
    }

    const record = db.resetTokens.find(
      (t) => t.email === email && t.token === token && t.expiresAt > Date.now()
    );
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!record || !user) {
      return fail(config, 400, 'Invalid or expired password reset code');
    }

    user.password = newPassword;
    db.resetTokens = db.resetTokens.filter((t) => t.email !== email);
    addAuditLog(db, {
      action: 'PASSWORD_RESET',
      userId: user._id,
      userRole: user.role,
      details: { email: user.email }
    });
    saveDb(db);
    return ok(config, 200, null, 'Password has been reset successfully. You can now sign in.');
  }

  // ---------------- AUTHENTICATED ROUTES ----------------
  const currentUser = getAuthUser(db, config);
  if (!currentUser) {
    return fail(config, 401, 'Authentication required. Please sign in.');
  }

  if (method === 'POST' && path === '/auth/logout') {
    if (body.refreshToken) {
      db.refreshTokens = db.refreshTokens.filter((t) => t.token !== body.refreshToken);
    }
    addAuditLog(db, {
      action: 'AUTH_LOGOUT',
      userId: currentUser._id,
      userRole: currentUser.role
    });
    saveDb(db);
    return ok(config, 200, null, 'Logged out successfully');
  }

  if (method === 'GET' && path === '/auth/me') {
    return ok(config, 200, sanitizeUser(db, currentUser), 'Profile fetched successfully');
  }

  if (method === 'PATCH' && path === '/auth/profile') {
    const allowed = ['name', 'studentId', 'facultyId', 'department', 'bio', 'academicGroup'];
    const updatedFields = [];
    allowed.forEach((field) => {
      if (body[field] !== undefined) {
        currentUser[field] = field === 'academicGroup' ? body[field] || null : body[field];
        updatedFields.push(field);
      }
    });
    addAuditLog(db, {
      action: 'PROFILE_UPDATE',
      userId: currentUser._id,
      userRole: currentUser.role,
      details: { updatedFields }
    });
    saveDb(db);
    return ok(config, 200, sanitizeUser(db, currentUser), 'Profile updated successfully');
  }

  if (method === 'POST' && path === '/auth/change-password') {
    if (currentUser.password !== body.currentPassword) {
      return fail(config, 400, 'Current password is incorrect');
    }
    if (!body.newPassword || body.newPassword.length < 6) {
      return fail(config, 400, 'New password must be at least 6 characters.');
    }
    currentUser.password = body.newPassword;
    addAuditLog(db, {
      action: 'PASSWORD_CHANGE',
      userId: currentUser._id,
      userRole: currentUser.role,
      details: { email: currentUser.email }
    });
    saveDb(db);
    return ok(config, 200, null, 'Password updated successfully');
  }

  // ---------------- GROUPS ----------------
  if (method === 'GET' && path === '/groups') {
    const sorted = [...db.groups].sort((a, b) => a.name.localeCompare(b.name));
    return ok(config, 200, sorted, 'Groups retrieved successfully');
  }

  if (method === 'POST' && path === '/groups') {
    if (currentUser.role !== 'admin') return fail(config, 403, 'Admin access required');
    const code = (body.code || '').trim().toUpperCase();
    if (db.groups.some((g) => g.code.toUpperCase() === code)) {
      return fail(config, 400, 'Academic group with this code already exists');
    }
    const newGroup = {
      _id: generateId('grp'),
      name: (body.name || '').trim(),
      code,
      department: (body.department || '').trim(),
      semester: Number(body.semester || 1),
      academicYear: (body.academicYear || '').trim(),
      description: (body.description || '').trim(),
      createdAt: new Date().toISOString()
    };
    db.groups.push(newGroup);
    addAuditLog(db, {
      action: 'GROUP_CREATE',
      userId: currentUser._id,
      userRole: currentUser.role,
      details: { groupId: newGroup._id, code: newGroup.code, name: newGroup.name }
    });
    saveDb(db);
    return ok(config, 201, newGroup, 'Academic group created successfully');
  }

  const groupIdMatch = path.match(/^\/groups\/([^/]+)$/);
  if (groupIdMatch) {
    const groupId = groupIdMatch[1];
    const idx = db.groups.findIndex((g) => g._id === groupId);
    if (idx === -1) return fail(config, 404, 'Academic group not found');

    if (method === 'PATCH') {
      if (currentUser.role !== 'admin') return fail(config, 403, 'Admin access required');
      db.groups[idx] = { ...db.groups[idx], ...body, code: (body.code || db.groups[idx].code).toUpperCase() };
      addAuditLog(db, {
        action: 'GROUP_UPDATE',
        userId: currentUser._id,
        userRole: currentUser.role,
        details: { groupId, code: db.groups[idx].code }
      });
      saveDb(db);
      return ok(config, 200, db.groups[idx], 'Group updated successfully');
    }

    if (method === 'DELETE') {
      if (currentUser.role !== 'admin') return fail(config, 403, 'Admin access required');
      const [removed] = db.groups.splice(idx, 1);
      db.users.forEach((u) => {
        if (u.academicGroup === groupId) u.academicGroup = null;
      });
      addAuditLog(db, {
        action: 'GROUP_DELETE',
        userId: currentUser._id,
        userRole: currentUser.role,
        details: { groupId: removed._id, code: removed.code }
      });
      saveDb(db);
      return ok(config, 200, null, 'Group deleted successfully');
    }
  }

  // ---------------- USERS ----------------
  if (method === 'GET' && path === '/users') {
    if (currentUser.role !== 'admin') return fail(config, 403, 'Admin access required');
    const roleFilter = query.get('role') || '';
    const groupFilter = query.get('academicGroup') || '';
    const search = (query.get('search') || '').trim().toLowerCase();
    const page = parseInt(query.get('page') || '1', 10);
    const limit = parseInt(query.get('limit') || '10', 10);

    let list = db.users.filter((u) => {
      if (roleFilter && u.role !== roleFilter) return false;
      if (groupFilter && u.academicGroup !== groupFilter) return false;
      if (search) {
        return (
          u.name.toLowerCase().includes(search) ||
          u.email.toLowerCase().includes(search) ||
          (u.studentId && u.studentId.toLowerCase().includes(search))
        );
      }
      return true;
    });

    list = [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const total = list.length;
    const paged = list.slice((page - 1) * limit, page * limit).map((u) => sanitizeUser(db, u));
    return ok(
      config,
      200,
      { users: paged, pagination: { total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) } },
      'Users fetched successfully'
    );
  }

  if (method === 'POST' && path === '/users') {
    if (currentUser.role !== 'admin') return fail(config, 403, 'Admin access required');
    const email = (body.email || '').trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      return fail(config, 400, 'User with this email already exists');
    }
    const newUser = {
      _id: generateId('usr'),
      name: (body.name || '').trim(),
      email,
      password: body.password || 'Password@123',
      role: body.role || 'student',
      studentId: body.studentId || undefined,
      facultyId: body.facultyId || undefined,
      department: body.department || '',
      bio: '',
      academicGroup: body.academicGroup || null,
      isActive: true,
      createdAt: new Date().toISOString()
    };
    db.users.push(newUser);
    addAuditLog(db, {
      action: 'USER_CREATE',
      userId: currentUser._id,
      userRole: currentUser.role,
      details: { targetUserId: newUser._id, email: newUser.email, role: newUser.role }
    });
    saveDb(db);
    return ok(config, 201, sanitizeUser(db, newUser), 'User created successfully');
  }

  const userIdMatch = path.match(/^\/users\/([^/]+)$/);
  if (userIdMatch) {
    if (currentUser.role !== 'admin') return fail(config, 403, 'Admin access required');
    const userId = userIdMatch[1];
    const user = db.users.find((u) => u._id === userId);
    if (!user) return fail(config, 404, 'User not found');

    if (method === 'PATCH') {
      const updates = { ...body };
      delete updates.password;
      if (updates.academicGroup === '') updates.academicGroup = null;
      Object.assign(user, updates);
      addAuditLog(db, {
        action: 'USER_UPDATE',
        userId: currentUser._id,
        userRole: currentUser.role,
        details: { targetUserId: user._id, updatedFields: Object.keys(updates) }
      });
      saveDb(db);
      return ok(config, 200, sanitizeUser(db, user), 'User updated successfully');
    }

    if (method === 'DELETE') {
      user.isActive = false;
      addAuditLog(db, {
        action: 'USER_STATUS_CHANGE',
        userId: currentUser._id,
        userRole: currentUser.role,
        details: { targetUserId: user._id, isActive: false }
      });
      saveDb(db);
      return ok(config, 200, null, 'User deactivated successfully');
    }
  }

  // ---------------- QUESTIONS ----------------
  if (method === 'GET' && path === '/questions') {
    if (currentUser.role === 'student') return fail(config, 403, 'Faculty or Admin access required');
    const subject = (query.get('subject') || '').trim().toLowerCase();
    const topic = (query.get('topic') || '').trim().toLowerCase();
    const difficulty = query.get('difficulty') || '';
    const type = query.get('type') || '';
    const search = (query.get('search') || '').trim().toLowerCase();
    const page = parseInt(query.get('page') || '1', 10);
    const limit = parseInt(query.get('limit') || '10', 10);

    let list = db.questions.filter((q) => {
      if (subject && q.subject.toLowerCase() !== subject) return false;
      if (topic && q.topic.toLowerCase() !== topic) return false;
      if (difficulty && q.difficulty !== difficulty) return false;
      if (type && q.type !== type) return false;
      if (search) {
        return (
          q.title.toLowerCase().includes(search) ||
          q.subject.toLowerCase().includes(search) ||
          q.topic.toLowerCase().includes(search)
        );
      }
      return true;
    });

    list = [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const total = list.length;
    const paged = list.slice((page - 1) * limit, page * limit).map((q) => {
      const creator = db.users.find((u) => u._id === q.createdBy);
      return {
        ...q,
        createdBy: creator ? { _id: creator._id, name: creator.name, email: creator.email, role: creator.role } : q.createdBy
      };
    });

    return ok(
      config,
      200,
      { questions: paged, pagination: { total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) } },
      'Questions fetched successfully'
    );
  }

  if (method === 'POST' && path === '/questions') {
    if (currentUser.role === 'student') return fail(config, 403, 'Faculty or Admin access required');
    const type = body.type || 'mcq';
    let resolvedOptions = body.options || [];
    let resolvedCorrectAnswer = body.correctAnswer;

    if (type === 'mcq') {
      if (!Array.isArray(resolvedOptions) || resolvedOptions.length < 2) {
        return fail(config, 400, 'MCQ questions require at least 2 options');
      }
      const optionIds = resolvedOptions.map((o) => o.id);
      if (!optionIds.includes(resolvedCorrectAnswer)) {
        return fail(config, 400, `The correctAnswer '${resolvedCorrectAnswer}' does not match any provided option ID`);
      }
    } else if (type === 'true_false') {
      resolvedOptions = [
        { id: 'True', text: 'True' },
        { id: 'False', text: 'False' }
      ];
      const norm = (resolvedCorrectAnswer || '').trim().toLowerCase();
      resolvedCorrectAnswer = norm === 'false' || norm === 'f' ? 'False' : 'True';
    } else {
      resolvedOptions = [];
    }

    const question = {
      _id: generateId('q'),
      title: (body.title || '').trim(),
      type,
      subject: (body.subject || '').trim(),
      topic: (body.topic || '').trim(),
      difficulty: body.difficulty || 'medium',
      marks: Number(body.marks || 1),
      negativeMarks: Number(body.negativeMarks || 0),
      options: resolvedOptions,
      correctAnswer: resolvedCorrectAnswer,
      explanation: body.explanation || '',
      createdBy: currentUser._id,
      createdAt: new Date().toISOString()
    };

    db.questions.push(question);
    addAuditLog(db, {
      action: 'QUESTION_CREATE',
      userId: currentUser._id,
      userRole: currentUser.role,
      details: { questionId: question._id, title: question.title, subject: question.subject, topic: question.topic }
    });
    saveDb(db);
    return ok(config, 201, question, 'Question created successfully');
  }

  const questionIdMatch = path.match(/^\/questions\/([^/]+)$/);
  if (questionIdMatch) {
    if (currentUser.role === 'student') return fail(config, 403, 'Faculty or Admin access required');
    const qId = questionIdMatch[1];
    const idx = db.questions.findIndex((q) => q._id === qId);
    if (idx === -1) return fail(config, 404, 'Question not found');

    if (method === 'GET') {
      return ok(config, 200, db.questions[idx], 'Question retrieved successfully');
    }

    if (method === 'PATCH') {
      const existing = db.questions[idx];
      const newType = body.type || existing.type;
      let newOptions = body.options !== undefined ? body.options : existing.options;
      let newCorrectAnswer = body.correctAnswer !== undefined ? body.correctAnswer : existing.correctAnswer;

      if (newType === 'true_false') {
        newOptions = [
          { id: 'True', text: 'True' },
          { id: 'False', text: 'False' }
        ];
        const norm = (newCorrectAnswer || '').trim().toLowerCase();
        newCorrectAnswer = norm === 'false' || norm === 'f' ? 'False' : 'True';
      } else if (newType === 'descriptive' || newType === 'short_answer') {
        newOptions = [];
      }

      db.questions[idx] = {
        ...existing,
        ...body,
        type: newType,
        options: newOptions,
        correctAnswer: newCorrectAnswer
      };
      addAuditLog(db, {
        action: 'QUESTION_UPDATE',
        userId: currentUser._id,
        userRole: currentUser.role,
        details: { questionId: qId }
      });
      saveDb(db);
      return ok(config, 200, db.questions[idx], 'Question updated successfully');
    }

    if (method === 'DELETE') {
      db.questions.splice(idx, 1);
      addAuditLog(db, {
        action: 'QUESTION_DELETE',
        userId: currentUser._id,
        userRole: currentUser.role,
        details: { questionId: qId }
      });
      saveDb(db);
      return ok(config, 200, null, 'Question deleted successfully');
    }
  }

  // ---------------- EXAMS ----------------
  if (method === 'GET' && path === '/exams') {
    const status = query.get('status') || '';
    const course = (query.get('course') || '').trim().toLowerCase();
    const search = (query.get('search') || '').trim().toLowerCase();
    const page = parseInt(query.get('page') || '1', 10);
    const limit = parseInt(query.get('limit') || '10', 10);
    const now = Date.now();

    if (currentUser.role === 'student') {
      let assigned = db.exams.filter((ex) => {
        if (ex.status !== 'published') return false;
        const direct = (ex.assignedStudents || []).includes(currentUser._id);
        const byGroup = currentUser.academicGroup && (ex.assignedGroups || []).includes(currentUser.academicGroup);
        return direct || byGroup;
      });
      if (course) assigned = assigned.filter((e) => e.course.toLowerCase() === course);
      if (search) assigned = assigned.filter((e) => e.title.toLowerCase().includes(search));
      assigned.sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

      const total = assigned.length;
      const paged = assigned.slice((page - 1) * limit, page * limit).map((ex) => {
        const populated = populateExam(db, ex);
        // Pick latest attempt for this student
        const studentAttempts = db.attempts
          .filter((a) => a.examId === ex._id && a.studentId === currentUser._id)
          .sort((a, b) => b.attemptNumber - a.attemptNumber);
        const latestAttempt = studentAttempts[0] || null;
        const startMs = new Date(ex.startTime).getTime();
        const endMs = new Date(ex.endTime).getTime();

        return {
          ...populated,
          userAttempt: latestAttempt
            ? {
                _id: latestAttempt._id,
                examId: latestAttempt.examId,
                status: latestAttempt.status,
                score: latestAttempt.score,
                attemptNumber: latestAttempt.attemptNumber
              }
            : null,
          isUpcoming: now < startMs,
          isActive: now >= startMs && now <= endMs,
          isClosed: now > endMs
        };
      });

      return ok(
        config,
        200,
        { exams: paged, pagination: { total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) } },
        'Assigned examinations fetched successfully'
      );
    }

    let list = db.exams.filter((ex) => {
      if (currentUser.role === 'faculty' && ex.facultyId !== currentUser._id) return false;
      if (status && ex.status !== status) return false;
      if (course && ex.course.toLowerCase() !== course) return false;
      if (search) {
        return ex.title.toLowerCase().includes(search) || ex.course.toLowerCase().includes(search);
      }
      return true;
    });
    list = [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const total = list.length;
    const paged = list.slice((page - 1) * limit, page * limit).map((ex) => populateExam(db, ex));
    return ok(
      config,
      200,
      { exams: paged, pagination: { total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) } },
      'Examinations fetched successfully'
    );
  }

  if (method === 'POST' && path === '/exams') {
    if (currentUser.role === 'student') return fail(config, 403, 'Faculty or Admin access required');
    const start = new Date(body.startTime);
    const end = new Date(body.endTime);
    if (end <= start) return fail(config, 400, 'End time must be after start time');

    const qList = body.questions || [];
    if (qList.length === 0) return fail(config, 400, 'Please select at least one question');

    const qMap = new Map(db.questions.map((q) => [q._id, q]));
    let totalMarks = 0;
    const resolvedQuestions = qList.map((q) => {
      const dbQ = qMap.get(q.questionId);
      const assignedMarks = q.marks !== undefined ? Number(q.marks) : dbQ?.marks || 1;
      const assignedNeg =
        q.negativeMarks !== undefined
          ? Number(q.negativeMarks)
          : body.settings?.defaultNegativeMarksPerQuestion || dbQ?.negativeMarks || 0;
      totalMarks += assignedMarks;
      return { questionId: q.questionId, marks: assignedMarks, negativeMarks: assignedNeg };
    });

    const newExam = {
      _id: generateId('exam'),
      title: (body.title || '').trim(),
      description: body.description || '',
      instructions: body.instructions || '',
      course: (body.course || '').trim(),
      facultyId: currentUser._id,
      assignedGroups: body.assignedGroups || [],
      assignedStudents: body.assignedStudents || [],
      questions: resolvedQuestions,
      totalMarks,
      passingMarks: body.passingMarks !== undefined ? Number(body.passingMarks) : Math.round(totalMarks * 0.4),
      durationMinutes: Number(body.durationMinutes || 60),
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      status: 'draft',
      settings: {
        randomizeQuestions: true,
        randomizeOptions: true,
        negativeMarking: false,
        defaultNegativeMarksPerQuestion: 0.5,
        allowRetake: false,
        maxRetakes: 0,
        isResultReleased: false,
        showQuestionReviewToStudent: true,
        ...(body.settings || {})
      },
      createdAt: new Date().toISOString()
    };

    db.exams.push(newExam);
    addAuditLog(db, {
      action: 'EXAM_CREATE',
      userId: currentUser._id,
      userRole: currentUser.role,
      examId: newExam._id,
      details: { title: newExam.title, totalMarks, durationMinutes: newExam.durationMinutes }
    });
    saveDb(db);
    return ok(config, 201, newExam, 'Examination created successfully');
  }

  const examActionMatch = path.match(/^\/exams\/([^/]+)\/(publish|unpublish|release-results)$/);
  if (examActionMatch && method === 'POST') {
    const [, examId, action] = examActionMatch;
    const exam = db.exams.find((e) => e._id === examId);
    if (!exam) return fail(config, 404, 'Examination not found');
    if (currentUser.role === 'faculty' && exam.facultyId !== currentUser._id) {
      return fail(config, 403, 'You are not authorized to modify this examination');
    }

    if (action === 'publish') {
      if (!exam.questions || exam.questions.length === 0) {
        return fail(config, 400, 'Cannot publish an examination without any questions');
      }
      exam.status = 'published';
      addAuditLog(db, {
        action: 'EXAM_PUBLISH',
        userId: currentUser._id,
        userRole: currentUser.role,
        examId: exam._id,
        details: { title: exam.title }
      });
      saveDb(db);
      mockSocket.serverBroadcast('exam:published', {
        examId: exam._id,
        title: exam.title,
        course: exam.course,
        startTime: exam.startTime,
        endTime: exam.endTime
      });
      return ok(config, 200, exam, 'Examination published successfully');
    }

    if (action === 'unpublish') {
      const attemptCount = db.attempts.filter((a) => a.examId === examId).length;
      if (attemptCount > 0) {
        return fail(config, 400, 'Cannot unpublish an examination that already has student attempts');
      }
      exam.status = 'draft';
      addAuditLog(db, {
        action: 'EXAM_UNPUBLISH',
        userId: currentUser._id,
        userRole: currentUser.role,
        examId: exam._id,
        details: { title: exam.title }
      });
      saveDb(db);
      return ok(config, 200, exam, 'Examination unpublished and moved back to draft');
    }

    if (action === 'release-results') {
      exam.settings.isResultReleased = true;
      if (body.showQuestionReview !== undefined) {
        exam.settings.showQuestionReviewToStudent = body.showQuestionReview;
      }
      addAuditLog(db, {
        action: 'RESULT_RELEASE',
        userId: currentUser._id,
        userRole: currentUser.role,
        examId: exam._id,
        details: { title: exam.title }
      });
      saveDb(db);
      mockSocket.serverBroadcast('exam:results_released', {
        examId: exam._id,
        title: exam.title
      });
      return ok(config, 200, exam, 'Results have been released to students');
    }
  }

  const examIdMatch = path.match(/^\/exams\/([^/]+)$/);
  if (examIdMatch) {
    const examId = examIdMatch[1];
    const idx = db.exams.findIndex((e) => e._id === examId);
    if (idx === -1) return fail(config, 404, 'Examination not found');
    const exam = db.exams[idx];

    if (method === 'GET') {
      const populated = populateExam(db, exam);
      if (currentUser.role === 'student') {
        const direct = (exam.assignedStudents || []).includes(currentUser._id);
        const byGroup = currentUser.academicGroup && (exam.assignedGroups || []).includes(currentUser.academicGroup);
        if (!direct && !byGroup) {
          return fail(config, 403, 'You are not assigned or authorized to access this examination');
        }
        if (exam.status !== 'published') {
          return fail(config, 403, 'This examination is not yet published');
        }
        const { questions, ...safeExam } = populated;
        safeExam.questionCount = Array.isArray(questions) ? questions.length : 0;
        const attempt = db.attempts
          .filter((a) => a.examId === exam._id && a.studentId === currentUser._id)
          .sort((a, b) => b.attemptNumber - a.attemptNumber)[0];
        safeExam.userAttempt = attempt || null;
        return ok(config, 200, safeExam, 'Examination details fetched');
      }

      if (currentUser.role === 'faculty' && exam.facultyId !== currentUser._id) {
        return fail(config, 403, 'You are not authorized to view this examination');
      }
      return ok(config, 200, populated, 'Examination fetched successfully');
    }

    if (method === 'PATCH') {
      if (currentUser.role === 'student') return fail(config, 403, 'Unauthorized');
      if (currentUser.role === 'faculty' && exam.facultyId !== currentUser._id) {
        return fail(config, 403, 'You are not authorized to update this examination');
      }
      const attemptCount = db.attempts.filter((a) => a.examId === examId).length;
      if (attemptCount > 0 && body.questions) {
        return fail(
          config,
          400,
          'Cannot modify questions of an examination for which attempts have already been initiated'
        );
      }

      const updates = { ...body };
      if (updates.questions) {
        const qMap = new Map(db.questions.map((q) => [q._id, q]));
        let totalMarks = 0;
        updates.questions = updates.questions.map((q) => {
          const dbQ = qMap.get(q.questionId);
          const assignedMarks = q.marks !== undefined ? Number(q.marks) : dbQ?.marks || 1;
          totalMarks += assignedMarks;
          return {
            questionId: q.questionId,
            marks: assignedMarks,
            negativeMarks: q.negativeMarks !== undefined ? Number(q.negativeMarks) : 0
          };
        });
        updates.totalMarks = totalMarks;
      }

      db.exams[idx] = { ...exam, ...updates };
      addAuditLog(db, {
        action: 'EXAM_UPDATE',
        userId: currentUser._id,
        userRole: currentUser.role,
        examId: exam._id,
        details: { updates: Object.keys(body) }
      });
      saveDb(db);
      return ok(config, 200, db.exams[idx], 'Examination updated successfully');
    }

    if (method === 'DELETE') {
      if (currentUser.role === 'student') return fail(config, 403, 'Unauthorized');
      if (currentUser.role === 'faculty' && exam.facultyId !== currentUser._id) {
        return fail(config, 403, 'You are not authorized to delete this examination');
      }
      const attemptCount = db.attempts.filter((a) => a.examId === examId).length;
      if (attemptCount > 0) {
        return fail(config, 400, 'Cannot delete examination because students have already attempted it');
      }
      db.exams.splice(idx, 1);
      addAuditLog(db, {
        action: 'EXAM_DELETE',
        userId: currentUser._id,
        userRole: currentUser.role,
        examId
      });
      saveDb(db);
      return ok(config, 200, null, 'Examination deleted successfully');
    }
  }

  // ---------------- ATTEMPTS ----------------
  if (method === 'GET' && path === '/attempts/my-attempts') {
    const examMap = new Map(db.exams.map((e) => [e._id, e]));
    const myAttempts = db.attempts
      .filter((a) => a.studentId === currentUser._id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((att) => {
        const exam = examMap.get(att.examId);
        const isResultReleased = Boolean(exam?.settings?.isResultReleased);
        return {
          _id: att._id,
          examId: exam?._id,
          examTitle: exam?.title || 'Deleted Examination',
          examCourse: exam?.course || '',
          totalMarks: exam?.totalMarks || att.score?.maxScore || 0,
          passingMarks: exam?.passingMarks || 0,
          attemptNumber: att.attemptNumber,
          status: att.status,
          startTime: att.startTime,
          submittedAt: att.submittedAt,
          isResultReleased,
          showQuestionReview: Boolean(exam?.settings?.showQuestionReviewToStudent),
          score: isResultReleased ? att.score : null
        };
      });

    return ok(config, 200, myAttempts, 'Student attempt history retrieved successfully');
  }

  const startAttemptMatch = path.match(/^\/attempts\/exams\/([^/]+)\/start$/);
  if (startAttemptMatch && method === 'POST') {
    const examId = startAttemptMatch[1];
    const exam = db.exams.find((e) => e._id === examId);
    if (!exam) return fail(config, 404, 'Examination not found');
    if (exam.status !== 'published') return fail(config, 400, 'Examination is not active or published');

    const direct = (exam.assignedStudents || []).includes(currentUser._id);
    const byGroup = currentUser.academicGroup && (exam.assignedGroups || []).includes(currentUser.academicGroup);
    if (!direct && !byGroup) {
      return fail(config, 403, 'You are not assigned to take this examination');
    }

    const now = Date.now();
    if (now < new Date(exam.startTime).getTime()) {
      return fail(config, 400, `Examination has not started yet. It begins at ${new Date(exam.startTime).toLocaleString()}`);
    }
    if (now > new Date(exam.endTime).getTime()) {
      return fail(config, 400, 'Examination schedule has already closed');
    }

    const existingAttempts = db.attempts
      .filter((a) => a.examId === examId && a.studentId === currentUser._id)
      .sort((a, b) => b.attemptNumber - a.attemptNumber);

    const qMap = new Map(db.questions.map((q) => [q._id, q]));
    const buildSanitizedQuestions = (shuffled) =>
      shuffled.map((sq) => {
        const dbQ = qMap.get(sq.questionId);
        const eq = exam.questions.find((item) => item.questionId === sq.questionId);
        return {
          questionId: sq.questionId,
          order: sq.order,
          title: dbQ?.title,
          type: dbQ?.type,
          subject: dbQ?.subject,
          topic: dbQ?.topic,
          marks: eq?.marks ?? dbQ?.marks,
          options: sq.options
        };
      });

    if (existingAttempts.length > 0) {
      const activeAttempt = existingAttempts.find((a) => a.status === 'in_progress');
      if (activeAttempt) {
        if (now > new Date(activeAttempt.expiresAt).getTime()) {
          evaluateAttempt(db, activeAttempt, exam, activeAttempt.responses);
          activeAttempt.status = 'expired';
          saveDb(db);
        } else {
          return ok(
            config,
            200,
            {
              attemptId: activeAttempt._id,
              examTitle: exam.title,
              examCourse: exam.course,
              totalMarks: exam.totalMarks,
              passingMarks: exam.passingMarks,
              negativeMarking: Boolean(exam.settings?.negativeMarking),
              startTime: activeAttempt.startTime,
              expiresAt: activeAttempt.expiresAt,
              timeRemainingSeconds: Math.max(
                0,
                Math.floor((new Date(activeAttempt.expiresAt).getTime() - now) / 1000)
              ),
              questions: buildSanitizedQuestions(activeAttempt.shuffledQuestions),
              savedResponses: activeAttempt.responses,
              markedForReview: activeAttempt.markedForReview || []
            },
            'Resumed existing examination attempt'
          );
        }
      }

      const completedCount = existingAttempts.filter((a) => a.status !== 'in_progress').length;
      if (!exam.settings?.allowRetake) {
        return fail(config, 400, 'You have already submitted this examination and retakes are not permitted');
      }
      const maxRetakes = exam.settings.maxRetakes || 1;
      if (completedCount >= maxRetakes + 1) {
        return fail(config, 400, `Maximum attempt limit reached (${maxRetakes + 1} total allowed)`);
      }
    }

    const durationEnd = now + exam.durationMinutes * 60000;
    const examEnd = new Date(exam.endTime).getTime();
    const expiresAt = new Date(Math.min(durationEnd, examEnd)).toISOString();

    const examQuestions = exam.questions.map((eq) => qMap.get(eq.questionId)).filter(Boolean);
    const shuffledQuestions = prepareShuffledQuestions(exam, examQuestions);
    const newAttemptNumber = existingAttempts.length + 1;

    const newAttempt = {
      _id: generateId('att'),
      examId: exam._id,
      studentId: currentUser._id,
      attemptNumber: newAttemptNumber,
      startTime: new Date(now).toISOString(),
      expiresAt,
      submittedAt: null,
      status: 'in_progress',
      shuffledQuestions,
      markedForReview: [],
      responses: [],
      score: {
        totalScore: 0,
        maxScore: exam.totalMarks,
        percentage: 0,
        passed: false,
        correctAnswersCount: 0,
        wrongAnswersCount: 0,
        unansweredCount: 0
      },
      createdAt: new Date(now).toISOString()
    };

    db.attempts.push(newAttempt);
    addAuditLog(db, {
      action: 'ATTEMPT_START',
      userId: currentUser._id,
      userRole: currentUser.role,
      examId: exam._id,
      details: { attemptId: newAttempt._id, attemptNumber: newAttemptNumber }
    });
    saveDb(db);

    mockSocket.serverBroadcast('exam:attempt_started', {
      examId: exam._id,
      attemptId: newAttempt._id,
      studentId: currentUser._id,
      studentName: currentUser.name,
      studentEmail: currentUser.email,
      attemptNumber: newAttemptNumber,
      startTime: newAttempt.startTime
    });

    const sanitizedQuestions = buildSanitizedQuestions(shuffledQuestions);
    return ok(
      config,
      201,
      {
        attemptId: newAttempt._id,
        examTitle: exam.title,
        examCourse: exam.course,
        totalMarks: exam.totalMarks,
        passingMarks: exam.passingMarks,
        negativeMarking: Boolean(exam.settings?.negativeMarking),
        startTime: newAttempt.startTime,
        expiresAt: newAttempt.expiresAt,
        durationMinutes: exam.durationMinutes,
        timeRemainingSeconds: Math.max(0, Math.floor((new Date(expiresAt).getTime() - now) / 1000)),
        totalQuestions: sanitizedQuestions.length,
        questions: sanitizedQuestions,
        markedForReview: []
      },
      'Examination attempt started successfully'
    );
  }

  const saveAnswerMatch = path.match(/^\/attempts\/([^/]+)\/save-answer$/);
  if (saveAnswerMatch && method === 'POST') {
    const attemptId = saveAnswerMatch[1];
    const attempt = db.attempts.find((a) => a._id === attemptId);
    if (!attempt) return fail(config, 404, 'Attempt not found');
    if (attempt.studentId !== currentUser._id) return fail(config, 403, 'Unauthorized access to this attempt');
    if (attempt.status !== 'in_progress') {
      return fail(config, 400, `Cannot save answer. Attempt status is '${attempt.status}'`);
    }

    const { questionId, selectedOption, descriptiveAnswer, isMarkedForReview } = body;
    if (typeof isMarkedForReview === 'boolean') {
      const set = new Set(attempt.markedForReview || []);
      if (isMarkedForReview) set.add(questionId);
      else set.delete(questionId);
      attempt.markedForReview = Array.from(set);
    }

    if (selectedOption !== undefined || descriptiveAnswer !== undefined) {
      const idx = attempt.responses.findIndex((r) => r.questionId === questionId);
      if (idx > -1) {
        if (selectedOption !== undefined) attempt.responses[idx].selectedOption = selectedOption;
        if (descriptiveAnswer !== undefined) attempt.responses[idx].descriptiveAnswer = descriptiveAnswer;
      } else {
        attempt.responses.push({
          questionId,
          selectedOption: selectedOption || null,
          descriptiveAnswer: descriptiveAnswer || ''
        });
      }
    }

    saveDb(db);
    return ok(
      config,
      200,
      { questionId, markedForReview: attempt.markedForReview },
      'Answer saved successfully'
    );
  }

  const submitAttemptMatch = path.match(/^\/attempts\/([^/]+)\/submit$/);
  if (submitAttemptMatch && method === 'POST') {
    const attemptId = submitAttemptMatch[1];
    const attempt = db.attempts.find((a) => a._id === attemptId);
    if (!attempt) return fail(config, 404, 'Attempt not found');
    if (attempt.studentId !== currentUser._id) return fail(config, 403, 'Unauthorized access to this attempt');
    if (attempt.status !== 'in_progress') {
      return fail(config, 400, `This attempt has already been submitted or completed with status '${attempt.status}'`);
    }

    const exam = db.exams.find((e) => e._id === attempt.examId);
    if (!exam) return fail(config, 404, 'Associated examination not found');

    const responseMap = new Map();
    attempt.responses.forEach((r) => responseMap.set(r.questionId, r));
    (body.responses || []).forEach((r) => {
      if (r.questionId) responseMap.set(r.questionId, r);
    });

    evaluateAttempt(db, attempt, exam, Array.from(responseMap.values()));

    addAuditLog(db, {
      action: body.isAutoSubmit ? 'ATTEMPT_AUTO_SUBMIT' : 'ATTEMPT_SUBMIT',
      userId: currentUser._id,
      userRole: currentUser.role,
      examId: exam._id,
      details: {
        attemptId: attempt._id,
        score: attempt.score.totalScore,
        status: attempt.status,
        isAutoSubmit: Boolean(body.isAutoSubmit)
      }
    });
    saveDb(db);

    mockSocket.serverBroadcast('exam:attempt_submitted', {
      examId: exam._id,
      attemptId: attempt._id,
      studentId: currentUser._id,
      studentName: currentUser.name,
      studentEmail: currentUser.email,
      submittedAt: attempt.submittedAt,
      totalScore: attempt.score.totalScore,
      maxScore: attempt.score.maxScore,
      status: attempt.status
    });

    const isResultReleased = Boolean(exam.settings?.isResultReleased);
    const responseData = {
      attemptId: attempt._id,
      status: attempt.status,
      submittedAt: attempt.submittedAt,
      isResultReleased
    };
    if (isResultReleased) responseData.score = attempt.score;

    return ok(
      config,
      200,
      responseData,
      isResultReleased
        ? 'Examination submitted and evaluated successfully'
        : 'Examination submitted successfully. Results will be available once released by the instructor.'
    );
  }

  const evalDescriptiveMatch = path.match(/^\/attempts\/([^/]+)\/evaluate-descriptive$/);
  if (evalDescriptiveMatch && method === 'POST') {
    if (currentUser.role === 'student') return fail(config, 403, 'Unauthorized');
    const attemptId = evalDescriptiveMatch[1];
    const attempt = db.attempts.find((a) => a._id === attemptId);
    if (!attempt) return fail(config, 404, 'Attempt not found');
    const exam = db.exams.find((e) => e._id === attempt.examId);
    if (!exam) return fail(config, 404, 'Associated examination not found');
    if (currentUser.role === 'faculty' && exam.facultyId !== currentUser._id) {
      return fail(config, 403, 'You are not authorized to grade this examination');
    }

    evaluateDescriptiveResponses(attempt, exam, body.evaluations || [], currentUser._id);
    addAuditLog(db, {
      action: 'DESCRIPTIVE_EVALUATE',
      userId: currentUser._id,
      userRole: currentUser.role,
      examId: exam._id,
      details: { attemptId: attempt._id, evaluatedCount: (body.evaluations || []).length }
    });
    saveDb(db);

    mockSocket.serverBroadcast('exam:evaluated', {
      examId: exam._id,
      attemptId: attempt._id,
      status: attempt.status
    });

    return ok(config, 200, populateAttempt(db, attempt), 'Descriptive answers evaluated and scores updated successfully');
  }

  const resultMatch = path.match(/^\/attempts\/([^/]+)\/result$/);
  if (resultMatch && method === 'GET') {
    const attemptId = resultMatch[1];
    const attempt = db.attempts.find((a) => a._id === attemptId);
    if (!attempt) return fail(config, 404, 'Attempt not found');
    const exam = db.exams.find((e) => e._id === attempt.examId);
    if (!exam) return fail(config, 404, 'Associated examination not found');

    const populated = populateAttempt(db, attempt);

    if (currentUser.role === 'student') {
      if (attempt.studentId !== currentUser._id) {
        return fail(config, 403, 'Unauthorized to view this attempt result');
      }
      if (!exam.settings?.isResultReleased) {
        return fail(config, 403, 'Examination results have not yet been released by the instructor');
      }

      const resultObj = {
        ...populated,
        examTitle: exam.title,
        examCourse: exam.course,
        passingMarks: exam.passingMarks,
        durationMinutes: exam.durationMinutes
      };

      if (!exam.settings?.showQuestionReviewToStudent) {
        delete resultObj.responses;
        delete resultObj.shuffledQuestions;
      } else {
        resultObj.responses = populated.responses.map((resp) => {
          const q = resp.questionId;
          return {
            questionId: q?._id,
            title: q?.title,
            type: q?.type,
            options: q?.options,
            correctAnswer: q?.correctAnswer,
            explanation: q?.explanation,
            selectedOption: resp.selectedOption,
            descriptiveAnswer: resp.descriptiveAnswer,
            isCorrect: resp.isCorrect,
            marksAwarded: resp.marksAwarded,
            maxMarks: resp.maxMarks,
            facultyFeedback: resp.facultyFeedback
          };
        });
      }

      return ok(config, 200, resultObj, 'Examination result retrieved');
    }

    if (currentUser.role === 'faculty' && exam.facultyId !== currentUser._id) {
      return fail(config, 403, 'You are not authorized to view attempts for this examination');
    }
    return ok(config, 200, populated, 'Attempt retrieved successfully');
  }

  const facultyAttemptsMatch = path.match(/^\/attempts\/exams\/([^/]+)\/attempts$/);
  if (facultyAttemptsMatch && method === 'GET') {
    if (currentUser.role === 'student') return fail(config, 403, 'Unauthorized');
    const examId = facultyAttemptsMatch[1];
    const exam = db.exams.find((e) => e._id === examId);
    if (!exam) return fail(config, 404, 'Examination not found');
    if (currentUser.role === 'faculty' && exam.facultyId !== currentUser._id) {
      return fail(config, 403, 'You are not authorized to view attempts for this examination');
    }

    const status = query.get('status') || '';
    const page = parseInt(query.get('page') || '1', 10);
    const limit = parseInt(query.get('limit') || '10', 10);

    let list = db.attempts.filter((a) => a.examId === examId && (!status || a.status === status));
    list.sort((a, b) => new Date(b.submittedAt || b.createdAt) - new Date(a.submittedAt || a.createdAt));

    const total = list.length;
    const paged = list.slice((page - 1) * limit, page * limit).map((a) => populateAttempt(db, a));
    return ok(
      config,
      200,
      { attempts: paged, pagination: { total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) } },
      'Exam attempts fetched successfully'
    );
  }

  // ---------------- ANALYTICS ----------------
  const analyticsMatch = path.match(/^\/analytics\/exams\/([^/]+)\/(overview|questions|sections|leaderboard)$/);
  if (analyticsMatch && method === 'GET') {
    if (currentUser.role === 'student') return fail(config, 403, 'Unauthorized');
    const [, examId, kind] = analyticsMatch;
    const exam = db.exams.find((e) => e._id === examId);
    if (!exam) return fail(config, 404, 'Examination not found');
    if (currentUser.role === 'faculty' && exam.facultyId !== currentUser._id) {
      return fail(config, 403, 'Unauthorized');
    }

    const completed = db.attempts.filter(
      (a) => a.examId === examId && (a.status === 'submitted' || a.status === 'evaluated')
    );

    if (kind === 'overview') {
      const totalSubmissions = completed.length;
      const activeAttemptsCount = db.attempts.filter((a) => a.examId === examId && a.status === 'in_progress').length;
      const scores = completed.map((a) => a.score?.totalScore || 0);
      const passedCount = completed.filter((a) => a.score?.passed).length;
      const failedCount = totalSubmissions - passedCount;

      return ok(
        config,
        200,
        {
          examId,
          totalSubmissions,
          averageScore: totalSubmissions ? round2(scores.reduce((s, v) => s + v, 0) / totalSubmissions) : 0,
          highestScore: totalSubmissions ? round2(Math.max(...scores)) : 0,
          lowestScore: totalSubmissions ? round2(Math.min(...scores)) : 0,
          averagePercentage: totalSubmissions
            ? round2(completed.reduce((s, a) => s + (a.score?.percentage || 0), 0) / totalSubmissions)
            : 0,
          passedCount,
          failedCount,
          passRatePercentage: totalSubmissions ? round2((passedCount / totalSubmissions) * 100) : 0,
          activeAttemptsCount,
          totalQuestions: exam.questions.length,
          totalExamMarks: exam.totalMarks,
          passingMarks: exam.passingMarks
        },
        'Overview analytics fetched'
      );
    }

    if (kind === 'questions') {
      const qMap = new Map(db.questions.map((q) => [q._id, q]));
      const agg = new Map();
      completed.forEach((att) => {
        (att.responses || []).forEach((resp) => {
          const qId = resp.questionId;
          if (!agg.has(qId)) {
            const q = qMap.get(qId);
            agg.set(qId, {
              questionId: qId,
              title: q?.title || 'Question',
              type: q?.type || 'mcq',
              subject: q?.subject || '',
              topic: q?.topic || '',
              difficulty: q?.difficulty || 'medium',
              maxMarks: resp.maxMarks || q?.marks || 0,
              totalAttempts: 0,
              correctCount: 0,
              wrongCount: 0,
              unansweredCount: 0,
              sumMarks: 0
            });
          }
          const entry = agg.get(qId);
          entry.totalAttempts += 1;
          if (resp.isCorrect === true) entry.correctCount += 1;
          else if (resp.isCorrect === false) entry.wrongCount += 1;
          if (!resp.selectedOption && !resp.descriptiveAnswer) entry.unansweredCount += 1;
          entry.sumMarks += resp.marksAwarded || 0;
        });
      });

      const list = Array.from(agg.values())
        .map((e) => ({
          ...e,
          averageMarksAwarded: e.totalAttempts ? round2(e.sumMarks / e.totalAttempts) : 0,
          accuracyRatePercentage: e.totalAttempts ? round2((e.correctCount / e.totalAttempts) * 100) : 0
        }))
        .sort((a, b) => a.accuracyRatePercentage - b.accuracyRatePercentage);

      return ok(config, 200, list, 'Question analytics fetched');
    }

    if (kind === 'sections') {
      const userMap = new Map(db.users.map((u) => [u._id, u]));
      const groupMap = new Map(db.groups.map((g) => [g._id, g]));
      const agg = new Map();

      completed.forEach((att) => {
        const stu = userMap.get(att.studentId);
        const grp = stu?.academicGroup ? groupMap.get(stu.academicGroup) : null;
        const gKey = grp ? grp._id : 'Unassigned';
        if (!agg.has(gKey)) {
          agg.set(gKey, {
            groupId: gKey,
            groupName: grp?.name || 'General / Unassigned',
            groupCode: grp?.code || 'N/A',
            department: grp?.department || 'N/A',
            scores: [],
            passedCount: 0
          });
        }
        const entry = agg.get(gKey);
        entry.scores.push(att.score?.totalScore || 0);
        if (att.score?.passed) entry.passedCount += 1;
      });

      const list = Array.from(agg.values())
        .map((e) => {
          const totalSubmissions = e.scores.length;
          return {
            groupId: e.groupId,
            groupName: e.groupName,
            groupCode: e.groupCode,
            department: e.department,
            totalSubmissions,
            averageScore: round2(e.scores.reduce((s, v) => s + v, 0) / totalSubmissions),
            highestScore: round2(Math.max(...e.scores)),
            lowestScore: round2(Math.min(...e.scores)),
            passedCount: e.passedCount,
            passRatePercentage: round2((e.passedCount / totalSubmissions) * 100)
          };
        })
        .sort((a, b) => b.averageScore - a.averageScore);

      return ok(config, 200, list, 'Section analytics fetched');
    }

    if (kind === 'leaderboard') {
      const userMap = new Map(db.users.map((u) => [u._id, u]));
      const groupMap = new Map(db.groups.map((g) => [g._id, g]));
      const list = completed
        .map((att) => {
          const stu = userMap.get(att.studentId);
          const grp = stu?.academicGroup ? groupMap.get(stu.academicGroup) : null;
          const timeTakenSeconds = att.submittedAt
            ? Math.round((new Date(att.submittedAt) - new Date(att.startTime)) / 1000)
            : 0;
          return {
            _id: att._id,
            studentId: stu?._id,
            studentName: stu?.name || 'Student',
            studentEmail: stu?.email || '',
            studentRollNo: stu?.studentId || 'N/A',
            groupName: grp?.name || 'N/A',
            totalScore: att.score?.totalScore || 0,
            maxScore: att.score?.maxScore || exam.totalMarks,
            percentage: att.score?.percentage || 0,
            passed: Boolean(att.score?.passed),
            status: att.status,
            submittedAt: att.submittedAt,
            timeTakenSeconds
          };
        })
        .sort((a, b) => b.totalScore - a.totalScore || a.timeTakenSeconds - b.timeTakenSeconds)
        .map((item, idx) => ({ ...item, rank: idx + 1 }));

      return ok(config, 200, list, 'Leaderboard fetched');
    }
  }

  // ---------------- AUDIT LOGS ----------------
  if (method === 'GET' && path === '/audit-logs') {
    if (currentUser.role !== 'admin') return fail(config, 403, 'Admin access required');
    const action = query.get('action') || '';
    const userId = query.get('userId') || '';
    const examId = query.get('examId') || '';
    const page = parseInt(query.get('page') || '1', 10);
    const limit = parseInt(query.get('limit') || '20', 10);

    const userMap = new Map(db.users.map((u) => [u._id, u]));
    const examMap = new Map(db.exams.map((e) => [e._id, e]));

    const filtered = db.auditLogs.filter((l) => {
      if (action && l.action !== action) return false;
      if (userId && l.userId !== userId) return false;
      if (examId && l.examId !== examId) return false;
      return true;
    });

    const total = filtered.length;
    const paged = filtered.slice((page - 1) * limit, page * limit).map((l) => {
      const u = l.userId ? userMap.get(l.userId) : null;
      const ex = l.examId ? examMap.get(l.examId) : null;
      return {
        ...l,
        userId: u ? { _id: u._id, name: u.name, email: u.email, role: u.role } : null,
        examId: ex ? { _id: ex._id, title: ex.title, course: ex.course } : null
      };
    });

    return ok(
      config,
      200,
      { logs: paged, pagination: { total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) } },
      'Audit logs fetched successfully'
    );
  }

  return fail(config, 404, `Endpoint not found: ${method} ${path}`);
};

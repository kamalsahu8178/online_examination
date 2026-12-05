const DB_STORAGE_KEY = 'exam_portal_mock_db_v1';

export const generateId = (prefix = 'id') =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

const createSeedDatabase = () => {
  const now = Date.now();
  const hour = 3600 * 1000;
  const min = 60 * 1000;

  // 1. Academic Groups
  const groupAId = 'grp_cse_2026_a';
  const groupBId = 'grp_cse_2026_b';
  const groupITId = 'grp_it_2026_a';

  const groups = [
    {
      _id: groupAId,
      name: 'Computer Science & Engineering - Section A',
      code: 'CSE-2026-A',
      department: 'Computer Science',
      semester: 6,
      academicYear: '2025-2026',
      description: 'B.Tech CSE Batch 2022-2026, Section A',
      createdAt: new Date(now - 30 * 24 * hour).toISOString()
    },
    {
      _id: groupBId,
      name: 'Computer Science & Engineering - Section B',
      code: 'CSE-2026-B',
      department: 'Computer Science',
      semester: 6,
      academicYear: '2025-2026',
      description: 'B.Tech CSE Batch 2022-2026, Section B',
      createdAt: new Date(now - 30 * 24 * hour).toISOString()
    },
    {
      _id: groupITId,
      name: 'Information Technology - Section A',
      code: 'IT-2026-A',
      department: 'Information Technology',
      semester: 6,
      academicYear: '2025-2026',
      description: 'B.Tech IT Batch 2022-2026, Section A',
      createdAt: new Date(now - 30 * 24 * hour).toISOString()
    }
  ];

  // 2. Users
  const adminId = 'usr_admin_1';
  const facultySharmaId = 'usr_fac_sharma';
  const facultyPatelId = 'usr_fac_patel';
  const rahulId = 'usr_stu_rahul';
  const ananyaId = 'usr_stu_ananya';
  const rohitId = 'usr_stu_rohit';
  const priyaId = 'usr_stu_priya';
  const adityaId = 'usr_stu_aditya';

  const users = [
    {
      _id: adminId,
      name: 'System Administrator',
      email: 'admin@examportal.edu',
      password: 'Admin@123',
      role: 'admin',
      department: 'Administration',
      bio: 'Institutional Examination Controller',
      academicGroup: null,
      isActive: true,
      createdAt: new Date(now - 25 * 24 * hour).toISOString()
    },
    {
      _id: facultySharmaId,
      name: 'Prof. Ramesh Sharma',
      email: 'prof.sharma@examportal.edu',
      password: 'Faculty@123',
      role: 'faculty',
      facultyId: 'FAC-CSE-001',
      department: 'Computer Science',
      bio: 'Professor of Algorithms & Data Structures',
      academicGroup: null,
      isActive: true,
      createdAt: new Date(now - 24 * 24 * hour).toISOString()
    },
    {
      _id: facultyPatelId,
      name: 'Dr. Priya Patel',
      email: 'dr.patel@examportal.edu',
      password: 'Faculty@123',
      role: 'faculty',
      facultyId: 'FAC-CSE-002',
      department: 'Computer Science',
      bio: 'Associate Professor of Operating Systems & DBMS',
      academicGroup: null,
      isActive: true,
      createdAt: new Date(now - 24 * 24 * hour).toISOString()
    },
    {
      _id: rahulId,
      name: 'Rahul Verma',
      email: 'rahul.verma@student.edu',
      password: 'Student@123',
      role: 'student',
      studentId: '2022CSE014',
      department: 'Computer Science',
      bio: 'B.Tech CSE Semester 6',
      academicGroup: groupAId,
      isActive: true,
      createdAt: new Date(now - 20 * 24 * hour).toISOString()
    },
    {
      _id: ananyaId,
      name: 'Ananya Singh',
      email: 'ananya.singh@student.edu',
      password: 'Student@123',
      role: 'student',
      studentId: '2022CSE028',
      department: 'Computer Science',
      bio: 'B.Tech CSE Semester 6',
      academicGroup: groupAId,
      isActive: true,
      createdAt: new Date(now - 20 * 24 * hour).toISOString()
    },
    {
      _id: rohitId,
      name: 'Rohit Kumar',
      email: 'rohit.kumar@student.edu',
      password: 'Student@123',
      role: 'student',
      studentId: '2022CSE075',
      department: 'Computer Science',
      bio: 'B.Tech CSE Semester 6',
      academicGroup: groupBId,
      isActive: true,
      createdAt: new Date(now - 20 * 24 * hour).toISOString()
    },
    {
      _id: priyaId,
      name: 'Priya Sharma',
      email: 'priya.sharma@student.edu',
      password: 'Student@123',
      role: 'student',
      studentId: '2022CSE082',
      department: 'Computer Science',
      bio: 'B.Tech CSE Semester 6',
      academicGroup: groupBId,
      isActive: true,
      createdAt: new Date(now - 20 * 24 * hour).toISOString()
    },
    {
      _id: adityaId,
      name: 'Aditya Nair',
      email: 'aditya.nair@student.edu',
      password: 'Student@123',
      role: 'student',
      studentId: '2022IT009',
      department: 'Information Technology',
      bio: 'B.Tech IT Semester 6',
      academicGroup: groupITId,
      isActive: true,
      createdAt: new Date(now - 20 * 24 * hour).toISOString()
    }
  ];

  // 3. Questions (10 seeded questions)
  const questions = [
    {
      _id: 'q_1',
      title: 'What is the worst-case time complexity of searching in a Balanced Binary Search Tree (AVL Tree)?',
      type: 'mcq',
      subject: 'Data Structures',
      topic: 'Binary Search Trees',
      difficulty: 'easy',
      marks: 2,
      negativeMarks: 0.5,
      options: [
        { id: 'A', text: 'O(1)' },
        { id: 'B', text: 'O(log n)' },
        { id: 'C', text: 'O(n)' },
        { id: 'D', text: 'O(n log n)' }
      ],
      correctAnswer: 'B',
      explanation: 'AVL trees maintain height balance within factor of 1, guaranteeing O(log n) tree height and search time.',
      createdBy: facultySharmaId,
      createdAt: new Date(now - 10 * 24 * hour).toISOString()
    },
    {
      _id: 'q_2',
      title: 'Which data structure is primarily used for implementing Breadth-First Search (BFS) graph traversal?',
      type: 'mcq',
      subject: 'Data Structures',
      topic: 'Graphs',
      difficulty: 'easy',
      marks: 2,
      negativeMarks: 0.5,
      options: [
        { id: 'A', text: 'Stack' },
        { id: 'B', text: 'Queue' },
        { id: 'C', text: 'Priority Queue' },
        { id: 'D', text: 'Hash Table' }
      ],
      correctAnswer: 'B',
      explanation: 'BFS explores vertices level by level, utilizing a FIFO Queue.',
      createdBy: facultySharmaId,
      createdAt: new Date(now - 9 * 24 * hour).toISOString()
    },
    {
      _id: 'q_3',
      title: 'In dynamic programming, what two key properties must an optimization problem exhibit?',
      type: 'mcq',
      subject: 'Algorithms',
      topic: 'Dynamic Programming',
      difficulty: 'medium',
      marks: 3,
      negativeMarks: 1,
      options: [
        { id: 'A', text: 'Optimal substructure and Overlapping subproblems' },
        { id: 'B', text: 'Greedy choice property and Optimal substructure' },
        { id: 'C', text: 'Divide and conquer and Non-overlapping subproblems' },
        { id: 'D', text: 'Recursion and Backtracking' }
      ],
      correctAnswer: 'A',
      explanation: 'DP applies when solutions can be built from optimal solutions of overlapping subproblems.',
      createdBy: facultySharmaId,
      createdAt: new Date(now - 8 * 24 * hour).toISOString()
    },
    {
      _id: 'q_4',
      title: 'What is the time complexity of building a heap from an unsorted array of n elements using bottom-up Heapify?',
      type: 'mcq',
      subject: 'Data Structures',
      topic: 'Heaps',
      difficulty: 'hard',
      marks: 3,
      negativeMarks: 1,
      options: [
        { id: 'A', text: 'O(n log n)' },
        { id: 'B', text: 'O(n)' },
        { id: 'C', text: 'O(log n)' },
        { id: 'D', text: 'O(n^2)' }
      ],
      correctAnswer: 'B',
      explanation: 'Sum of heights in a binary tree sums to O(n), so Build-Heap is linear time.',
      createdBy: facultySharmaId,
      createdAt: new Date(now - 7 * 24 * hour).toISOString()
    },
    {
      _id: 'q_5',
      title: 'Which page replacement algorithm suffers from Belady’s Anomaly?',
      type: 'mcq',
      subject: 'Operating Systems',
      topic: 'Virtual Memory',
      difficulty: 'medium',
      marks: 2,
      negativeMarks: 0.5,
      options: [
        { id: 'A', text: 'LRU (Least Recently Used)' },
        { id: 'B', text: 'FIFO (First-In-First-Out)' },
        { id: 'C', text: 'Optimal Page Replacement' },
        { id: 'D', text: 'Clock Page Replacement' }
      ],
      correctAnswer: 'B',
      explanation: 'FIFO can incur more page faults as the number of allocated page frames increases.',
      createdBy: facultyPatelId,
      createdAt: new Date(now - 6 * 24 * hour).toISOString()
    },
    {
      _id: 'q_6',
      title: 'Which normal form eliminates partial functional dependencies on candidate keys?',
      type: 'mcq',
      subject: 'DBMS',
      topic: 'Normalization',
      difficulty: 'easy',
      marks: 2,
      negativeMarks: 0.5,
      options: [
        { id: 'A', text: 'First Normal Form (1NF)' },
        { id: 'B', text: 'Second Normal Form (2NF)' },
        { id: 'C', text: 'Third Normal Form (3NF)' },
        { id: 'D', text: 'Boyce-Codd Normal Form (BCNF)' }
      ],
      correctAnswer: 'B',
      explanation: '2NF requires relation to be in 1NF and no non-prime attribute to be partially dependent on candidate key.',
      createdBy: facultyPatelId,
      createdAt: new Date(now - 5 * 24 * hour).toISOString()
    },
    {
      _id: 'q_7',
      title: 'Explain the working of Dijkstra’s Shortest Path Algorithm and its limitation regarding negative edge weights.',
      type: 'descriptive',
      subject: 'Algorithms',
      topic: 'Graph Algorithms',
      difficulty: 'medium',
      marks: 5,
      negativeMarks: 0,
      options: [],
      correctAnswer:
        'Key points: Greedy approach, min-priority queue, relaxation step d[v] = min(d[v], d[u] + w(u,v)). Fails with negative weights because once a vertex is marked visited/extracted, its distance is assumed final.',
      explanation: 'Dijkstra assumes distances are monotonically increasing along path.',
      createdBy: facultySharmaId,
      createdAt: new Date(now - 4 * 24 * hour).toISOString()
    },
    {
      _id: 'q_8',
      title: 'A binary search tree always guarantees O(log n) worst-case lookup time even without balancing.',
      type: 'true_false',
      subject: 'Data Structures',
      topic: 'Binary Search Trees',
      difficulty: 'easy',
      marks: 1,
      negativeMarks: 0,
      options: [
        { id: 'True', text: 'True' },
        { id: 'False', text: 'False' }
      ],
      correctAnswer: 'False',
      explanation: 'An unbalanced BST can degrade into a skewed linked list with O(n) worst-case lookup time.',
      createdBy: facultySharmaId,
      createdAt: new Date(now - 3 * 24 * hour).toISOString()
    },
    {
      _id: 'q_9',
      title: 'Briefly define ACID properties in relational database transactions.',
      type: 'short_answer',
      subject: 'DBMS',
      topic: 'Transactions',
      difficulty: 'medium',
      marks: 3,
      negativeMarks: 0,
      options: [],
      correctAnswer:
        'Atomicity (all or nothing), Consistency (valid state transitions), Isolation (concurrent transactions do not interfere), Durability (committed changes persist).',
      explanation: 'ACID ensures reliable transaction processing in RDBMS.',
      createdBy: facultyPatelId,
      createdAt: new Date(now - 2 * 24 * hour).toISOString()
    },
    {
      _id: 'q_10',
      title: 'HTTP is a stateless application-layer protocol by default.',
      type: 'true_false',
      subject: 'Computer Networks',
      topic: 'Web Protocols',
      difficulty: 'easy',
      marks: 1,
      negativeMarks: 0,
      options: [
        { id: 'True', text: 'True' },
        { id: 'False', text: 'False' }
      ],
      correctAnswer: 'True',
      explanation: 'Each HTTP request is independent; sessions/cookies are layered on top to maintain state.',
      createdBy: facultyPatelId,
      createdAt: new Date(now - 1 * 24 * hour).toISOString()
    }
  ];

  // 4. Examinations
  const startTime = new Date(now - 2 * hour).toISOString();
  const endTime = new Date(now + 48 * hour).toISOString();
  const upcomingStart = new Date(now + 48 * hour).toISOString();
  const upcomingEnd = new Date(now + 72 * hour).toISOString();

  const exam1Id = 'exam_cs301_midterm';
  const exam2Id = 'exam_cs302_systems';
  const exam3Id = 'exam_cs305_algorithms';

  const exams = [
    {
      _id: exam1Id,
      title: 'CS301 - Mid-Term Assessment: Data Structures & Algorithms',
      description: 'Comprehensive mid-semester examination covering Trees, Graphs, DP and Heaps.',
      instructions:
        '1. All objective questions carry negative marking for incorrect answers.\n2. Do not refresh or exit full-screen.\n3. Descriptive questions will be manually evaluated.',
      course: 'CS301 - Data Structures & Algorithms',
      facultyId: facultySharmaId,
      assignedGroups: [groupAId, groupBId],
      assignedStudents: [],
      questions: [
        { questionId: 'q_1', marks: 2, negativeMarks: 0.5 },
        { questionId: 'q_2', marks: 2, negativeMarks: 0.5 },
        { questionId: 'q_3', marks: 3, negativeMarks: 1 },
        { questionId: 'q_4', marks: 3, negativeMarks: 1 },
        { questionId: 'q_7', marks: 5, negativeMarks: 0 }
      ],
      totalMarks: 15,
      passingMarks: 6,
      durationMinutes: 60,
      startTime,
      endTime,
      status: 'published',
      settings: {
        randomizeQuestions: true,
        randomizeOptions: true,
        negativeMarking: true,
        defaultNegativeMarksPerQuestion: 0.5,
        allowRetake: false,
        maxRetakes: 0,
        isResultReleased: true,
        showQuestionReviewToStudent: true
      },
      createdAt: new Date(now - 3 * hour).toISOString()
    },
    {
      _id: exam2Id,
      title: 'CS302 - Operating Systems, DBMS & Networks Quiz',
      description: 'Active assessment combining MCQ, True/False, and Short-Answer questions.',
      instructions:
        '1. Read all questions carefully.\n2. Objective questions (MCQ & True/False) are auto-graded.\n3. Short-answer questions will be reviewed by faculty.',
      course: 'CS302 - Systems Engineering',
      facultyId: facultyPatelId,
      assignedGroups: [groupAId, groupBId],
      assignedStudents: [adityaId],
      questions: [
        { questionId: 'q_5', marks: 2, negativeMarks: 0 },
        { questionId: 'q_6', marks: 2, negativeMarks: 0 },
        { questionId: 'q_8', marks: 1, negativeMarks: 0 },
        { questionId: 'q_10', marks: 1, negativeMarks: 0 },
        { questionId: 'q_9', marks: 3, negativeMarks: 0 }
      ],
      totalMarks: 9,
      passingMarks: 4,
      durationMinutes: 45,
      startTime,
      endTime,
      status: 'published',
      settings: {
        randomizeQuestions: false,
        randomizeOptions: true,
        negativeMarking: false,
        defaultNegativeMarksPerQuestion: 0,
        allowRetake: false,
        maxRetakes: 0,
        isResultReleased: false,
        showQuestionReviewToStudent: false
      },
      createdAt: new Date(now - 2 * hour).toISOString()
    },
    {
      _id: exam3Id,
      title: 'CS305 - Advanced Algorithms & BST Mastery Test',
      description: 'Upcoming scheduled examination covering balanced trees and shortest paths.',
      instructions: 'Scheduled upcoming examination. Review AVL trees and Graph algorithms before starting.',
      course: 'CS305 - Algorithms II',
      facultyId: facultySharmaId,
      assignedGroups: [groupAId, groupBId, groupITId],
      assignedStudents: [],
      questions: [
        { questionId: 'q_1', marks: 2, negativeMarks: 0.5 },
        { questionId: 'q_8', marks: 1, negativeMarks: 0 },
        { questionId: 'q_3', marks: 3, negativeMarks: 1 }
      ],
      totalMarks: 6,
      passingMarks: 3,
      durationMinutes: 30,
      startTime: upcomingStart,
      endTime: upcomingEnd,
      status: 'published',
      settings: {
        randomizeQuestions: true,
        randomizeOptions: true,
        negativeMarking: true,
        defaultNegativeMarksPerQuestion: 0.5,
        allowRetake: false,
        maxRetakes: 0,
        isResultReleased: false,
        showQuestionReviewToStudent: true
      },
      createdAt: new Date(now - 1 * hour).toISOString()
    }
  ];

  // 5. Attempts
  const rahulAttemptId = 'att_rahul_cs301';
  const ananyaAttemptId = 'att_ananya_cs301';
  const priyaAttemptId = 'att_priya_cs301';

  const attempts = [
    {
      _id: rahulAttemptId,
      examId: exam1Id,
      studentId: rahulId,
      attemptNumber: 1,
      startTime: new Date(now - 90 * min).toISOString(),
      submittedAt: new Date(now - 45 * min).toISOString(),
      expiresAt: new Date(now - 30 * min).toISOString(),
      status: 'evaluated',
      markedForReview: [],
      shuffledQuestions: [
        { questionId: 'q_1', order: 1, options: questions[0].options },
        { questionId: 'q_2', order: 2, options: questions[1].options },
        { questionId: 'q_3', order: 3, options: questions[2].options },
        { questionId: 'q_4', order: 4, options: questions[3].options },
        { questionId: 'q_7', order: 5, options: [] }
      ],
      responses: [
        {
          questionId: 'q_1',
          selectedOption: 'B',
          descriptiveAnswer: '',
          isCorrect: true,
          marksAwarded: 2,
          maxMarks: 2,
          negativeMarksApplied: 0
        },
        {
          questionId: 'q_2',
          selectedOption: 'B',
          descriptiveAnswer: '',
          isCorrect: true,
          marksAwarded: 2,
          maxMarks: 2,
          negativeMarksApplied: 0
        },
        {
          questionId: 'q_3',
          selectedOption: 'A',
          descriptiveAnswer: '',
          isCorrect: true,
          marksAwarded: 3,
          maxMarks: 3,
          negativeMarksApplied: 0
        },
        {
          questionId: 'q_4',
          selectedOption: 'B',
          descriptiveAnswer: '',
          isCorrect: true,
          marksAwarded: 3,
          maxMarks: 3,
          negativeMarksApplied: 0
        },
        {
          questionId: 'q_7',
          selectedOption: null,
          descriptiveAnswer:
            'Dijkstra algorithm finds shortest paths from source to all vertices using greedy approach with min-heap. It repeatedly extracts min distance vertex and relaxes outgoing edges. It fails on negative edges because greedily finalized distances can be shortened by later negative cycles/edges.',
          isCorrect: true,
          marksAwarded: 4.5,
          maxMarks: 5,
          negativeMarksApplied: 0,
          evaluatedBy: facultySharmaId,
          facultyFeedback: 'Excellent explanation of min-heap and edge relaxation concept.'
        }
      ],
      score: {
        totalScore: 14.5,
        maxScore: 15,
        percentage: 96.67,
        passed: true,
        correctAnswersCount: 5,
        wrongAnswersCount: 0,
        unansweredCount: 0
      },
      createdAt: new Date(now - 90 * min).toISOString()
    },
    {
      _id: ananyaAttemptId,
      examId: exam1Id,
      studentId: ananyaId,
      attemptNumber: 1,
      startTime: new Date(now - 80 * min).toISOString(),
      submittedAt: new Date(now - 35 * min).toISOString(),
      expiresAt: new Date(now - 20 * min).toISOString(),
      status: 'evaluated',
      markedForReview: [],
      shuffledQuestions: [
        { questionId: 'q_1', order: 1, options: questions[0].options },
        { questionId: 'q_2', order: 2, options: questions[1].options },
        { questionId: 'q_3', order: 3, options: questions[2].options },
        { questionId: 'q_4', order: 4, options: questions[3].options },
        { questionId: 'q_7', order: 5, options: [] }
      ],
      responses: [
        {
          questionId: 'q_1',
          selectedOption: 'B',
          descriptiveAnswer: '',
          isCorrect: true,
          marksAwarded: 2,
          maxMarks: 2,
          negativeMarksApplied: 0
        },
        {
          questionId: 'q_2',
          selectedOption: 'B',
          descriptiveAnswer: '',
          isCorrect: true,
          marksAwarded: 2,
          maxMarks: 2,
          negativeMarksApplied: 0
        },
        {
          questionId: 'q_3',
          selectedOption: 'B',
          descriptiveAnswer: '',
          isCorrect: false,
          marksAwarded: -1,
          maxMarks: 3,
          negativeMarksApplied: 1
        },
        {
          questionId: 'q_4',
          selectedOption: 'B',
          descriptiveAnswer: '',
          isCorrect: true,
          marksAwarded: 3,
          maxMarks: 3,
          negativeMarksApplied: 0
        },
        {
          questionId: 'q_7',
          selectedOption: null,
          descriptiveAnswer:
            'Dijkstra uses priority queue to pick minimum distance vertex. Negative weights lead to infinite loops or incorrect shortest path calculations.',
          isCorrect: true,
          marksAwarded: 3,
          maxMarks: 5,
          negativeMarksApplied: 0,
          evaluatedBy: facultySharmaId,
          facultyFeedback: 'Good basic explanation, missed relaxation formula.'
        }
      ],
      score: {
        totalScore: 9,
        maxScore: 15,
        percentage: 60.0,
        passed: true,
        correctAnswersCount: 4,
        wrongAnswersCount: 1,
        unansweredCount: 0
      },
      createdAt: new Date(now - 80 * min).toISOString()
    },
    {
      _id: priyaAttemptId,
      examId: exam1Id,
      studentId: priyaId,
      attemptNumber: 1,
      startTime: new Date(now - 60 * min).toISOString(),
      submittedAt: new Date(now - 15 * min).toISOString(),
      expiresAt: new Date(now).toISOString(),
      status: 'evaluated',
      markedForReview: [],
      shuffledQuestions: [
        { questionId: 'q_1', order: 1, options: questions[0].options },
        { questionId: 'q_2', order: 2, options: questions[1].options },
        { questionId: 'q_3', order: 3, options: questions[2].options },
        { questionId: 'q_4', order: 4, options: questions[3].options },
        { questionId: 'q_7', order: 5, options: [] }
      ],
      responses: [
        {
          questionId: 'q_1',
          selectedOption: 'B',
          descriptiveAnswer: '',
          isCorrect: true,
          marksAwarded: 2,
          maxMarks: 2,
          negativeMarksApplied: 0
        },
        {
          questionId: 'q_2',
          selectedOption: 'A',
          descriptiveAnswer: '',
          isCorrect: false,
          marksAwarded: -0.5,
          maxMarks: 2,
          negativeMarksApplied: 0.5
        },
        {
          questionId: 'q_3',
          selectedOption: 'A',
          descriptiveAnswer: '',
          isCorrect: true,
          marksAwarded: 3,
          maxMarks: 3,
          negativeMarksApplied: 0
        },
        {
          questionId: 'q_4',
          selectedOption: 'A',
          descriptiveAnswer: '',
          isCorrect: false,
          marksAwarded: -1,
          maxMarks: 3,
          negativeMarksApplied: 1
        },
        {
          questionId: 'q_7',
          selectedOption: null,
          descriptiveAnswer: 'Greedy search for lowest cost nodes.',
          isCorrect: true,
          marksAwarded: 1.5,
          maxMarks: 5,
          negativeMarksApplied: 0,
          evaluatedBy: facultySharmaId,
          facultyFeedback: 'Brief answer.'
        }
      ],
      score: {
        totalScore: 5.0,
        maxScore: 15,
        percentage: 33.33,
        passed: false,
        correctAnswersCount: 2,
        wrongAnswersCount: 2,
        unansweredCount: 0
      },
      createdAt: new Date(now - 60 * min).toISOString()
    }
  ];

  // 6. Audit Logs
  const auditLogs = [
    {
      _id: 'log_1',
      action: 'EXAM_CREATE',
      userId: facultySharmaId,
      userRole: 'faculty',
      examId: exam1Id,
      details: { title: exams[0].title, totalMarks: 15 },
      ipAddress: '127.0.0.1',
      timestamp: new Date(now - 180 * min).toISOString()
    },
    {
      _id: 'log_2',
      action: 'EXAM_PUBLISH',
      userId: facultySharmaId,
      userRole: 'faculty',
      examId: exam1Id,
      details: { title: exams[0].title },
      ipAddress: '127.0.0.1',
      timestamp: new Date(now - 120 * min).toISOString()
    },
    {
      _id: 'log_3',
      action: 'ATTEMPT_START',
      userId: rahulId,
      userRole: 'student',
      examId: exam1Id,
      details: { attemptId: rahulAttemptId },
      ipAddress: '127.0.0.1',
      timestamp: new Date(now - 90 * min).toISOString()
    },
    {
      _id: 'log_4',
      action: 'ATTEMPT_SUBMIT',
      userId: rahulId,
      userRole: 'student',
      examId: exam1Id,
      details: { attemptId: rahulAttemptId, score: 14.5 },
      ipAddress: '127.0.0.1',
      timestamp: new Date(now - 45 * min).toISOString()
    },
    {
      _id: 'log_5',
      action: 'RESULT_RELEASE',
      userId: facultySharmaId,
      userRole: 'faculty',
      examId: exam1Id,
      details: { title: exams[0].title },
      ipAddress: '127.0.0.1',
      timestamp: new Date(now - 10 * min).toISOString()
    }
  ];

  return {
    groups,
    users,
    questions,
    exams,
    attempts,
    auditLogs,
    refreshTokens: [],
    resetTokens: []
  };
};

export const loadDb = () => {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.exams)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to seed if storage is corrupted
  }
  const seeded = createSeedDatabase();
  saveDb(seeded);
  return seeded;
};

export const saveDb = (db) => {
  localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
};

export const sanitizeUser = (db, user) => {
  if (!user) return null;
  const { password, resetPasswordToken, resetPasswordExpires, ...rest } = user;
  const groupObj = user.academicGroup
    ? db.groups.find((g) => g._id === (user.academicGroup?._id || user.academicGroup)) || null
    : null;
  return {
    ...rest,
    academicGroup: groupObj
      ? {
          _id: groupObj._id,
          name: groupObj.name,
          code: groupObj.code,
          department: groupObj.department,
          semester: groupObj.semester
        }
      : null
  };
};

export const addAuditLog = (db, { action, userId, userRole, examId = null, details = {} }) => {
  db.auditLogs.unshift({
    _id: generateId('log'),
    action,
    userId: userId || null,
    userRole: userRole || 'N/A',
    examId,
    details,
    ipAddress: '127.0.0.1',
    timestamp: new Date().toISOString()
  });
};

export const shuffleArray = (array) => {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

export const prepareShuffledQuestions = (exam, questions) => {
  let list = [...questions];
  if (exam.settings?.randomizeQuestions) {
    list = shuffleArray(list);
  }
  return list.map((q, idx) => {
    let options = [];
    if ((q.type === 'mcq' || q.type === 'true_false') && Array.isArray(q.options)) {
      options = q.options.map((opt) => ({ id: opt.id, text: opt.text }));
      if (q.type === 'mcq' && exam.settings?.randomizeOptions) {
        options = shuffleArray(options);
      }
    }
    return {
      questionId: q._id,
      order: idx + 1,
      options
    };
  });
};

export const evaluateAttempt = (db, attempt, exam, submittedResponses = []) => {
  const qMap = new Map(db.questions.map((q) => [q._id, q]));
  const responseMap = new Map();
  submittedResponses.forEach((res) => {
    if (res.questionId) responseMap.set(res.questionId.toString(), res);
  });

  const responses = [];
  let totalScore = 0;
  let maxScore = 0;
  let correctAnswersCount = 0;
  let wrongAnswersCount = 0;
  let unansweredCount = 0;
  let hasPendingDescriptive = false;

  for (const eq of exam.questions) {
    const qIdStr = (eq.questionId?._id || eq.questionId).toString();
    const question = qMap.get(qIdStr);
    if (!question) continue;

    const assignedMarks = eq.marks || question.marks || 1;
    maxScore += assignedMarks;

    const submittedRes = responseMap.get(qIdStr);
    const selectedOption = submittedRes?.selectedOption || null;
    const descriptiveAnswer = submittedRes?.descriptiveAnswer || '';

    if (question.type === 'mcq' || question.type === 'true_false') {
      const isMatch =
        selectedOption &&
        (question.type === 'true_false'
          ? selectedOption.trim().toLowerCase() === question.correctAnswer.trim().toLowerCase()
          : selectedOption.trim() === question.correctAnswer.trim());

      if (!selectedOption) {
        unansweredCount++;
        responses.push({
          questionId: question._id,
          selectedOption: null,
          descriptiveAnswer: '',
          isCorrect: false,
          marksAwarded: 0,
          maxMarks: assignedMarks,
          negativeMarksApplied: 0
        });
      } else if (isMatch) {
        correctAnswersCount++;
        totalScore += assignedMarks;
        responses.push({
          questionId: question._id,
          selectedOption,
          descriptiveAnswer: '',
          isCorrect: true,
          marksAwarded: assignedMarks,
          maxMarks: assignedMarks,
          negativeMarksApplied: 0
        });
      } else {
        wrongAnswersCount++;
        let penalty = 0;
        if (exam.settings?.negativeMarking) {
          penalty =
            eq.negativeMarks > 0
              ? eq.negativeMarks
              : question.negativeMarks > 0
              ? question.negativeMarks
              : exam.settings.defaultNegativeMarksPerQuestion || 0;
        }
        totalScore -= penalty;
        responses.push({
          questionId: question._id,
          selectedOption,
          descriptiveAnswer: '',
          isCorrect: false,
          marksAwarded: -penalty,
          maxMarks: assignedMarks,
          negativeMarksApplied: penalty
        });
      }
    } else {
      hasPendingDescriptive = true;
      responses.push({
        questionId: question._id,
        selectedOption: null,
        descriptiveAnswer: descriptiveAnswer.trim(),
        isCorrect: null,
        marksAwarded: 0,
        maxMarks: assignedMarks,
        negativeMarksApplied: 0,
        facultyFeedback: ''
      });
      if (!descriptiveAnswer.trim()) {
        unansweredCount++;
      }
    }
  }

  const finalScore = Math.max(0, Math.round(totalScore * 100) / 100);
  const percentage = maxScore > 0 ? Math.round((finalScore / maxScore) * 10000) / 100 : 0;
  const passed = finalScore >= (exam.passingMarks || 0);

  attempt.responses = responses;
  attempt.score = {
    totalScore: finalScore,
    maxScore,
    percentage,
    passed,
    correctAnswersCount,
    wrongAnswersCount,
    unansweredCount
  };
  attempt.status = hasPendingDescriptive ? 'submitted' : 'evaluated';
  attempt.submittedAt = new Date().toISOString();

  return attempt;
};

export const evaluateDescriptiveResponses = (attempt, exam, evaluations = [], facultyUserId) => {
  const evalMap = new Map(evaluations.map((ev) => [ev.questionId.toString(), ev]));

  let totalScore = 0;
  let maxScore = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;
  let stillHasPending = false;

  for (const resp of attempt.responses) {
    const qIdStr = (resp.questionId?._id || resp.questionId).toString();
    maxScore += resp.maxMarks || 0;

    if (evalMap.has(qIdStr)) {
      const evaluation = evalMap.get(qIdStr);
      const awarded = Math.min(Math.max(0, Number(evaluation.marksAwarded)), resp.maxMarks);
      resp.marksAwarded = awarded;
      resp.isCorrect = awarded > 0;
      resp.facultyFeedback = evaluation.feedback || '';
      resp.evaluatedBy = facultyUserId;
    }

    if (resp.isCorrect === null) {
      stillHasPending = true;
    }

    if (resp.isCorrect === true) correctCount++;
    else if (resp.isCorrect === false && (resp.selectedOption || resp.descriptiveAnswer)) wrongCount++;
    else unansweredCount++;

    totalScore += resp.marksAwarded || 0;
  }

  const finalScore = Math.max(0, Math.round(totalScore * 100) / 100);
  const percentage = maxScore > 0 ? Math.round((finalScore / maxScore) * 10000) / 100 : 0;
  const passed = finalScore >= (exam.passingMarks || 0);

  attempt.score = {
    totalScore: finalScore,
    maxScore,
    percentage,
    passed,
    correctAnswersCount: correctCount,
    wrongAnswersCount: wrongCount,
    unansweredCount
  };

  if (!stillHasPending) {
    attempt.status = 'evaluated';
  }

  return attempt;
};

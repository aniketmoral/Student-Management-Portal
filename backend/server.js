const path = require('path');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

// ⚠️  Load .env FIRST — before reading any process.env values
dotenv.config({ path: path.resolve(__dirname, '.env') });

const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'your_super_secret_jwt_key_here';
console.log('[BOOT] JWT_SECRET loaded:', JWT_SECRET ? '✅ (set)' : '❌ (missing)');

const app = express();
const PORT = process.env.PORT || 5000;

// 1. Strict CORS configuration
const allowedOrigins = [
  'http://localhost:5000',
  'http://127.0.0.1:5500',
  'https://student-portal22.netlify.app',
  /\.netlify\.app$/
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    const isAllowed = allowedOrigins.some(allowed => {
      if (allowed instanceof RegExp) return allowed.test(origin);
      return allowed === origin;
    });
    if (isAllowed) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// 2. Health check endpoint (placed before static files and catch-all routes)
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: "ok", message: "Backend is running" });
});

// Serve static frontend files (index: false prevents auto-serving index.html at /)
app.use(express.static(path.join(__dirname, '..', 'frontend'), { index: false }));

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  ...(process.env.DB_HOST && process.env.DB_HOST !== 'localhost' && process.env.DB_HOST !== '127.0.0.1' && {
    ssl: {
      rejectUnauthorized: false
    }
  })
});

async function initializeDatabase() {
  try {
    // Create table if it does not exist
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS students (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_id VARCHAR(50) UNIQUE DEFAULT NULL,
        first_name VARCHAR(100) NOT NULL,
        last_name VARCHAR(100) NOT NULL,
        dob VARCHAR(20) DEFAULT NULL,
        gender VARCHAR(20) DEFAULT NULL,
        blood_group VARCHAR(10) DEFAULT NULL,
        category VARCHAR(50) DEFAULT NULL,
        email VARCHAR(150) DEFAULT NULL,
        mobile VARCHAR(20) DEFAULT NULL,
        address TEXT DEFAULT NULL,
        pincode VARCHAR(10) DEFAULT NULL,
        city VARCHAR(100) DEFAULT NULL,
        state VARCHAR(100) DEFAULT NULL,
        country VARCHAR(100) DEFAULT NULL,
        course VARCHAR(100) DEFAULT NULL,
        department VARCHAR(100) DEFAULT NULL,
        semester VARCHAR(20) DEFAULT NULL,
        roll_number VARCHAR(50) DEFAULT NULL,
        admission_year VARCHAR(10) DEFAULT NULL,
        father_name VARCHAR(100) DEFAULT NULL,
        mother_name VARCHAR(100) DEFAULT NULL,
        parent_mobile VARCHAR(20) DEFAULT NULL,
        username VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        security_q1 VARCHAR(255) NOT NULL DEFAULT '',
        security_a1 VARCHAR(255) NOT NULL DEFAULT '',
        security_q2 VARCHAR(255) NOT NULL DEFAULT '',
        security_a2 VARCHAR(255) NOT NULL DEFAULT '',
        security_q3 VARCHAR(255) NOT NULL DEFAULT '',
        security_a3 VARCHAR(255) NOT NULL DEFAULT '',
        security_q4 VARCHAR(255) NOT NULL DEFAULT '',
        security_a4 VARCHAR(255) NOT NULL DEFAULT '',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB
    `);

    // Ensure email and mobile can be NULL if omitted by frontend
    await pool.execute(`ALTER TABLE students MODIFY COLUMN email VARCHAR(150) NULL`).catch(() => {});
    await pool.execute(`ALTER TABLE students MODIFY COLUMN mobile VARCHAR(20) NULL`).catch(() => {});

    // Safely add security_q1 to security_q4 and security_a1 to security_a4 for older tables
    for (let i = 1; i <= 4; i++) {
      await pool.execute(`
        ALTER TABLE students
        ADD COLUMN security_q${i} VARCHAR(255) NOT NULL DEFAULT ''
      `).catch(err => {
        if (err.code !== 'ER_DUP_FIELDNAME') console.error('Error adding security_q' + i, err.message);
      });
      
      await pool.execute(`
        ALTER TABLE students
        ADD COLUMN security_a${i} VARCHAR(255) NOT NULL DEFAULT ''
      `).catch(err => {
        if (err.code !== 'ER_DUP_FIELDNAME') console.error('Error adding security_a' + i, err.message);
      });
    }

    console.log('Database schema ready.');
  } catch (error) {
    console.error('Database initialization failed:', error.message);
  }
}

async function testDatabaseConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('Database connected successfully');
    connection.release();
  } catch (error) {
    console.error('Database connection failed:', error.message);
  }
}

testDatabaseConnection();
initializeDatabase();

app.get('/api/test', (req, res) => {
  res.json({ message: 'Backend is working' });
});

app.post('/api/register', async (req, res) => {
  try {
    const body = req.body || {};
    console.log('Register request received for username:', body.username);

    // 1. Validate missing required fields
    const requiredFields = [
      'first_name', 'last_name', 'username', 'password',
      'security_q1', 'security_a1', 'security_q2', 'security_a2',
      'security_q3', 'security_a3', 'security_q4', 'security_a4'
    ];

    const missingFields = requiredFields.filter((field) => {
      const value = body[field];
      return value === undefined || value === null || String(value).trim() === '';
    });

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missingFields.join(', ')}`,
      });
    }

    const username = String(body.username).trim();
    const password = String(body.password);
    const email = body.email && String(body.email).trim() !== '' ? String(body.email).trim() : null;

    // Password minimum length validation
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long.',
      });
    }

    // Check duplicate username or email safely
    let existingRows = [];
    if (email) {
      [existingRows] = await pool.execute(
        'SELECT username, email FROM students WHERE username = ? OR email = ? LIMIT 1',
        [username, email]
      );
    } else {
      [existingRows] = await pool.execute(
        'SELECT username FROM students WHERE username = ? LIMIT 1',
        [username]
      );
    }

    if (existingRows.length > 0) {
      const existingUser = existingRows[0];
      if (existingUser.username === username) {
        return res.status(400).json({
          success: false,
          message: 'Username already exists',
        });
      }
      if (email && existingUser.email === email) {
        return res.status(400).json({
          success: false,
          message: 'Email already exists',
        });
      }
    }

    // Ensure bcrypt hashing works properly
    let hashedPassword;
    try {
      hashedPassword = await bcrypt.hash(String(body.password), 10);
    } catch (bcryptErr) {
      console.error('Bcrypt Hashing Error:', bcryptErr);
      return res.status(500).json({
        success: false,
        message: 'Failed to hash password safely',
      });
    }

    const normalizeOptional = (value) => {
      if (value === undefined || value === null) return null;
      const trimmed = String(value).trim();
      return trimmed === '' ? null : trimmed;
    };

    // Generate unique student ID safely
    let studentId = '';
    let studentIdAttempts = 0;
    while (studentIdAttempts < 5) {
      studentId = `STU${Date.now()}${Math.floor(Math.random() * 1000)}`;
      const [studentIdRows] = await pool.execute(
        'SELECT id FROM students WHERE student_id = ? LIMIT 1',
        [studentId]
      );
      if (studentIdRows.length === 0) {
        break;
      }
      studentIdAttempts += 1;
    }

    if (!studentId) {
      return res.status(500).json({
        success: false,
        message: 'Unable to generate a unique student ID',
      });
    }

    // Validate security answers
    const secA1 = String(body.security_a1 || '').trim().toLowerCase();
    const secA2 = String(body.security_a2 || '').trim().toLowerCase();
    const secA3 = String(body.security_a3 || '').trim().toLowerCase();
    const secA4 = String(body.security_a4 || '').trim().toLowerCase();

    if (secA1.length < 3 || secA2.length < 3 || secA3.length < 3 || secA4.length < 3) {
      return res.status(400).json({
        success: false,
        message: 'All security answers must be at least 3 characters.',
      });
    }

    const columns = [
      'student_id',
      'first_name',
      'last_name',
      'dob',
      'gender',
      'blood_group',
      'category',
      'email',
      'mobile',
      'address',
      'pincode',
      'city',
      'state',
      'country',
      'course',
      'department',
      'semester',
      'roll_number',
      'admission_year',
      'father_name',
      'mother_name',
      'parent_mobile',
      'username',
      'password',
      'security_q1', 'security_a1',
      'security_q2', 'security_a2',
      'security_q3', 'security_a3',
      'security_q4', 'security_a4',
    ];

    const values = [
      studentId,
      String(body.first_name || '').trim(),
      String(body.last_name || '').trim(),
      normalizeOptional(body.dob),
      normalizeOptional(body.gender),
      normalizeOptional(body.blood_group),
      normalizeOptional(body.category),
      email,
      normalizeOptional(body.mobile),
      normalizeOptional(body.address),
      normalizeOptional(body.pincode),
      normalizeOptional(body.city),
      normalizeOptional(body.state),
      normalizeOptional(body.country),
      normalizeOptional(body.course),
      normalizeOptional(body.department),
      normalizeOptional(body.semester),
      normalizeOptional(body.roll_number),
      normalizeOptional(body.admission_year),
      normalizeOptional(body.father_name),
      normalizeOptional(body.mother_name),
      normalizeOptional(body.parent_mobile),
      username,
      hashedPassword,
      String(body.security_q1 || '').trim(), secA1,
      String(body.security_q2 || '').trim(), secA2,
      String(body.security_q3 || '').trim(), secA3,
      String(body.security_q4 || '').trim(), secA4,
    ];

    const placeholders = columns.map(() => '?').join(', ');
    await pool.execute(`INSERT INTO students (${columns.join(', ')}) VALUES (${placeholders})`, values);

    return res.status(201).json({
      success: true,
      message: 'Registration successful',
      student_id: studentId,
    });
  } catch (error) {
    // 2. Log full SQL errors to console
    console.error('--- Registration Error Details ---');
    console.error('Error Message:', error.message);
    if (error.code) console.error('SQL Error Code:', error.code);
    if (error.errno) console.error('SQL Error Number:', error.errno);
    if (error.sqlState) console.error('SQL State:', error.sqlState);
    if (error.sqlMessage) console.error('SQL Message:', error.sqlMessage);
    if (error.sql) console.error('SQL Query:', error.sql);
    if (error.stack) console.error('Stack Trace:', error.stack);

    if (error && error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'Username or email already exists',
      });
    }

    // 5 & 6. Return proper JSON error responses without crashing server
    return res.status(500).json({
      success: false,
      message: error.sqlMessage || error.message || 'Internal server error',
    });
  }
});

// ──────────────────────────────────────────────────────────
// FORGOT PASSWORD ENDPOINTS
// ──────────────────────────────────────────────────────────

// Step 1: Check if user exists for forgot password flow
app.post('/api/get-security-question', async (req, res) => {
  try {
    const username = String(req.body?.username || '').trim();
    if (!username) {
      return res.status(400).json({ success: false, message: 'Username is required.' });
    }
    const [rows] = await pool.execute(
      'SELECT id FROM students WHERE username = ? LIMIT 1',
      [username]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'No account found with that username.' });
    }
    // Return success. The frontend will show the fixed dropdown.
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

// Step 2: Verify security answer
app.post('/api/verify-security-answer', async (req, res) => {
  try {
    console.log("Request body:", req.body);

    const { username, question_index, answer } = req.body || {};

    if (!username || !question_index || !answer) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields"
      });
    }

    const index = Number(question_index);

    const [rows] = await pool.execute(
      'SELECT security_a1, security_a2, security_a3, security_a4 FROM students WHERE username = ? LIMIT 1',
      [username]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'No account found with that username.' });
    }

    const user = rows[0];
    let storedAnswer;

    switch (index) {
      case 1: storedAnswer = user.security_a1; break;
      case 2: storedAnswer = user.security_a2; break;
      case 3: storedAnswer = user.security_a3; break;
      case 4: storedAnswer = user.security_a4; break;
      default:
        return res.status(400).json({ success: false, message: 'Invalid security question selection.' });
    }

    const normalizedInput  = String(answer || '').trim().toLowerCase();
    const normalizedStored = String(storedAnswer || '').trim().toLowerCase();

    console.log("Selected index:", index);
    console.log("Input answer:  ", normalizedInput);
    console.log("Stored answer: ", normalizedStored);

    if (normalizedInput !== normalizedStored) {
      return res.status(401).json({ success: false, message: 'Incorrect security answer.' });
    }

    return res.status(200).json({ success: true, message: 'Answer verified.' });
  } catch (error) {
    console.error("Security verification error:", error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Step 3: Reset password
app.post('/api/reset-password', async (req, res) => {
  try {
    const username     = String(req.body?.username     || '').trim();
    const new_password = String(req.body?.new_password || '');
    if (!username || !new_password) {
      return res.status(400).json({ success: false, message: 'Username and new password are required.' });
    }
    if (new_password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
    }
    const [rows] = await pool.execute(
      'SELECT id FROM students WHERE username = ? LIMIT 1',
      [username]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'No account found with that username.' });
    }
    const hashedPassword = await bcrypt.hash(new_password, 10);
    await pool.execute('UPDATE students SET password = ? WHERE username = ?', [hashedPassword, username]);
    return res.status(200).json({ success: true, message: 'Password reset successful.' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const body = req.body || {};
    const username = String(body.username || '').trim();
    const password = String(body.password || '');

    // Validate inputs
    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username and password are required.',
      });
    }

    // Look up the student by username
    const [rows] = await pool.execute(
      'SELECT * FROM students WHERE username = ?',
      [username]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password'
      });
    }

    const user = rows[0];

    // Compare submitted password with the stored bcrypt hash
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password'
      });
    }

    // Create JWT Token
    const token = jwt.sign(
      { id: user.id, username: user.username, student_id: user.student_id },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Success — return student info (never return the password hash)
    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token: token,
      student: {
        id: user.id,
        student_id: user.student_id,
        username: user.username,
        first_name: user.first_name,
        last_name: user.last_name,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
});

// Default home → landing page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'landing.html'));
});

// /register alias → registration form (index.html still accessible directly too)
app.get('/register', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

// Middleware to authenticate JWT token
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  console.log('[AUTH] Authorization header received:', authHeader ? '✅ present' : '❌ missing');

  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    console.log('[AUTH] ❌ No bearer token extracted from header.');
    return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
  }

  console.log('[AUTH] Token received (first 30 chars):', token.substring(0, 30) + '...');

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      console.log('[AUTH] ❌ Token verification failed:', err.message);
      return res.status(403).json({ success: false, message: 'Invalid or expired token.' });
    }
    console.log('[AUTH] ✅ Token decoded successfully. User ID:', decoded.id, '| Username:', decoded.username);
    req.user = decoded;
    next();
  });
}

// Protected route to get logged-in student profile
app.get('/api/student/profile', authenticateToken, async (req, res) => {
  try {
    const studentDbId = req.user.id;
    console.log('[PROFILE] Fetching profile for DB id:', studentDbId);

    const [rows] = await pool.execute(
      `SELECT id, student_id, first_name, last_name, dob, gender, blood_group,
              category, email, mobile, address, pincode, city, state, country,
              course, department, semester, roll_number, admission_year,
              father_name, mother_name, parent_mobile, username, created_at
       FROM students WHERE id = ? LIMIT 1`,
      [studentDbId]
    );

    console.log('[PROFILE] Query returned', rows.length, 'row(s)');

    if (rows.length === 0) {
      console.log('[PROFILE] ❌ No student found for id:', studentDbId);
      return res.status(404).json({ success: false, message: 'User profile not found.' });
    }

    const profile = rows[0];
    console.log('[PROFILE] ✅ Returning profile for student_id:', profile.student_id, '| username:', profile.username);

    // Ensure password and security fields are NEVER returned
    delete profile.password;
    delete profile.security_q1; delete profile.security_a1;
    delete profile.security_q2; delete profile.security_a2;
    delete profile.security_q3; delete profile.security_a3;
    delete profile.security_q4; delete profile.security_a4;

    return res.status(200).json({ success: true, profile });
  } catch (error) {
    console.error('[PROFILE] ❌ Error fetching profile:', error);
    return res.status(500).json({ success: false, message: 'Server error retrieving profile.' });
  }
});

// Protected route to update logged-in student profile
app.put('/api/student/profile', authenticateToken, async (req, res) => {
  try {
    const studentDbId = req.user.id;
    const body = req.body || {};

    const normalizeOptional = (value) => {
      if (value === undefined || value === null) return null;
      const trimmed = String(value).trim();
      return trimmed === '' ? null : trimmed;
    };

    const first_name = String(body.first_name || '').trim();
    const last_name = String(body.last_name || '').trim();
    const email = normalizeOptional(body.email);
    const dob = normalizeOptional(body.dob);
    const gender = normalizeOptional(body.gender);
    const blood_group = normalizeOptional(body.blood_group);

    const nameRegex = /^[A-Za-z\s]+$/;
    if (!first_name || first_name.length < 2 || first_name.length > 30 || !nameRegex.test(first_name)) {
      return res.status(400).json({ success: false, message: 'First name must contain only alphabets and spaces (2-30 characters).' });
    }

    if (!last_name || last_name.length < 2 || last_name.length > 30 || !nameRegex.test(last_name)) {
      return res.status(400).json({ success: false, message: 'Last name must contain only alphabets and spaces (2-30 characters).' });
    }

    // Validate email if provided
    if (email) {
      const emailRegex = /^[a-zA-Z0-9._%+-]+@gmail\.com$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ success: false, message: 'Email must be a valid @gmail.com address.' });
      }

      // Check if email already exists for another user
      const [emailRows] = await pool.execute('SELECT id FROM students WHERE email = ? AND id != ? LIMIT 1', [email, studentDbId]);
      if (emailRows.length > 0) {
        return res.status(409).json({ success: false, message: 'Email is already in use.' });
      }
    }

    // ── DEBUG LOGS ─────────────────────────────────────────────
    console.log('[PROFILE UPDATE] 🔑 req.user.id (DB id):', studentDbId);
    console.log('[PROFILE UPDATE] 📦 Fields received:', {
      first_name, last_name,
      email: email || '(not provided)',
      dob: dob || '(not provided)',
      gender: gender || '(not provided)',
      blood_group: blood_group || '(not provided)'
    });
    // ───────────────────────────────────────────────────────────

    const [result] = await pool.execute(
      `UPDATE students 
       SET first_name = ?, last_name = ?, email = ?, dob = ?, gender = ?, blood_group = ? 
       WHERE id = ?`,
      [first_name, last_name, email, dob, gender, blood_group, studentDbId]
    );

    // ── DEBUG LOGS ─────────────────────────────────────────────
    console.log('[PROFILE UPDATE] ✅ Query result → affectedRows:', result.affectedRows, '| changedRows:', result.changedRows);
    // ───────────────────────────────────────────────────────────

    return res.status(200).json({ success: true, message: 'Profile updated successfully.' });
  } catch (error) {
    console.error('[PROFILE UPDATE] ❌ Error updating profile:', error);
    return res.status(500).json({ success: false, message: 'Server error updating profile.' });
  }
});

// Protected route to change password
app.post('/api/student/change-password', authenticateToken, async (req, res) => {
  try {
    const studentDbId = req.user.id;
    const { currentPassword, newPassword } = req.body || {};

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Current and new passwords are required.' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ success: false, message: 'New password must be at least 8 characters long.' });
    }

    const [rows] = await pool.execute('SELECT password FROM students WHERE id = ? LIMIT 1', [studentDbId]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const user = rows[0];
    const isMatch = await bcrypt.compare(String(currentPassword), user.password);

    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Incorrect current password.' });
    }

    const hashedPassword = await bcrypt.hash(String(newPassword), 10);
    await pool.execute('UPDATE students SET password = ? WHERE id = ?', [hashedPassword, studentDbId]);

    return res.status(200).json({ success: true, message: 'Password changed successfully.' });
  } catch (error) {
    console.error('[CHANGE PASSWORD] ❌ Error changing password:', error);
    return res.status(500).json({ success: false, message: 'Server error changing password.' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Frontend available at: http://localhost:${PORT}`);
  console.log(`Backend API at: http://localhost:${PORT}/api`);
});

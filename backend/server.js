const path = require('path');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

dotenv.config({ path: path.resolve(__dirname, '.env') });

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

// Serve static frontend files
app.use(express.static(path.join(__dirname, '..', 'frontend')));

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

async function initializeDatabase() {
  try {
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS students (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_id VARCHAR(50) UNIQUE NOT NULL,
        first_name VARCHAR(100) NOT NULL,
        last_name VARCHAR(100) NOT NULL,
        dob VARCHAR(20) DEFAULT NULL,
        gender VARCHAR(20) DEFAULT NULL,
        blood_group VARCHAR(10) DEFAULT NULL,
        category VARCHAR(50) DEFAULT NULL,
        email VARCHAR(150) UNIQUE NOT NULL,
        mobile VARCHAR(20) NOT NULL,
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
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB
    `);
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
    console.log('Register request received:', body.username, body.email);
    const requiredFields = ['first_name', 'last_name', 'email', 'mobile', 'username', 'password'];
    const missingFields = requiredFields.filter((field) => {
      const value = body[field];
      return typeof value !== 'string' || value.trim() === '';
    });

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missingFields.join(', ')}`,
      });
    }

    const username = String(body.username).trim();
    const email = String(body.email).trim();

    const [existingRows] = await pool.execute(
      'SELECT username, email FROM students WHERE username = ? OR email = ? LIMIT 1',
      [username, email]
    );

    if (existingRows.length > 0) {
      const existingUser = existingRows[0];
      if (existingUser.username === username && existingUser.email === email) {
        return res.status(409).json({
          success: false,
          message: 'Username and email already exist',
        });
      }
      if (existingUser.username === username) {
        return res.status(409).json({
          success: false,
          message: 'Username already exists',
        });
      }
      return res.status(409).json({
        success: false,
        message: 'Email already exists',
      });
    }

    const hashedPassword = await bcrypt.hash(String(body.password), 10);
    const normalizeOptional = (value) => {
      const trimmed = String(value ?? '').trim();
      return trimmed === '' ? null : trimmed;
    };

    let studentId = '';
    let studentIdAttempts = 0;
    while (studentIdAttempts < 5) {
      studentId = `STU${Date.now()}`;
      const [studentIdRows] = await pool.execute('SELECT id FROM students WHERE student_id = ? LIMIT 1', [studentId]);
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
      String(body.mobile || '').trim(),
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
    ];

    const placeholders = columns.map(() => '?').join(', ');
    await pool.execute(`INSERT INTO students (${columns.join(', ')}) VALUES (${placeholders})`, values);

    return res.status(201).json({
      success: true,
      message: 'Registration successful',
      student_id: studentId,
    });
  } catch (error) {
    console.error('Registration failed:', error.message);
    if (error && error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'Username or email already exists',
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message || 'Database error while registering student',
    });
  }
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'landing.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Frontend available at: http://localhost:${PORT}`);
  console.log(`Backend API at: http://localhost:${PORT}/api`);
});

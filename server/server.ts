import express from 'express';
import mysql from 'mysql2';
import dotenv from 'dotenv';
import cors from 'cors';
import bcrypt from 'bcrypt';

// Load environment variables from .env file
dotenv.config();

const app = express();
app.use(cors());  // Enable CORS for frontend requests
app.use(express.json());  // Middleware to parse JSON request bodies

const SALT_ROUNDS = 10;  // Number of salt rounds for bcrypt

// Log the environment variables to check if they are loaded properly
console.log('DB Host:', process.env.DB_HOST);
console.log('DB User:', process.env.DB_USER);
console.log('DB Name:', process.env.DB_NAME);

// Create MySQL connection
const db = mysql.createConnection({
  host: process.env.DB_HOST ?? 'localhost',
  user: process.env.DB_USER ?? 'root',
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_NAME ?? 'mysignin',
});

// Check if the MySQL connection is successful
db.connect((err) => {
  if (err) {
    console.error('Error connecting to the database: ' + err.stack);
    return;
  }
  console.log('Connected to MySQL database');
});

// Signup route
app.post('/api/signup', async (req, res) => {
  const { username, password } = req.body;

  // Validate input
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  try {
    // Hash the password
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    // Check if username already exists
    const checkQuery = 'SELECT * FROM users WHERE username = ?';
    db.execute(checkQuery, [username], (err, results) => {
      if (err) {
        return res.status(500).json({ error: 'Database query failed' });
      }

      if (results && Array.isArray(results) && results.length > 0) {
        return res.status(409).json({ error: 'Username already exists' });
      }

      // Insert new user with hashed password
      const insertQuery = 'INSERT INTO users (username, password) VALUES (?, ?)';
      db.execute(insertQuery, [username, hashedPassword], (insertErr) => {
        if (insertErr) {
          return res.status(500).json({ error: 'Failed to create user' });
        }

        // Log signup activity
        const logQuery = 'INSERT INTO activity_log (username, action_type) VALUES (?, ?)';
        db.execute(logQuery, [username, 'SIGNUP'], (logErr) => {
          if (logErr) {
            console.error('Failed to log signup activity:', logErr);
          }
        });

        res.status(201).json({ success: true, message: 'User created successfully' });
      });
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to hash password' });
  }
});

// Login route
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;

  // SQL query to get user by username
  const query = 'SELECT * FROM users WHERE username = ?';

  // Execute the query
  db.execute(query, [username], async (err, results) => {
    if (err) {
      return res.status(500).json({ error: 'Database query failed' });
    }

    // Check if user exists
    if (results && Array.isArray(results) && results.length > 0) {
      const user = results[0] as { id: number; username: string; password: string };

      // Compare password with hashed password
      const passwordMatch = await bcrypt.compare(password, user.password);

      if (passwordMatch) {
        // Update last_login timestamp
        const updateQuery = 'UPDATE users SET last_login = NOW() WHERE username = ?';
        db.execute(updateQuery, [username], (updateErr) => {
          if (updateErr) {
            console.error('Failed to update last_login:', updateErr);
          }
        });

        // Log signin activity
        const logQuery = 'INSERT INTO activity_log (username, action_type) VALUES (?, ?)';
        db.execute(logQuery, [username, 'SIGNIN'], (logErr) => {
          if (logErr) {
            console.error('Failed to log signin activity:', logErr);
          }
        });

        // Return success with user info (for profile page)
        res.status(200).json({
          success: true,
          user: {
            id: user.id,
            username: user.username
          }
        });
      } else {
        res.status(401).json({ error: 'Invalid credentials' });
      }
    } else {
      res.status(401).json({ error: 'Invalid credentials' });
    }
  });
});

// Get user profile
app.get('/api/profile/:username', (req, res) => {
  const { username } = req.params;

  const query = 'SELECT id, username, created_at, last_login FROM users WHERE username = ?';
  db.execute(query, [username], (err, results) => {
    if (err) {
      return res.status(500).json({ error: 'Database query failed' });
    }

    if (results && Array.isArray(results) && results.length > 0) {
      res.status(200).json({ user: results[0] });
    } else {
      res.status(404).json({ error: 'User not found' });
    }
  });
});

// Update username
app.put('/api/profile/username', (req, res) => {
  const { currentUsername, newUsername } = req.body;

  if (!currentUsername || !newUsername) {
    return res.status(400).json({ error: 'Current and new username are required' });
  }

  // Check if new username already exists
  const checkQuery = 'SELECT * FROM users WHERE username = ?';
  db.execute(checkQuery, [newUsername], (err, results) => {
    if (err) {
      return res.status(500).json({ error: 'Database query failed' });
    }

    if (results && Array.isArray(results) && results.length > 0) {
      return res.status(409).json({ error: 'Username already taken' });
    }

    // Update username
    const updateQuery = 'UPDATE users SET username = ? WHERE username = ?';
    db.execute(updateQuery, [newUsername, currentUsername], (updateErr, updateResults) => {
      if (updateErr) {
        return res.status(500).json({ error: 'Failed to update username' });
      }

      // Also update activity_log entries
      const updateLogQuery = 'UPDATE activity_log SET username = ? WHERE username = ?';
      db.execute(updateLogQuery, [newUsername, currentUsername], () => {});

      res.status(200).json({ success: true, message: 'Username updated successfully' });
    });
  });
});

// Update password
app.put('/api/profile/password', async (req, res) => {
  const { username, currentPassword, newPassword } = req.body;

  if (!username || !currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Username, current password, and new password are required' });
  }

  // Get user
  const query = 'SELECT * FROM users WHERE username = ?';
  db.execute(query, [username], async (err, results) => {
    if (err) {
      return res.status(500).json({ error: 'Database query failed' });
    }

    if (results && Array.isArray(results) && results.length > 0) {
      const user = results[0] as { password: string };

      // Verify current password
      const passwordMatch = await bcrypt.compare(currentPassword, user.password);

      if (!passwordMatch) {
        return res.status(401).json({ error: 'Current password is incorrect' });
      }

      // Check if new password is same as current password
      const samePassword = await bcrypt.compare(newPassword, user.password);
      if (samePassword) {
        return res.status(400).json({ error: 'New password must be different from current password' });
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);

      // Update password
      const updateQuery = 'UPDATE users SET password = ? WHERE username = ?';
      db.execute(updateQuery, [hashedPassword, username], (updateErr) => {
        if (updateErr) {
          return res.status(500).json({ error: 'Failed to update password' });
        }

        res.status(200).json({ success: true, message: 'Password updated successfully' });
      });
    } else {
      res.status(404).json({ error: 'User not found' });
    }
  });
});

// Start the server
app.listen(5000, () => {
  console.log('Server is running on port 5000');
});

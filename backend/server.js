const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const db = require('./database');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());

// ✅ Health Check
app.get('/', (req, res) => {
  res.send('🎉 DualDeck backend is working!');
});

// ✅ Login
app.post('/api/login', (req, res) => {
  const email = req.body.email?.trim().toLowerCase();
  const password = req.body.password?.trim();

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required' });
  }

  db.get(
    'SELECT * FROM users WHERE email = ? AND password = ?',
    [email, password],
    (err, user) => {
      if (err) return res.status(500).json({ success: false, message: 'Database error' });
      if (user) return res.json({ success: true, role: user.role, name: user.name });
      res.json({ success: false, message: 'Invalid credentials' });
    }
  );
});

// ✅ QR Scan (Arrival / Departure)
app.post('/api/scan', (req, res) => {
  const name = req.body.name?.trim();
  if (!name) return res.status(400).json({ success: false, message: 'Name is required' });

  const now = new Date().toISOString();
  const today = now.split('T')[0];

  db.get(
    'SELECT * FROM attendance WHERE name = ? AND DATE(arrival) = ?',
    [name, today],
    (err, row) => {
      if (err) return res.status(500).json({ success: false, message: 'Database error' });

      if (!row) {
        // New arrival entry
        db.run(
          'INSERT INTO attendance (name, arrival) VALUES (?, ?)',
          [name, now],
          function (err) {
            if (err) return res.status(500).json({ success: false, message: 'Insert error' });
            res.json({ success: true, message: 'Arrival time recorded ✅' });
          }
        );
      } else if (!row.leaving) {
        // Update leaving time
        db.run(
          'UPDATE attendance SET leaving = ? WHERE id = ?',
          [now, row.id],
          function (err) {
            if (err) return res.status(500).json({ success: false, message: 'Update error' });
            res.json({ success: true, message: 'Leaving time recorded 🕒' });
          }
        );
      } else {
        res.json({ success: true, message: 'Already checked in and out today' });
      }
    }
  );
});

// ✅ Manual Attendance Entry
app.post('/api/attendance', (req, res) => {
  const { name, arrival, leaving } = req.body;
  if (!name || !arrival || !leaving) {
    return res.status(400).json({ success: false, message: 'Missing fields' });
  }

  db.run(
    'INSERT INTO attendance (name, arrival, leaving) VALUES (?, ?, ?)',
    [name, arrival, leaving],
    function (err) {
      if (err) return res.status(500).json({ success: false, message: 'Database error' });
      res.json({ success: true, id: this.lastID });
    }
  );
});

// ✅ Get All Users (No Password)
app.get('/api/users', (req, res) => {
  db.all('SELECT name, email, role FROM users', [], (err, rows) => {
    if (err) return res.status(500).json({ success: false, message: 'Database error' });
    res.json({ success: true, users: rows });
  });
});

// ✅ Get Specific User
app.get('/api/users/:email', (req, res) => {
  const email = req.params.email?.trim().toLowerCase();

  db.get('SELECT * FROM users WHERE email = ?', [email], (err, row) => {
    if (err) return res.status(500).json({ success: false, message: 'Database error' });
    if (!row) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, user: row });
  });
});

// ✅ Add New User
app.post('/api/users', (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password || !role) {
    return res.status(400).json({ success: false, message: 'All fields required' });
  }

  db.run(
    'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
    [name.trim(), email.trim().toLowerCase(), password.trim(), role.trim().toLowerCase()],
    function (err) {
      if (err) {
        if (err.message.includes('UNIQUE')) {
          return res.status(400).json({ success: false, message: 'User already exists' });
        }
        return res.status(500).json({ success: false, message: 'Insert failed' });
      }
      res.json({ success: true, message: 'User added', id: this.lastID });
    }
  );
});

// ✅ Update User
app.put('/api/users/:email', (req, res) => {
  const email = req.params.email?.trim().toLowerCase();
  const { name, password, role } = req.body;

  if (!name || !password || !role) {
    return res.status(400).json({ success: false, message: 'Missing fields' });
  }

  db.run(
    'UPDATE users SET name = ?, password = ?, role = ? WHERE email = ?',
    [name.trim(), password.trim(), role.trim().toLowerCase(), email],
    function (err) {
      if (err) return res.status(500).json({ success: false, message: 'Update failed' });
      if (this.changes === 0) return res.status(404).json({ success: false, message: 'User not found' });
      res.json({ success: true, message: 'User updated' });
    }
  );
});

// ✅ Delete User
app.delete('/api/users/:email', (req, res) => {
  const email = req.params.email?.trim().toLowerCase();

  db.run('DELETE FROM users WHERE email = ?', [email], function (err) {
    if (err) return res.status(500).json({ success: false, message: 'Delete error' });
    if (this.changes === 0) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, message: 'User deleted' });
  });
});

// ✅ Get Attendance for Specific Date
app.get('/api/attendance/:date', (req, res) => {
  const selectedDate = req.params.date;

  db.all(
    'SELECT name, arrival, leaving FROM attendance WHERE DATE(arrival) = ?',
    [selectedDate],
    (err, rows) => {
      if (err) return res.status(500).json({ success: false, message: 'Database error' });

      const filtered = rows
        .filter(entry => {
          if (!entry.leaving) return false;
          const arrival = new Date(entry.arrival);
          const leaving = new Date(entry.leaving);
          const diffMinutes = (leaving - arrival) / (1000 * 60);
          return diffMinutes >= 1;
        })
        .map(entry => {
          const arrival = new Date(entry.arrival);
          const leaving = new Date(entry.leaving);
          const hoursWorked = ((leaving - arrival) / (1000 * 60 * 60)).toFixed(2);

          return {
            name: entry.name,
            arrival: arrival.toLocaleTimeString(),
            leaving: leaving.toLocaleTimeString(),
            hoursWorked
          };
        });

      res.json({ success: true, data: filtered });
    }
  );
});

app.get('/api/attendance-range', (req, res) => {
  const { startDate, endDate } = req.query;
  if (!startDate || !endDate) {
    return res.status(400).json({ success: false, message: 'Start and end dates are required' });
  }

  const sql = `
    SELECT u.name, u.email, a.arrival, a.leaving
    FROM attendance a
    LEFT JOIN users u ON a.name = u.name
    WHERE DATE(a.arrival) BETWEEN ? AND ?
  `;

  db.all(sql, [startDate, endDate], (err, rows) => {
    if (err) return res.status(500).json({ success: false, message: 'Database error' });

    const summary = {};

    rows.forEach(entry => {
      const arrival = new Date(entry.arrival);
      const leaving = entry.leaving ? new Date(entry.leaving) : null;

      if (!summary[entry.name]) {
        summary[entry.name] = {
          name: entry.name,
          email: entry.email || 'Not found',
          totalHours: 0,
          arrivalDates: []
        };
      }

      if (arrival && leaving) {
        const hours = (leaving - arrival) / (1000 * 60 * 60);
        if (hours >= 0.0167) {
          summary[entry.name].totalHours += hours;
          summary[entry.name].arrivalDates.push(entry.arrival); // 👈 this is the fix
        }
      }
    });

    const result = Object.values(summary)
      .filter(user => user.totalHours > 0)
      .map(user => ({
        name: user.name,
        email: user.email,
        totalHours: user.totalHours.toFixed(2),
        arrivalDates: user.arrivalDates
      }));

    res.json({ success: true, data: result });
  });
});

// ✅ Start Server
app.listen(PORT, () => {
  console.log(`✅ DualDeck backend running at http://localhost:${PORT}`);
});

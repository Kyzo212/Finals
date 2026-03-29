const express = require('express');
const session = require('express-session');
const path    = require('path');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: 'scoms-secret-key-2025',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, maxAge: 8 * 60 * 60 * 1000 }, // 8 hours
}));

// Serve static files (HTML, CSS, JS)
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.use('/api/auth',            require('./routes/auth'));
app.use('/api/organizations',   require('./routes/organizations'));
app.use('/api/academic-years',  require('./routes/academic_years'));
app.use('/api/officers',        require('./routes/officers'));
app.use('/api/activities',      require('./routes/activities'));
app.use('/api/budget',          require('./routes/budget'));
app.use('/api/accountability',  require('./routes/accountability'));
app.use('/api/users',           require('./routes/users'));

// Fallback — serve index.html for any unmatched route
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Server error.' });
});

const PORT = 3000;
app.listen(PORT, () => console.log(`SCOMS running at http://localhost:${PORT}`));

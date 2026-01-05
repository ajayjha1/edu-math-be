const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/courses', require('./routes/courses'));
app.use('/api/test-series', require('./routes/testSeries'));
app.use('/api/tests', require('./routes/tests'));
app.use('/api/test-sections', require('./routes/testSections'));
app.use('/api/questions', require('./routes/questions'));
app.use('/api/test-attempts', require('./routes/testAttempts'));
app.use('/api/testimonials', require('./routes/testimonials'));
app.use('/api/results', require('./routes/results'));
app.use('/api/study-materials', require('./routes/studyMaterials'));
app.use('/api/enrollments', require('./routes/enrollments'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});


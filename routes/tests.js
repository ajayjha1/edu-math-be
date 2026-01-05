const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { protect, admin } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// @route   GET /api/tests
// @desc    Get all tests (optionally filtered by testSeriesId)
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { testSeriesId } = req.query;
    
    const where = {};
    if (testSeriesId) where.testSeriesId = testSeriesId;

    const tests = await prisma.test.findMany({
      where,
      include: {
        testSeries: {
          select: {
            id: true,
            title: true,
            slug: true,
          },
        },
        sections: {
          include: {
            _count: {
              select: { questions: true },
            },
          },
          orderBy: { order: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(tests);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/tests/:id
// @desc    Get test by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const test = await prisma.test.findUnique({
      where: { id: req.params.id },
      include: {
        testSeries: true,
        sections: {
          include: {
            questions: {
              orderBy: { order: 'asc' },
            },
          },
          orderBy: { order: 'asc' },
        },
      },
    });

    if (!test) {
      return res.status(404).json({ message: 'Test not found' });
    }

    res.json(test);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/tests/:id/take
// @desc    Get test for taking (without correct answers)
// @access  Private
router.get('/:id/take', protect, async (req, res) => {
  try {
    const test = await prisma.test.findUnique({
      where: { id: req.params.id },
      include: {
        testSeries: {
          select: {
            id: true,
            title: true,
            slug: true,
          },
        },
        sections: {
          include: {
            questions: {
              select: {
                id: true,
                questionText: true,
                questionType: true,
                optionA: true,
                optionB: true,
                optionC: true,
                optionD: true,
                marks: true,
                negativeMarks: true,
                order: true,
              },
              orderBy: { order: 'asc' },
            },
          },
          orderBy: { order: 'asc' },
        },
      },
    });

    if (!test) {
      return res.status(404).json({ message: 'Test not found' });
    }

    res.json(test);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/tests
// @desc    Create a new test
// @access  Private/Admin
router.post('/', protect, admin, async (req, res) => {
  try {
    const { testSeriesId, title, description, duration, totalMarks, releaseDate, syllabus } = req.body;

    const test = await prisma.test.create({
      data: {
        testSeriesId,
        title,
        description,
        duration: parseInt(duration),
        totalMarks: parseInt(totalMarks),
        releaseDate: releaseDate ? new Date(releaseDate) : null,
        syllabus,
      },
      include: {
        testSeries: true,
      },
    });

    // Update test series totalTests count
    const testCount = await prisma.test.count({
      where: { testSeriesId },
    });
    await prisma.testSeries.update({
      where: { id: testSeriesId },
      data: { totalTests: testCount },
    });

    res.status(201).json(test);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/tests/:id
// @desc    Update a test
// @access  Private/Admin
router.put('/:id', protect, admin, async (req, res) => {
  try {
    const { title, description, duration, totalMarks, releaseDate, syllabus } = req.body;

    const test = await prisma.test.update({
      where: { id: req.params.id },
      data: {
        title,
        description,
        duration: duration ? parseInt(duration) : undefined,
        totalMarks: totalMarks ? parseInt(totalMarks) : undefined,
        releaseDate: releaseDate ? new Date(releaseDate) : undefined,
        syllabus,
      },
      include: {
        testSeries: true,
        sections: true,
      },
    });

    res.json(test);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/tests/:id
// @desc    Delete a test
// @access  Private/Admin
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    const test = await prisma.test.findUnique({
      where: { id: req.params.id },
      select: { testSeriesId: true },
    });

    if (!test) {
      return res.status(404).json({ message: 'Test not found' });
    }

    await prisma.test.delete({
      where: { id: req.params.id },
    });

    // Update test series totalTests count
    const testCount = await prisma.test.count({
      where: { testSeriesId: test.testSeriesId },
    });
    await prisma.testSeries.update({
      where: { id: test.testSeriesId },
      data: { totalTests: testCount },
    });

    res.json({ message: 'Test deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;


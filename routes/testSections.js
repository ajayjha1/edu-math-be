const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { protect, admin } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// @route   GET /api/test-sections
// @desc    Get all test sections (optionally filtered by testId)
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { testId } = req.query;
    
    const where = {};
    if (testId) where.testId = testId;

    const sections = await prisma.testSection.findMany({
      where,
      include: {
        test: {
          select: {
            id: true,
            title: true,
          },
        },
        _count: {
          select: { questions: true },
        },
      },
      orderBy: { order: 'asc' },
    });

    res.json(sections);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/test-sections/:id
// @desc    Get test section by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const section = await prisma.testSection.findUnique({
      where: { id: req.params.id },
      include: {
        test: true,
        questions: {
          orderBy: { order: 'asc' },
        },
      },
    });

    if (!section) {
      return res.status(404).json({ message: 'Test section not found' });
    }

    res.json(section);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/test-sections
// @desc    Create a new test section
// @access  Private/Admin
router.post('/', protect, admin, async (req, res) => {
  try {
    const { testId, title, description, maxMarks, order } = req.body;

    const section = await prisma.testSection.create({
      data: {
        testId,
        title,
        description,
        maxMarks: parseInt(maxMarks),
        order: parseInt(order) || 0,
      },
      include: {
        test: true,
      },
    });

    res.status(201).json(section);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/test-sections/:id
// @desc    Update a test section
// @access  Private/Admin
router.put('/:id', protect, admin, async (req, res) => {
  try {
    const { title, description, maxMarks, order } = req.body;

    const section = await prisma.testSection.update({
      where: { id: req.params.id },
      data: {
        title,
        description,
        maxMarks: maxMarks ? parseInt(maxMarks) : undefined,
        order: order ? parseInt(order) : undefined,
      },
      include: {
        test: true,
        questions: true,
      },
    });

    res.json(section);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/test-sections/:id
// @desc    Delete a test section
// @access  Private/Admin
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    await prisma.testSection.delete({
      where: { id: req.params.id },
    });

    res.json({ message: 'Test section deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;


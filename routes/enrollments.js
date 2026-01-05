const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { protect } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// @route   GET /api/enrollments
// @desc    Get user enrollments
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const enrollments = await prisma.enrollment.findMany({
      where: { userId: req.user.id },
      include: {
        course: true,
        testSeries: true,
      },
      orderBy: { enrolledAt: 'desc' },
    });

    res.json(enrollments);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/enrollments
// @desc    Enroll in a course or test series
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { courseId, testSeriesId } = req.body;

    if (!courseId && !testSeriesId) {
      return res.status(400).json({ message: 'Either courseId or testSeriesId is required' });
    }

    // Check if already enrolled
    const existing = await prisma.enrollment.findFirst({
      where: {
        userId: req.user.id,
        courseId: courseId || null,
        testSeriesId: testSeriesId || null,
      },
    });

    if (existing) {
      return res.status(400).json({ message: 'Already enrolled' });
    }

    const enrollment = await prisma.enrollment.create({
      data: {
        userId: req.user.id,
        courseId: courseId || null,
        testSeriesId: testSeriesId || null,
      },
      include: {
        course: true,
        testSeries: true,
      },
    });

    res.status(201).json(enrollment);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;


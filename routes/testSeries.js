const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { protect, admin } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// @route   GET /api/test-series
// @desc    Get all test series
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { category, status } = req.query;
    
    const where = {};
    if (category) where.category = category;
    if (status) where.status = status;

    const testSeries = await prisma.testSeries.findMany({
      where,
      include: {
        tests: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(testSeries);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/test-series/:slug
// @desc    Get test series by slug
// @access  Public
router.get('/:slug', async (req, res) => {
  try {
    const testSeries = await prisma.testSeries.findUnique({
      where: { slug: req.params.slug },
      include: {
        tests: true,
        enrollments: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (!testSeries) {
      return res.status(404).json({ message: 'Test series not found' });
    }

    res.json(testSeries);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/test-series
// @desc    Create a new test series
// @access  Private/Admin
router.post('/', protect, admin, async (req, res) => {
  try {
    const { title, description, slug, category, price, imageUrl, batchInfo, status, totalTests } = req.body;

    // Check if slug already exists
    const existing = await prisma.testSeries.findUnique({
      where: { slug },
    });

    if (existing) {
      return res.status(400).json({ message: 'A test series with this slug already exists' });
    }

    const testSeries = await prisma.testSeries.create({
      data: {
        title,
        description,
        slug,
        category,
        price: parseFloat(price) || 0,
        imageUrl,
        batchInfo,
        status: status || 'UPCOMING',
        totalTests: parseInt(totalTests) || 0,
      },
    });

    res.status(201).json(testSeries);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/test-series/:id
// @desc    Update a test series
// @access  Private/Admin
router.put('/:id', protect, admin, async (req, res) => {
  try {
    const { title, description, slug, category, price, imageUrl, batchInfo, status, totalTests } = req.body;

    const testSeries = await prisma.testSeries.update({
      where: { id: req.params.id },
      data: {
        title,
        description,
        slug,
        category,
        price: price ? parseFloat(price) : undefined,
        imageUrl,
        batchInfo,
        status,
        totalTests: totalTests ? parseInt(totalTests) : undefined,
      },
    });

    res.json(testSeries);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/test-series/:id
// @desc    Delete a test series
// @access  Private/Admin
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    await prisma.testSeries.delete({
      where: { id: req.params.id },
    });

    res.json({ message: 'Test series deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;


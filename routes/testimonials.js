const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { protect, admin } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// @route   GET /api/testimonials
// @desc    Get all testimonials
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { featured } = req.query;
    
    const where = {};
    if (featured === 'true') {
      where.isFeatured = true;
    }

    const testimonials = await prisma.testimonial.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(testimonials);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/testimonials
// @desc    Create a new testimonial
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { name, percentile, subject, message, imageUrl } = req.body;

    const testimonial = await prisma.testimonial.create({
      data: {
        userId: req.user.id,
        name,
        percentile: parseFloat(percentile),
        subject,
        message,
        imageUrl,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    res.status(201).json(testimonial);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/testimonials/:id/feature
// @desc    Toggle featured status
// @access  Private/Admin
router.put('/:id/feature', protect, admin, async (req, res) => {
  try {
    const testimonial = await prisma.testimonial.update({
      where: { id: req.params.id },
      data: {
        isFeatured: req.body.isFeatured,
      },
    });

    res.json(testimonial);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;


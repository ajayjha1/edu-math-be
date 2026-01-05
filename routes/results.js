const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { protect, admin } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// @route   GET /api/results
// @desc    Get all results
// @access  Public
router.get('/', async (req, res) => {
  try {
    const results = await prisma.result.findMany({
      orderBy: { year: 'desc' },
    });

    res.json(results);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/results
// @desc    Create a new result
// @access  Private/Admin
router.post('/', protect, admin, async (req, res) => {
  try {
    const { year, title, value, description } = req.body;

    const result = await prisma.result.create({
      data: {
        year: parseInt(year),
        title,
        value,
        description,
      },
    });

    res.status(201).json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/results/:id
// @desc    Update a result
// @access  Private/Admin
router.put('/:id', protect, admin, async (req, res) => {
  try {
    const { year, title, value, description } = req.body;

    const result = await prisma.result.update({
      where: { id: req.params.id },
      data: {
        year: year ? parseInt(year) : undefined,
        title,
        value,
        description,
      },
    });

    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/results/:id
// @desc    Delete a result
// @access  Private/Admin
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    await prisma.result.delete({
      where: { id: req.params.id },
    });

    res.json({ message: 'Result deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;


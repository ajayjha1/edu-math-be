const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { protect, admin } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// @route   GET /api/study-materials
// @desc    Get all study materials
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { type, isFree } = req.query;
    
    const where = {};
    if (type) where.type = type;
    if (isFree !== undefined) where.isFree = isFree === 'true';

    const materials = await prisma.studyMaterial.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    res.json(materials);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/study-materials
// @desc    Create a new study material
// @access  Private/Admin
router.post('/', protect, admin, async (req, res) => {
  try {
    const { title, description, type, downloadUrl, imageUrl, isFree } = req.body;

    const material = await prisma.studyMaterial.create({
      data: {
        title,
        description,
        type,
        downloadUrl,
        imageUrl,
        isFree: isFree !== undefined ? isFree : true,
      },
    });

    res.status(201).json(material);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/study-materials/:id
// @desc    Update a study material
// @access  Private/Admin
router.put('/:id', protect, admin, async (req, res) => {
  try {
    const { title, description, type, downloadUrl, imageUrl, isFree } = req.body;

    const material = await prisma.studyMaterial.update({
      where: { id: req.params.id },
      data: {
        title,
        description,
        type,
        downloadUrl,
        imageUrl,
        isFree: isFree !== undefined ? isFree : undefined,
      },
    });

    res.json(material);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/study-materials/:id
// @desc    Delete a study material
// @access  Private/Admin
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    await prisma.studyMaterial.delete({
      where: { id: req.params.id },
    });

    res.json({ message: 'Study material deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;


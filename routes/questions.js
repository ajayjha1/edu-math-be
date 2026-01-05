const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { protect, admin } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// @route   GET /api/questions
// @desc    Get all questions (optionally filtered by testSectionId)
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { testSectionId, testId } = req.query;
    
    const where = {};
    if (testSectionId) {
      where.testSectionId = testSectionId;
    } else if (testId) {
      where.testSection = {
        testId: testId,
      };
    }

    const questions = await prisma.question.findMany({
      where,
      include: {
        testSection: {
          include: {
            test: {
              select: {
                id: true,
                title: true,
              },
            },
          },
        },
      },
      orderBy: { order: 'asc' },
    });

    res.json(questions);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/questions/:id
// @desc    Get question by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const question = await prisma.question.findUnique({
      where: { id: req.params.id },
      include: {
        testSection: {
          include: {
            test: true,
          },
        },
      },
    });

    if (!question) {
      return res.status(404).json({ message: 'Question not found' });
    }

    res.json(question);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/questions
// @desc    Create a new question
// @access  Private/Admin
router.post('/', protect, admin, async (req, res) => {
  try {
    const {
      testSectionId,
      questionText,
      questionType,
      optionA,
      optionB,
      optionC,
      optionD,
      correctAnswer,
      marks,
      negativeMarks,
      explanation,
      order,
    } = req.body;

    const question = await prisma.question.create({
      data: {
        testSectionId,
        questionText,
        questionType,
        optionA,
        optionB,
        optionC,
        optionD,
        correctAnswer,
        marks: parseInt(marks) || 4,
        negativeMarks: parseFloat(negativeMarks) || 1,
        explanation,
        order: parseInt(order) || 0,
      },
      include: {
        testSection: {
          include: {
            test: true,
          },
        },
      },
    });

    res.status(201).json(question);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/questions/bulk
// @desc    Create multiple questions at once
// @access  Private/Admin
router.post('/bulk', protect, admin, async (req, res) => {
  try {
    const { questions } = req.body;

    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ message: 'Questions array is required' });
    }

    const createdQuestions = await prisma.question.createMany({
      data: questions.map((q) => ({
        testSectionId: q.testSectionId,
        questionText: q.questionText,
        questionType: q.questionType,
        optionA: q.optionA,
        optionB: q.optionB,
        optionC: q.optionC,
        optionD: q.optionD,
        correctAnswer: q.correctAnswer,
        marks: parseInt(q.marks) || 4,
        negativeMarks: parseFloat(q.negativeMarks) || 1,
        explanation: q.explanation,
        order: parseInt(q.order) || 0,
      })),
    });

    res.status(201).json({ count: createdQuestions.count, message: 'Questions created successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/questions/:id
// @desc    Update a question
// @access  Private/Admin
router.put('/:id', protect, admin, async (req, res) => {
  try {
    const {
      questionText,
      questionType,
      optionA,
      optionB,
      optionC,
      optionD,
      correctAnswer,
      marks,
      negativeMarks,
      explanation,
      order,
    } = req.body;

    const question = await prisma.question.update({
      where: { id: req.params.id },
      data: {
        questionText,
        questionType,
        optionA,
        optionB,
        optionC,
        optionD,
        correctAnswer,
        marks: marks ? parseInt(marks) : undefined,
        negativeMarks: negativeMarks ? parseFloat(negativeMarks) : undefined,
        explanation,
        order: order ? parseInt(order) : undefined,
      },
      include: {
        testSection: {
          include: {
            test: true,
          },
        },
      },
    });

    res.json(question);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/questions/:id
// @desc    Delete a question
// @access  Private/Admin
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    await prisma.question.delete({
      where: { id: req.params.id },
    });

    res.json({ message: 'Question deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;


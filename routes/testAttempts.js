const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { protect } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// @route   GET /api/test-attempts
// @desc    Get user's test attempts
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const attempts = await prisma.testAttempt.findMany({
      where: { userId: req.user.id },
      include: {
        test: {
          include: {
            testSeries: {
              select: {
                id: true,
                title: true,
                slug: true,
              },
            },
          },
        },
      },
      orderBy: { startedAt: 'desc' },
    });

    res.json(attempts);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/test-attempts/:id
// @desc    Get test attempt by ID
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const attempt = await prisma.testAttempt.findUnique({
      where: { id: req.params.id },
      include: {
        test: {
          include: {
            sections: {
              include: {
                questions: {
                  include: {
                    answers: {
                      where: {
                        testAttemptId: req.params.id,
                      },
                    },
                  },
                  orderBy: { order: 'asc' },
                },
              },
              orderBy: { order: 'asc' },
            },
          },
        },
        answers: {
          include: {
            question: true,
          },
        },
      },
    });

    if (!attempt) {
      return res.status(404).json({ message: 'Test attempt not found' });
    }

    // Check if user owns this attempt
    if (attempt.userId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    res.json(attempt);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/test-attempts
// @desc    Start a new test attempt
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { testId } = req.body;

    // Check if user is enrolled in the test series
    const test = await prisma.test.findUnique({
      where: { id: testId },
      include: {
        testSeries: {
          include: {
            enrollments: {
              where: {
                userId: req.user.id,
                status: 'ACTIVE',
              },
            },
          },
        },
      },
    });

    if (!test) {
      return res.status(404).json({ message: 'Test not found' });
    }

    // Check if user is enrolled (or if test is free/public)
    if (test.testSeries.enrollments.length === 0 && test.testSeries.price > 0) {
      return res.status(403).json({ message: 'You must enroll in the test series first' });
    }

    // Check for existing in-progress attempt
    const existingAttempt = await prisma.testAttempt.findFirst({
      where: {
        userId: req.user.id,
        testId,
        status: 'IN_PROGRESS',
      },
    });

    if (existingAttempt) {
      return res.json(existingAttempt);
    }

    const attempt = await prisma.testAttempt.create({
      data: {
        userId: req.user.id,
        testId,
      },
      include: {
        test: {
          include: {
            testSeries: true,
          },
        },
      },
    });

    res.status(201).json(attempt);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/test-attempts/:id/answer
// @desc    Save an answer to a question
// @access  Private
router.post('/:id/answer', protect, async (req, res) => {
  try {
    const { questionId, answer, timeSpent } = req.body;

    const attempt = await prisma.testAttempt.findUnique({
      where: { id: req.params.id },
    });

    if (!attempt) {
      return res.status(404).json({ message: 'Test attempt not found' });
    }

    if (attempt.userId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (attempt.status !== 'IN_PROGRESS') {
      return res.status(400).json({ message: 'Test attempt is not in progress' });
    }

    // Get question to check correct answer
    const question = await prisma.question.findUnique({
      where: { id: questionId },
    });

    if (!question) {
      return res.status(404).json({ message: 'Question not found' });
    }

    const isCorrect = question.correctAnswer && answer
      ? answer.trim().toUpperCase() === question.correctAnswer.trim().toUpperCase()
      : null;

    const marksObtained = isCorrect ? question.marks : isCorrect === false ? -question.negativeMarks : 0;

    // Upsert answer
    const questionAnswer = await prisma.questionAnswer.upsert({
      where: {
        testAttemptId_questionId: {
          testAttemptId: req.params.id,
          questionId,
        },
      },
      update: {
        answer,
        isCorrect,
        marksObtained,
        timeSpent: timeSpent ? parseInt(timeSpent) : undefined,
      },
      create: {
        testAttemptId: req.params.id,
        questionId,
        answer,
        isCorrect,
        marksObtained,
        timeSpent: timeSpent ? parseInt(timeSpent) : undefined,
      },
      include: {
        question: true,
      },
    });

    res.json(questionAnswer);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/test-attempts/:id/submit
// @desc    Submit test attempt
// @access  Private
router.post('/:id/submit', protect, async (req, res) => {
  try {
    const attempt = await prisma.testAttempt.findUnique({
      where: { id: req.params.id },
      include: {
        answers: true,
      },
    });

    if (!attempt) {
      return res.status(404).json({ message: 'Test attempt not found' });
    }

    if (attempt.userId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (attempt.status !== 'IN_PROGRESS') {
      return res.status(400).json({ message: 'Test attempt is already submitted' });
    }

    // Calculate score
    const score = attempt.answers.reduce((sum, ans) => sum + (ans.marksObtained || 0), 0);

    // Get test to calculate percentage
    const test = await prisma.test.findUnique({
      where: { id: attempt.testId },
    });

    const percentage = test ? (score / test.totalMarks) * 100 : 0;

    // Update attempt
    const updatedAttempt = await prisma.testAttempt.update({
      where: { id: req.params.id },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
        score,
        percentage,
        timeSpent: Math.floor((new Date() - attempt.startedAt) / 1000),
      },
      include: {
        test: {
          include: {
            testSeries: true,
          },
        },
        answers: {
          include: {
            question: true,
          },
        },
      },
    });

    res.json(updatedAttempt);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;


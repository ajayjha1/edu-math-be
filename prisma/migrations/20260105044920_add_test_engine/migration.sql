-- AlterTable
ALTER TABLE `test` ADD COLUMN `releaseDate` DATETIME(3) NULL,
    ADD COLUMN `syllabus` TEXT NULL;

-- AlterTable
ALTER TABLE `testattempt` ADD COLUMN `timeSpent` INTEGER NULL;

-- CreateTable
CREATE TABLE `TestSection` (
    `id` VARCHAR(191) NOT NULL,
    `testId` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `maxMarks` INTEGER NOT NULL,
    `order` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `TestSection_testId_idx`(`testId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Question` (
    `id` VARCHAR(191) NOT NULL,
    `testSectionId` VARCHAR(191) NOT NULL,
    `questionText` TEXT NOT NULL,
    `questionType` ENUM('SINGLE_CORRECT', 'MULTIPLE_CORRECT', 'NUMERIC', 'MATCHING', 'INTEGER') NOT NULL,
    `optionA` TEXT NULL,
    `optionB` TEXT NULL,
    `optionC` TEXT NULL,
    `optionD` TEXT NULL,
    `correctAnswer` VARCHAR(191) NULL,
    `marks` INTEGER NOT NULL DEFAULT 4,
    `negativeMarks` DOUBLE NOT NULL DEFAULT 1,
    `explanation` TEXT NULL,
    `order` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Question_testSectionId_idx`(`testSectionId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `QuestionAnswer` (
    `id` VARCHAR(191) NOT NULL,
    `testAttemptId` VARCHAR(191) NOT NULL,
    `questionId` VARCHAR(191) NOT NULL,
    `answer` VARCHAR(191) NULL,
    `isCorrect` BOOLEAN NULL,
    `marksObtained` DOUBLE NULL,
    `timeSpent` INTEGER NULL,
    `answeredAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `QuestionAnswer_testAttemptId_idx`(`testAttemptId`),
    INDEX `QuestionAnswer_questionId_idx`(`questionId`),
    UNIQUE INDEX `QuestionAnswer_testAttemptId_questionId_key`(`testAttemptId`, `questionId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `TestSection` ADD CONSTRAINT `TestSection_testId_fkey` FOREIGN KEY (`testId`) REFERENCES `Test`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Question` ADD CONSTRAINT `Question_testSectionId_fkey` FOREIGN KEY (`testSectionId`) REFERENCES `TestSection`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `QuestionAnswer` ADD CONSTRAINT `QuestionAnswer_testAttemptId_fkey` FOREIGN KEY (`testAttemptId`) REFERENCES `TestAttempt`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `QuestionAnswer` ADD CONSTRAINT `QuestionAnswer_questionId_fkey` FOREIGN KEY (`questionId`) REFERENCES `Question`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- RenameIndex
ALTER TABLE `test` RENAME INDEX `Test_testSeriesId_fkey` TO `Test_testSeriesId_idx`;

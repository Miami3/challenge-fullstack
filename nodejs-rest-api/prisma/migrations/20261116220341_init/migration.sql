-- CreateEnum
CREATE TYPE "JobType" AS ENUM ('EXPORT', 'IMPORT');

-- CreateEnum
CREATE TYPE "JobState" AS ENUM ('PENDING', 'FINISHED');

-- CreateEnum
CREATE TYPE "ExportFormat" AS ENUM ('EPUB', 'PDF');

-- CreateEnum
CREATE TYPE "ImportFormat" AS ENUM ('WORD', 'PDF', 'WATTPAD', 'EVERNOTE');

-- CreateTable
CREATE TABLE "Job" (
    "id" TEXT NOT NULL,
    "type" "JobType" NOT NULL,
    "state" "JobState" NOT NULL DEFAULT 'PENDING',
    "bookId" TEXT NOT NULL,
    "exportFormat" "ExportFormat",
    "importFormat" "ImportFormat",
    "url" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Job_pkey" PRIMARY KEY ("id")
);

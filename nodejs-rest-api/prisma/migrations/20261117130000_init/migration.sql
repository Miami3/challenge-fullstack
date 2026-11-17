-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "JobType" AS ENUM ('export', 'import');

-- CreateEnum
CREATE TYPE "JobState" AS ENUM ('pending', 'finished');

-- CreateEnum
CREATE TYPE "ExportFormat" AS ENUM ('epub', 'pdf');

-- CreateEnum
CREATE TYPE "ImportFormat" AS ENUM ('word', 'pdf', 'wattpad', 'evernote');

-- CreateTable
CREATE TABLE "Job" (
    "id" TEXT NOT NULL,
    "type" "JobType" NOT NULL,
    "state" "JobState" NOT NULL DEFAULT 'pending',
    "bookId" TEXT NOT NULL,
    "exportFormat" "ExportFormat",
    "importFormat" "ImportFormat",
    "url" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Job_pkey" PRIMARY KEY ("id")
);


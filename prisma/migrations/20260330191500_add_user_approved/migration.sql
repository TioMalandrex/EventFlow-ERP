-- AlterTable
ALTER TABLE "User" ADD COLUMN "approved" BOOLEAN NOT NULL DEFAULT false;

-- Preserve access for existing users
UPDATE "User" SET "approved" = true;

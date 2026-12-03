-- AlterTable
ALTER TABLE "Property" ADD COLUMN     "developerName" TEXT,
ADD COLUMN     "featuredUntil" TIMESTAMP(3),
ADD COLUMN     "furnished" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "handoverAt" TIMESTAMP(3),
ADD COLUMN     "isNewProject" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lastConfirmedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "avgResponseMinutes" INTEGER,
ADD COLUMN     "bio" TEXT,
ADD COLUMN     "languages" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "specialties" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "verifiedAgent" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "OwnerRequest" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "kind" TEXT NOT NULL DEFAULT 'SELL',
    "propertyType" "PropertyType",
    "community" TEXT NOT NULL,
    "bedrooms" INTEGER,
    "expectedPriceMinor" BIGINT,
    "notes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "agencyId" TEXT,
    "assignedToId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OwnerRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SavedSearch" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "purpose" "PropertyPurpose",
    "filters" JSONB NOT NULL,
    "alertsEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastAlertAt" TIMESTAMP(3),

    CONSTRAINT "SavedSearch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "OwnerRequest_reference_key" ON "OwnerRequest"("reference");

-- CreateIndex
CREATE INDEX "OwnerRequest_agencyId_status_idx" ON "OwnerRequest"("agencyId", "status");

-- CreateIndex
CREATE INDEX "OwnerRequest_community_idx" ON "OwnerRequest"("community");

-- CreateIndex
CREATE INDEX "OwnerRequest_status_createdAt_idx" ON "OwnerRequest"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "SavedSearch_token_key" ON "SavedSearch"("token");

-- CreateIndex
CREATE INDEX "SavedSearch_email_idx" ON "SavedSearch"("email");

-- AddForeignKey
ALTER TABLE "OwnerRequest" ADD CONSTRAINT "OwnerRequest_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OwnerRequest" ADD CONSTRAINT "OwnerRequest_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;


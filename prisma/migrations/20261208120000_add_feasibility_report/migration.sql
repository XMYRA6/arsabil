-- CreateTable
CREATE TABLE "ReportCounter" (
    "year" INTEGER NOT NULL,
    "last" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ReportCounter_pkey" PRIMARY KEY ("year")
);

-- CreateTable
CREATE TABLE "FeasibilityReport" (
    "id" TEXT NOT NULL,
    "reportNo" TEXT NOT NULL,
    "userId" TEXT,
    "input" JSONB NOT NULL,
    "model" JSONB NOT NULL,
    "location" JSONB,
    "dataScale" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FeasibilityReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FeasibilityReport_reportNo_key" ON "FeasibilityReport"("reportNo");

-- CreateIndex
CREATE INDEX "FeasibilityReport_userId_idx" ON "FeasibilityReport"("userId");


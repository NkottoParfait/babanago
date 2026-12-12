ALTER TABLE "User"
  ADD COLUMN "cniDocumentUrl" TEXT,
  ADD COLUMN "cniIssueDate" TIMESTAMP(3),
  ADD COLUMN "cniExpiryDate" TIMESTAMP(3),
  ADD COLUMN "licenseDocumentUrl" TEXT,
  ADD COLUMN "licenseIssueDate" TIMESTAMP(3),
  ADD COLUMN "licenseExpiryDate" TIMESTAMP(3),
  ADD COLUMN "driverApplicationUpdatedAt" TIMESTAMP(3);

ALTER TABLE "Vehicle"
  ADD COLUMN "registrationDocumentUrl" TEXT,
  ADD COLUMN "insuranceDocumentUrl" TEXT,
  ADD COLUMN "technicalInspectionUrl" TEXT;

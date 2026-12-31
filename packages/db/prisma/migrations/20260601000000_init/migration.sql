-- CreateEnum
CREATE TYPE "EmployeeRole" AS ENUM ('VENDEUR', 'LIVREUR', 'CHAUFFEUR', 'CREATOR', 'ADMIN');

-- CreateEnum
CREATE TYPE "EmployeeStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'TERMINATED', 'ON_LEAVE');

-- CreateEnum
CREATE TYPE "DeviceStatus" AS ENUM ('ACTIVE', 'LOST', 'STOLEN', 'DECOMMISSIONED', 'MAINTENANCE');

-- CreateEnum
CREATE TYPE "MessageDirection" AS ENUM ('INBOUND', 'OUTBOUND');

-- CreateEnum
CREATE TYPE "MessageType" AS ENUM ('TEXT', 'IMAGE', 'VIDEO', 'AUDIO', 'DOCUMENT', 'LOCATION', 'STICKER', 'REACTION', 'STORY');

-- CreateEnum
CREATE TYPE "ContentStatus" AS ENUM ('PENDING', 'AUTO_APPROVED', 'AUTO_REJECTED', 'NEEDS_MANUAL_REVIEW', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "AlertSeverity" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "AlertType" AS ENUM ('GPS_DEVIATION', 'WHATSAPP_VIOLATION', 'CONTENT_FLAGGED', 'DEVICE_OFFLINE', 'UNUSUAL_ACTIVITY', 'GEOFENCE_BREACH', 'PERFORMANCE_DROP', 'CONTRACT_EXPIRY', 'MDM_POLICY_VIOLATION', 'UNAUTHORIZED_APP', 'FACTORY_RESET_ATTEMPT', 'MESSAGE_DELETED', 'UNPAID_SALE_DETECTED', 'DUPLICATE_IMEI', 'CONTENT_PUBLISHED_WITHOUT_TOKEN', 'CONTENT_DELETED_EXTERNALLY', 'COMMISSION_DISCREPANCY', 'SIM2_SUSPICIOUS_CONTACT', 'PERSONAL_WA_VIOLATION', 'MARKETING_DATA_MISUSE');

-- CreateEnum
CREATE TYPE "AlertStatus" AS ENUM ('OPEN', 'ACKNOWLEDGED', 'RESOLVED', 'DISMISSED');

-- CreateEnum
CREATE TYPE "ContractType" AS ENUM ('EMPLOYMENT', 'FREELANCE', 'TRIAL', 'INTERNSHIP');

-- CreateEnum
CREATE TYPE "ViolationType" AS ENUM ('MESSAGING_POLICY', 'GPS_POLICY', 'CONTENT_POLICY', 'DEVICE_POLICY', 'ATTENDANCE', 'PERFORMANCE', 'UNAUTHORIZED_CONTACT');

-- CreateEnum
CREATE TYPE "KnownLocationType" AS ENUM ('WAREHOUSE', 'CLIENT', 'APPROVED_STOP');

-- CreateEnum
CREATE TYPE "GpsAnomalyType" AS ENUM ('LONG_STOP', 'ROUTE_DEVIATION', 'OFFLINE');

-- CreateEnum
CREATE TYPE "SimActivityType" AS ENUM ('SMS_IN', 'SMS_OUT', 'CALL_IN', 'CALL_OUT', 'DATA_SESSION');

-- CreateEnum
CREATE TYPE "MarketingChannel" AS ENUM ('SMS', 'EMAIL');

-- CreateTable
CREATE TABLE "Employee" (
    "id" TEXT NOT NULL,
    "employeeNumber" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "whatsappJid" TEXT,
    "email" TEXT,
    "role" "EmployeeRole" NOT NULL,
    "status" "EmployeeStatus" NOT NULL DEFAULT 'ACTIVE',
    "hireDate" TIMESTAMP(3) NOT NULL,
    "terminationDate" TIMESTAMP(3),
    "zone" TEXT,
    "targetZone" TEXT,
    "managerId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Employee_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Device" (
    "id" TEXT NOT NULL,
    "imei" TEXT NOT NULL,
    "androidId" TEXT,
    "serialNumber" TEXT NOT NULL,
    "fingerprint" TEXT,
    "model" TEXT NOT NULL,
    "androidVersion" TEXT NOT NULL,
    "appVersion" TEXT,
    "status" "DeviceStatus" NOT NULL DEFAULT 'ACTIVE',
    "employeeId" TEXT,
    "lastSeenAt" TIMESTAMP(3),
    "lastIp" TEXT,
    "mdmEnrolled" BOOLEAN NOT NULL DEFAULT false,
    "mdmEnrolledAt" TIMESTAMP(3),
    "linkedAt" TIMESTAMP(3),
    "deviceTokenHash" TEXT,
    "provisionToken" TEXT,
    "mdmProfileId" TEXT,
    "batteryLevel" INTEGER,
    "storageUsedMb" INTEGER,
    "totalStorageMb" INTEGER,
    "installedApps" JSONB,
    "policyVersion" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Device_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MdmPolicy" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "allowedApps" TEXT[],
    "blockedApps" TEXT[],
    "wifiNetworks" JSONB,
    "screenLockSecs" INTEGER NOT NULL DEFAULT 300,
    "requireEncrypt" BOOLEAN NOT NULL DEFAULT true,
    "disableCamera" BOOLEAN NOT NULL DEFAULT false,
    "disableBluetooth" BOOLEAN NOT NULL DEFAULT false,
    "policyJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MdmPolicy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Message" (
    "id" TEXT NOT NULL,
    "whatsappMessageId" TEXT,
    "employeeId" TEXT NOT NULL,
    "deviceId" TEXT,
    "contactPhone" TEXT NOT NULL,
    "contactName" TEXT,
    "direction" "MessageDirection" NOT NULL,
    "type" "MessageType" NOT NULL,
    "content" TEXT,
    "mediaUrl" TEXT,
    "mediaLocalPath" TEXT,
    "mediaHash" TEXT,
    "mediaMimeType" TEXT,
    "mediaSizeBytes" BIGINT,
    "timestamp" TIMESTAMP(3) NOT NULL,
    "messageStatus" TEXT,
    "isGroupMessage" BOOLEAN NOT NULL DEFAULT false,
    "groupId" TEXT,
    "groupName" TEXT,
    "isFlagged" BOOLEAN NOT NULL DEFAULT false,
    "flagReason" TEXT,
    "flaggedAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "deletedDetectedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sale" (
    "id" TEXT NOT NULL,
    "saleNumber" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "clientName" TEXT NOT NULL,
    "clientPhone" TEXT,
    "amount" DECIMAL(10,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'MAD',
    "productLine" TEXT,
    "description" TEXT,
    "saleDate" TIMESTAMP(3) NOT NULL,
    "deliveryDate" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "isPaid" BOOLEAN NOT NULL DEFAULT false,
    "paymentDate" TIMESTAMP(3),
    "paymentMethod" TEXT,
    "detectedFrom" TEXT,
    "latitude" DECIMAL(10,8),
    "longitude" DECIMAL(11,8),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Sale_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GpsTrack" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "latitude" DECIMAL(10,8) NOT NULL,
    "longitude" DECIMAL(11,8) NOT NULL,
    "accuracy" DOUBLE PRECISION,
    "altitude" DOUBLE PRECISION,
    "speed" DOUBLE PRECISION,
    "heading" DOUBLE PRECISION,
    "batteryLevel" INTEGER,
    "address" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL,
    "isAnomaly" BOOLEAN NOT NULL DEFAULT false,
    "anomalyNote" TEXT,
    "batchId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GpsTrack_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GpsAnomaly" (
    "id" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "type" "GpsAnomalyType" NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "resolvedAt" TIMESTAMP(3),
    "latitude" DECIMAL(10,8),
    "longitude" DECIMAL(11,8),
    "alertId" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GpsAnomaly_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KnownLocation" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "KnownLocationType" NOT NULL,
    "latitude" DECIMAL(10,8) NOT NULL,
    "longitude" DECIMAL(11,8) NOT NULL,
    "radiusMeters" INTEGER NOT NULL DEFAULT 100,
    "employeeIds" TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KnownLocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SimActivity" (
    "id" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "simSlot" INTEGER NOT NULL,
    "simNumber" TEXT,
    "activityType" "SimActivityType" NOT NULL,
    "contactNumber" TEXT,
    "content" TEXT,
    "durationSecs" INTEGER,
    "timestamp" TIMESTAMP(3) NOT NULL,
    "isFlagged" BOOLEAN NOT NULL DEFAULT false,
    "flagReason" TEXT,
    "evidencePath" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SimActivity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AppActivity" (
    "id" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "packageName" TEXT NOT NULL,
    "appLabel" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "endedAt" TIMESTAMP(3),
    "durationSecs" INTEGER,
    "isSuspicious" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AppActivity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MarketingMessage" (
    "id" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "channel" "MarketingChannel" NOT NULL,
    "recipients" TEXT[],
    "content" TEXT NOT NULL,
    "subject" TEXT,
    "sentAt" TIMESTAMP(3) NOT NULL,
    "recipientCount" INTEGER NOT NULL,
    "isFlagged" BOOLEAN NOT NULL DEFAULT false,
    "flagReason" TEXT,
    "sha256Hash" TEXT NOT NULL,
    "evidencePath" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MarketingMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContentSubmission" (
    "id" TEXT NOT NULL,
    "submissionNumber" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "caption" TEXT,
    "title" TEXT,
    "description" TEXT,
    "fileUrl" TEXT NOT NULL,
    "fileHash" TEXT NOT NULL,
    "thumbnailUrl" TEXT,
    "durationSeconds" INTEGER,
    "status" "ContentStatus" NOT NULL DEFAULT 'PENDING',
    "autoCheckResult" JSONB,
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewNotes" TEXT,
    "publishToken" TEXT,
    "publishTokenExpiresAt" TIMESTAMP(3),
    "publishedUrl" TEXT,
    "publishedAt" TIMESTAMP(3),
    "deletedExternallyAt" TIMESTAMP(3),
    "viewCount" BIGINT,
    "likeCount" BIGINT,
    "shareCount" BIGINT,
    "commentsCount" BIGINT,
    "engagementRate" DECIMAL(5,2),
    "lastStatsSync" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContentSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PublishToken" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PublishToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContentBlacklist" (
    "id" TEXT NOT NULL,
    "term" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "addedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContentBlacklist_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RawWebhookEvent" (
    "id" TEXT NOT NULL,
    "sha256Hash" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "instance" TEXT NOT NULL,
    "rawPayload" JSONB NOT NULL,
    "payloadBytes" INTEGER NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),
    "processingError" TEXT,

    CONSTRAINT "RawWebhookEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EvidenceFile" (
    "id" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" BIGINT NOT NULL,
    "sha256Hash" TEXT NOT NULL,
    "storagePath" TEXT NOT NULL,
    "storageProvider" TEXT NOT NULL DEFAULT 'minio',
    "bucketName" TEXT NOT NULL DEFAULT 'fieldops-evidence',
    "messageId" TEXT,
    "saleId" TEXT,
    "contentSubmissionId" TEXT,
    "uploadedBy" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EvidenceFile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Creator" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "tiktokHandle" TEXT,
    "instagramHandle" TEXT,
    "youtubeHandle" TEXT,
    "waNumber" TEXT,
    "utmCode" TEXT,
    "commissionRate" DECIMAL(5,2) NOT NULL,
    "brandScore" INTEGER NOT NULL DEFAULT 100,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "totalEarnings" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Creator_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Commission" (
    "id" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "baseAmount" DECIMAL(10,2) NOT NULL,
    "bonusAmount" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "totalAmount" DECIMAL(10,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'MAD',
    "isPaid" BOOLEAN NOT NULL DEFAULT false,
    "paidAt" TIMESTAMP(3),
    "paymentRef" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Commission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommissionLine" (
    "id" TEXT NOT NULL,
    "commissionId" TEXT NOT NULL,
    "contentSubmissionId" TEXT,
    "description" TEXT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "metric" TEXT,
    "metricValue" BIGINT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommissionLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IntegrityRecord" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "violationCount" INTEGER NOT NULL DEFAULT 0,
    "bonusAmount" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "integrityPoints" INTEGER NOT NULL DEFAULT 0,
    "bonusPaid" BOOLEAN NOT NULL DEFAULT false,
    "bonusPaidAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IntegrityRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Alert" (
    "id" TEXT NOT NULL,
    "type" "AlertType" NOT NULL,
    "severity" "AlertSeverity" NOT NULL,
    "status" "AlertStatus" NOT NULL DEFAULT 'OPEN',
    "employeeId" TEXT,
    "deviceId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "evidenceLinks" TEXT[],
    "recommendedAction" TEXT,
    "metadata" JSONB,
    "notifiedAt" TIMESTAMP(3),
    "acknowledgedBy" TEXT,
    "acknowledgedAt" TIMESTAMP(3),
    "resolvedBy" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "resolutionNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Alert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Contract" (
    "id" TEXT NOT NULL,
    "contractNumber" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "type" "ContractType" NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3),
    "salary" DECIMAL(10,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'MAD',
    "terms" TEXT,
    "fileUrl" TEXT,
    "fileHash" TEXT,
    "isSigned" BOOLEAN NOT NULL DEFAULT false,
    "signedAt" TIMESTAMP(3),
    "renewalAlerted" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Contract_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Violation" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "type" "ViolationType" NOT NULL,
    "severity" "AlertSeverity" NOT NULL,
    "description" TEXT NOT NULL,
    "evidence" TEXT,
    "reportedBy" TEXT,
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "resolvedAt" TIMESTAMP(3),
    "resolution" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Violation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Geofence" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "centerLat" DECIMAL(10,8) NOT NULL,
    "centerLon" DECIMAL(11,8) NOT NULL,
    "radiusMeters" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "zones" TEXT[],
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Geofence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "actorId" TEXT,
    "actorType" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "resource" TEXT NOT NULL,
    "resourceId" TEXT,
    "oldValue" JSONB,
    "newValue" JSONB,
    "ip" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Employee_employeeNumber_key" ON "Employee"("employeeNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Employee_phone_key" ON "Employee"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "Employee_whatsappJid_key" ON "Employee"("whatsappJid");

-- CreateIndex
CREATE UNIQUE INDEX "Employee_email_key" ON "Employee"("email");

-- CreateIndex
CREATE INDEX "Employee_role_idx" ON "Employee"("role");

-- CreateIndex
CREATE INDEX "Employee_status_idx" ON "Employee"("status");

-- CreateIndex
CREATE INDEX "Employee_zone_idx" ON "Employee"("zone");

-- CreateIndex
CREATE INDEX "Employee_managerId_idx" ON "Employee"("managerId");

-- CreateIndex
CREATE UNIQUE INDEX "Device_imei_key" ON "Device"("imei");

-- CreateIndex
CREATE UNIQUE INDEX "Device_androidId_key" ON "Device"("androidId");

-- CreateIndex
CREATE UNIQUE INDEX "Device_serialNumber_key" ON "Device"("serialNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Device_employeeId_key" ON "Device"("employeeId");

-- CreateIndex
CREATE INDEX "Device_status_idx" ON "Device"("status");

-- CreateIndex
CREATE INDEX "Device_mdmEnrolled_idx" ON "Device"("mdmEnrolled");

-- CreateIndex
CREATE INDEX "Device_employeeId_idx" ON "Device"("employeeId");

-- CreateIndex
CREATE INDEX "Device_mdmProfileId_idx" ON "Device"("mdmProfileId");

-- CreateIndex
CREATE INDEX "MdmPolicy_isActive_idx" ON "MdmPolicy"("isActive");

-- CreateIndex
CREATE INDEX "MdmPolicy_version_idx" ON "MdmPolicy"("version");

-- CreateIndex
CREATE UNIQUE INDEX "Message_whatsappMessageId_key" ON "Message"("whatsappMessageId");

-- CreateIndex
CREATE INDEX "Message_employeeId_idx" ON "Message"("employeeId");

-- CreateIndex
CREATE INDEX "Message_timestamp_idx" ON "Message"("timestamp");

-- CreateIndex
CREATE INDEX "Message_isFlagged_idx" ON "Message"("isFlagged");

-- CreateIndex
CREATE INDEX "Message_contactPhone_idx" ON "Message"("contactPhone");

-- CreateIndex
CREATE INDEX "Message_groupId_idx" ON "Message"("groupId");

-- CreateIndex
CREATE INDEX "Message_deletedAt_idx" ON "Message"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Sale_saleNumber_key" ON "Sale"("saleNumber");

-- CreateIndex
CREATE INDEX "Sale_employeeId_idx" ON "Sale"("employeeId");

-- CreateIndex
CREATE INDEX "Sale_saleDate_idx" ON "Sale"("saleDate");

-- CreateIndex
CREATE INDEX "Sale_isPaid_idx" ON "Sale"("isPaid");

-- CreateIndex
CREATE INDEX "GpsTrack_employeeId_timestamp_idx" ON "GpsTrack"("employeeId", "timestamp");

-- CreateIndex
CREATE INDEX "GpsTrack_deviceId_idx" ON "GpsTrack"("deviceId");

-- CreateIndex
CREATE INDEX "GpsTrack_timestamp_idx" ON "GpsTrack"("timestamp");

-- CreateIndex
CREATE INDEX "GpsTrack_isAnomaly_idx" ON "GpsTrack"("isAnomaly");

-- CreateIndex
CREATE INDEX "GpsAnomaly_deviceId_idx" ON "GpsAnomaly"("deviceId");

-- CreateIndex
CREATE INDEX "GpsAnomaly_employeeId_idx" ON "GpsAnomaly"("employeeId");

-- CreateIndex
CREATE INDEX "GpsAnomaly_type_idx" ON "GpsAnomaly"("type");

-- CreateIndex
CREATE INDEX "GpsAnomaly_startedAt_idx" ON "GpsAnomaly"("startedAt");

-- CreateIndex
CREATE INDEX "KnownLocation_type_idx" ON "KnownLocation"("type");

-- CreateIndex
CREATE INDEX "KnownLocation_isActive_idx" ON "KnownLocation"("isActive");

-- CreateIndex
CREATE INDEX "SimActivity_deviceId_timestamp_idx" ON "SimActivity"("deviceId", "timestamp");

-- CreateIndex
CREATE INDEX "SimActivity_employeeId_idx" ON "SimActivity"("employeeId");

-- CreateIndex
CREATE INDEX "SimActivity_isFlagged_idx" ON "SimActivity"("isFlagged");

-- CreateIndex
CREATE INDEX "SimActivity_simSlot_idx" ON "SimActivity"("simSlot");

-- CreateIndex
CREATE INDEX "SimActivity_activityType_idx" ON "SimActivity"("activityType");

-- CreateIndex
CREATE INDEX "AppActivity_deviceId_startedAt_idx" ON "AppActivity"("deviceId", "startedAt");

-- CreateIndex
CREATE INDEX "AppActivity_packageName_idx" ON "AppActivity"("packageName");

-- CreateIndex
CREATE INDEX "AppActivity_isSuspicious_idx" ON "AppActivity"("isSuspicious");

-- CreateIndex
CREATE INDEX "AppActivity_employeeId_idx" ON "AppActivity"("employeeId");

-- CreateIndex
CREATE INDEX "MarketingMessage_deviceId_idx" ON "MarketingMessage"("deviceId");

-- CreateIndex
CREATE INDEX "MarketingMessage_employeeId_idx" ON "MarketingMessage"("employeeId");

-- CreateIndex
CREATE INDEX "MarketingMessage_sentAt_idx" ON "MarketingMessage"("sentAt");

-- CreateIndex
CREATE INDEX "MarketingMessage_isFlagged_idx" ON "MarketingMessage"("isFlagged");

-- CreateIndex
CREATE UNIQUE INDEX "ContentSubmission_submissionNumber_key" ON "ContentSubmission"("submissionNumber");

-- CreateIndex
CREATE INDEX "ContentSubmission_creatorId_idx" ON "ContentSubmission"("creatorId");

-- CreateIndex
CREATE INDEX "ContentSubmission_status_idx" ON "ContentSubmission"("status");

-- CreateIndex
CREATE INDEX "ContentSubmission_platform_idx" ON "ContentSubmission"("platform");

-- CreateIndex
CREATE UNIQUE INDEX "PublishToken_submissionId_key" ON "PublishToken"("submissionId");

-- CreateIndex
CREATE UNIQUE INDEX "PublishToken_token_key" ON "PublishToken"("token");

-- CreateIndex
CREATE INDEX "PublishToken_token_idx" ON "PublishToken"("token");

-- CreateIndex
CREATE INDEX "PublishToken_expiresAt_idx" ON "PublishToken"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "ContentBlacklist_term_key" ON "ContentBlacklist"("term");

-- CreateIndex
CREATE UNIQUE INDEX "RawWebhookEvent_sha256Hash_key" ON "RawWebhookEvent"("sha256Hash");

-- CreateIndex
CREATE INDEX "RawWebhookEvent_event_idx" ON "RawWebhookEvent"("event");

-- CreateIndex
CREATE INDEX "RawWebhookEvent_receivedAt_idx" ON "RawWebhookEvent"("receivedAt");

-- CreateIndex
CREATE UNIQUE INDEX "EvidenceFile_sha256Hash_key" ON "EvidenceFile"("sha256Hash");

-- CreateIndex
CREATE INDEX "EvidenceFile_sha256Hash_idx" ON "EvidenceFile"("sha256Hash");

-- CreateIndex
CREATE INDEX "EvidenceFile_messageId_idx" ON "EvidenceFile"("messageId");

-- CreateIndex
CREATE INDEX "EvidenceFile_saleId_idx" ON "EvidenceFile"("saleId");

-- CreateIndex
CREATE INDEX "EvidenceFile_contentSubmissionId_idx" ON "EvidenceFile"("contentSubmissionId");

-- CreateIndex
CREATE UNIQUE INDEX "Creator_employeeId_key" ON "Creator"("employeeId");

-- CreateIndex
CREATE UNIQUE INDEX "Creator_phone_key" ON "Creator"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "Creator_waNumber_key" ON "Creator"("waNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Creator_utmCode_key" ON "Creator"("utmCode");

-- CreateIndex
CREATE INDEX "Creator_status_idx" ON "Creator"("status");

-- CreateIndex
CREATE INDEX "Creator_utmCode_idx" ON "Creator"("utmCode");

-- CreateIndex
CREATE INDEX "Commission_creatorId_idx" ON "Commission"("creatorId");

-- CreateIndex
CREATE INDEX "Commission_period_idx" ON "Commission"("period");

-- CreateIndex
CREATE INDEX "Commission_isPaid_idx" ON "Commission"("isPaid");

-- CreateIndex
CREATE INDEX "CommissionLine_commissionId_idx" ON "CommissionLine"("commissionId");

-- CreateIndex
CREATE INDEX "IntegrityRecord_employeeId_idx" ON "IntegrityRecord"("employeeId");

-- CreateIndex
CREATE INDEX "IntegrityRecord_period_idx" ON "IntegrityRecord"("period");

-- CreateIndex
CREATE UNIQUE INDEX "IntegrityRecord_employeeId_period_key" ON "IntegrityRecord"("employeeId", "period");

-- CreateIndex
CREATE INDEX "Alert_type_idx" ON "Alert"("type");

-- CreateIndex
CREATE INDEX "Alert_severity_idx" ON "Alert"("severity");

-- CreateIndex
CREATE INDEX "Alert_status_idx" ON "Alert"("status");

-- CreateIndex
CREATE INDEX "Alert_employeeId_idx" ON "Alert"("employeeId");

-- CreateIndex
CREATE INDEX "Alert_createdAt_idx" ON "Alert"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Contract_contractNumber_key" ON "Contract"("contractNumber");

-- CreateIndex
CREATE INDEX "Contract_employeeId_idx" ON "Contract"("employeeId");

-- CreateIndex
CREATE INDEX "Contract_endDate_idx" ON "Contract"("endDate");

-- CreateIndex
CREATE INDEX "Violation_employeeId_idx" ON "Violation"("employeeId");

-- CreateIndex
CREATE INDEX "Violation_type_idx" ON "Violation"("type");

-- CreateIndex
CREATE INDEX "Violation_occurredAt_idx" ON "Violation"("occurredAt");

-- CreateIndex
CREATE INDEX "AuditLog_actorId_idx" ON "AuditLog"("actorId");

-- CreateIndex
CREATE INDEX "AuditLog_resource_resourceId_idx" ON "AuditLog"("resource", "resourceId");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_managerId_fkey" FOREIGN KEY ("managerId") REFERENCES "Employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Device" ADD CONSTRAINT "Device_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Device" ADD CONSTRAINT "Device_mdmProfileId_fkey" FOREIGN KEY ("mdmProfileId") REFERENCES "MdmPolicy"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sale" ADD CONSTRAINT "Sale_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GpsTrack" ADD CONSTRAINT "GpsTrack_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GpsTrack" ADD CONSTRAINT "GpsTrack_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GpsAnomaly" ADD CONSTRAINT "GpsAnomaly_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GpsAnomaly" ADD CONSTRAINT "GpsAnomaly_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SimActivity" ADD CONSTRAINT "SimActivity_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SimActivity" ADD CONSTRAINT "SimActivity_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AppActivity" ADD CONSTRAINT "AppActivity_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AppActivity" ADD CONSTRAINT "AppActivity_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MarketingMessage" ADD CONSTRAINT "MarketingMessage_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MarketingMessage" ADD CONSTRAINT "MarketingMessage_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentSubmission" ADD CONSTRAINT "ContentSubmission_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "Creator"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublishToken" ADD CONSTRAINT "PublishToken_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "ContentSubmission"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvidenceFile" ADD CONSTRAINT "EvidenceFile_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvidenceFile" ADD CONSTRAINT "EvidenceFile_saleId_fkey" FOREIGN KEY ("saleId") REFERENCES "Sale"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvidenceFile" ADD CONSTRAINT "EvidenceFile_contentSubmissionId_fkey" FOREIGN KEY ("contentSubmissionId") REFERENCES "ContentSubmission"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Commission" ADD CONSTRAINT "Commission_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "Creator"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommissionLine" ADD CONSTRAINT "CommissionLine_commissionId_fkey" FOREIGN KEY ("commissionId") REFERENCES "Commission"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommissionLine" ADD CONSTRAINT "CommissionLine_contentSubmissionId_fkey" FOREIGN KEY ("contentSubmissionId") REFERENCES "ContentSubmission"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IntegrityRecord" ADD CONSTRAINT "IntegrityRecord_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alert" ADD CONSTRAINT "Alert_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contract" ADD CONSTRAINT "Contract_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Violation" ADD CONSTRAINT "Violation_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


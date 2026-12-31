-- Capture messages from channels other than WhatsApp (Messenger, SMS, …),
-- sent by the company phone's agent.

-- CreateEnum
CREATE TYPE "MessageChannel" AS ENUM ('WHATSAPP', 'MESSENGER', 'INSTAGRAM', 'TELEGRAM', 'SIGNAL', 'SMS', 'OTHER');

-- AlterEnum
ALTER TYPE "AlertType" ADD VALUE 'MESSAGE_VIOLATION';

-- AlterTable
ALTER TABLE "Message"
  ADD COLUMN "channel" "MessageChannel" NOT NULL DEFAULT 'WHATSAPP',
  ADD COLUMN "appPackage" TEXT,
  ADD COLUMN "sourceKey" TEXT,
  ALTER COLUMN "contactPhone" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Message_sourceKey_key" ON "Message"("sourceKey");

-- CreateIndex
CREATE INDEX "Message_channel_idx" ON "Message"("channel");

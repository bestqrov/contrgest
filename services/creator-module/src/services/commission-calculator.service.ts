import { prisma } from '@field-ops/db';
import { createLogger } from '@field-ops/shared';

const logger = createLogger('creator-module:commission-calculator');

class CommissionCalculator {
  private running: Promise<void> | null = null;

  // The schedule and the manual trigger share one run, so a month is never calculated twice
  calculateCurrentMonth(): Promise<void> {
    this.running ??= this.calculate().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  private async calculate(): Promise<void> {
    const now = new Date();
    const period = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    logger.info('Calculating commissions', { period });

    const creators = await prisma.creator.findMany({ where: { status: 'ACTIVE' } });

    for (const creator of creators) {
      // Skip if commission already calculated for this period
      const existing = await prisma.commission.findFirst({
        where: { creatorId: creator.id, period },
      });
      if (existing) continue;

      // Every approved submission that no commission covers yet. Content approved after
      // this month's calculation is picked up by the next one.
      const approvedSubmissions = await prisma.contentSubmission.findMany({
        where: {
          creatorId: creator.id,
          status: 'APPROVED',
          reviewedAt: { lte: now },
          commissions: { none: {} },
        },
        select: { id: true, viewCount: true, likeCount: true, shareCount: true },
      });

      if (approvedSubmissions.length === 0) continue;

      // Base commission: rate per approved submission
      const rate = Number(creator.commissionRate);
      const baseAmountPerContent = 500; // MAD base — adjust per business rules
      const baseAmount = approvedSubmissions.length * baseAmountPerContent;

      // Engagement bonus: 10 MAD per 1000 views
      let bonusAmount = 0;
      for (const s of approvedSubmissions) {
        if (s.viewCount) {
          bonusAmount += Math.floor(Number(s.viewCount) / 1000) * 10;
        }
      }

      const totalAmount = baseAmount * (rate / 100) + bonusAmount;

      const createCommission = prisma.commission.create({
        data: {
          creatorId: creator.id,
          period,
          baseAmount: baseAmount.toString(),
          bonusAmount: bonusAmount.toString(),
          totalAmount: totalAmount.toString(),
          currency: 'MAD',
          lines: {
            create: approvedSubmissions.map((s) => ({
              contentSubmissionId: s.id,
              description: `Approved content commission`,
              amount: ((baseAmountPerContent * rate) / 100).toString(),
              metric: 'views',
              metricValue: s.viewCount ?? 0n,
            })),
          },
        },
      });

      const addEarnings = prisma.creator.update({
        where: { id: creator.id },
        data: { totalEarnings: { increment: totalAmount } },
      });

      await prisma.$transaction([createCommission, addEarnings]);

      logger.info('Commission calculated', {
        creatorId: creator.id,
        period,
        total: totalAmount,
        submissions: approvedSubmissions.length,
      });
    }
  }
}

// Add approvedAt to schema by extending update timestamps
declare module '@field-ops/db' {
  // We use reviewedAt as proxy for approvedAt
}

export const commissionCalculator = new CommissionCalculator();

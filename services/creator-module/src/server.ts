import express from 'express';
import helmet from 'helmet';
import { createLogger, isInternalRequest } from '@field-ops/shared';
import { creatorRouter } from './routes/creator.routes';
import { commissionRouter } from './routes/commission.routes';
import { statsRouter } from './routes/stats.routes';
import { commissionCalculator } from './services/commission-calculator.service';

const logger = createLogger('creator-module');
const app = express();
const PORT = parseInt(process.env.PORT ?? '4007', 10);

app.use(helmet());
app.use(express.json());

app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'creator-module' }));

// No public routes here: only our own services may call this module
app.use((req, res, next) => {
  if (!isInternalRequest(req)) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  next();
});

app.use('/creators', creatorRouter);
app.use('/commissions', commissionRouter);
app.use('/stats', statsRouter);

// Schedule commission calculation on the configured day of month
const CALC_DAY = parseInt(process.env.CREATOR_COMMISSION_CALCULATION_DAY ?? '28', 10);
function runCommissionsIfDue(): void {
  // ">=" so a service that was down on the exact day still pays the month
  if (new Date().getDate() >= CALC_DAY) {
    commissionCalculator.calculateCurrentMonth().catch((e) =>
      logger.error('Commission calculation failed', { error: e.message }),
    );
  }
}
setInterval(runCommissionsIfDue, 60 * 60 * 1000);

app.listen(PORT, '0.0.0.0', () => {
  logger.info('Creator Module started', { port: PORT });
  runCommissionsIfDue();
});

process.on('SIGTERM', () => process.exit(0));

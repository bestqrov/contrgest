import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma, ContractType } from '@field-ops/db';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import { AppError } from '../middleware/error.middleware';
import { parsePagination, buildMeta, ERROR_CODES } from '@field-ops/shared';

export const contractRouter: Router = Router();
contractRouter.use(authenticate, requireRole('ADMIN'));

const getParam = (value: string | string[] | undefined): string | undefined =>
  Array.isArray(value) ? value[0] : value;

const createContractSchema = z.object({
  contractNumber: z.string().min(1),
  employeeId: z.string(),
  type: z.nativeEnum(ContractType),
  startDate: z.string().datetime(),
  endDate: z.string().datetime().optional(),
  salary: z.number().positive().max(99_999_999),
  currency: z.string().default('MAD'),
  terms: z.string().optional(),
  fileUrl: z.string().url().optional(),
}).refine((c) => !c.endDate || new Date(c.endDate) > new Date(c.startDate), {
  message: 'End date must be after the start date',
  path: ['endDate'],
});

contractRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { skip, take, page, limit } = parsePagination(req.query);
    const search = getParam(req.query.search as string | string[] | undefined);
    const where = {
      ...(req.query.employeeId ? { employeeId: req.query.employeeId as string } : {}),
      ...(search ? {
        OR: [
          { contractNumber: { contains: search, mode: 'insensitive' as const } },
          { employee: { firstName: { contains: search, mode: 'insensitive' as const } } },
          { employee: { lastName: { contains: search, mode: 'insensitive' as const } } },
        ],
      } : {}),
    };

    const [contracts, total] = await Promise.all([
      prisma.contract.findMany({
        where,
        skip,
        take,
        orderBy: { startDate: 'desc' },
        include: { employee: { select: { id: true, firstName: true, lastName: true } } },
      }),
      prisma.contract.count({ where }),
    ]);

    res.json({ success: true, data: contracts, meta: buildMeta(total, page, limit) });
  } catch (err) {
    next(err);
  }
});

contractRouter.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = createContractSchema.parse(req.body);

    const existing = await prisma.contract.findUnique({ where: { contractNumber: body.contractNumber } });
    if (existing) throw new AppError(409, ERROR_CODES.ALREADY_EXISTS, 'Contract number already exists');

    const contract = await prisma.contract.create({
      data: {
        ...body,
        startDate: new Date(body.startDate),
        endDate: body.endDate ? new Date(body.endDate) : undefined,
      },
    });

    res.status(201).json({ success: true, data: contract });
  } catch (err) {
    next(err);
  }
});

contractRouter.patch('/:id/sign', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const contractId = getParam(req.params.id as string | string[] | undefined);
    const contract = await prisma.contract.findUnique({ where: { id: contractId } });
    if (!contract) throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Contract not found');
    if (contract.isSigned) throw new AppError(409, ERROR_CODES.CONFLICT, 'Contract is already signed');

    const updated = await prisma.contract.update({
      where: { id: contractId },
      data: { isSigned: true, signedAt: new Date() },
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

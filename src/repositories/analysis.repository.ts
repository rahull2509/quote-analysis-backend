// -------------------------------------------------
// AnalysisRepository — Prisma implementation.
// -------------------------------------------------

import { PrismaClient, AnalysisResult } from '@prisma/client';
import { IAnalysisRepository } from '../interfaces';
import { logger } from '../config/logger';
import { getRequestId } from '../middleware/request-id.middleware';

export class AnalysisRepository implements IAnalysisRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(data: {
    quoteId: string;
    risk: string;
    confidence: number;
    missingItems: string[];
  }): Promise<AnalysisResult> {
    logger.debug('AnalysisRepository.create', {
      requestId: getRequestId(),
      data,
    });

    return this.prisma.analysisResult.create({
      data: {
        quoteId: data.quoteId,
        risk: data.risk,
        confidence: data.confidence,
        missingItems: JSON.stringify(data.missingItems),
      },
    });
  }

  async findByQuoteId(quoteId: string): Promise<AnalysisResult[]> {
    logger.debug('AnalysisRepository.findByQuoteId', {
      requestId: getRequestId(),
      quoteId,
    });

    return this.prisma.analysisResult.findMany({
      where: { quoteId },
      orderBy: { analyzedAt: 'desc' },
    });
  }
}

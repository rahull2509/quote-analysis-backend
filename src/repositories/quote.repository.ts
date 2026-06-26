// -------------------------------------------------
// QuoteRepository — Prisma implementation.
// Implements IQuoteRepository for dependency injection.
//
// All database access for QuoteRequest goes through here.
// The service layer never touches Prisma directly.
// -------------------------------------------------

import { PrismaClient, QuoteRequest, AnalysisResult } from '@prisma/client';
import { IQuoteRepository } from '../interfaces';
import { SearchParams } from '../types';
import { logger } from '../config/logger';
import { getRequestId } from '../middleware/request-id.middleware';

export class QuoteRepository implements IQuoteRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findAll(
    params: SearchParams,
  ): Promise<{ data: (QuoteRequest & { analyses: AnalysisResult[] })[]; total: number }> {
    const { page, limit, search, status, sortBy = 'createdAt', sortOrder = 'desc' } = params;
    const skip = (page - 1) * limit;

    // Build where clause dynamically
    const where: Record<string, unknown> = {};

    if (status) {
      where.status = status;
    }

    if (search) {
      where.OR = [
        { customer: { contains: search } },
        { project: { contains: search } },
      ];
    }

    logger.debug('QuoteRepository.findAll', {
      requestId: getRequestId(),
      params: { page, limit, search, status, sortBy, sortOrder },
    });

    const [data, total] = await Promise.all([
      this.prisma.quoteRequest.findMany({
        where,
        include: { analyses: true },
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      this.prisma.quoteRequest.count({ where }),
    ]);

    return { data, total };
  }

  async findById(id: string): Promise<(QuoteRequest & { analyses: AnalysisResult[] }) | null> {
    logger.debug('QuoteRepository.findById', {
      requestId: getRequestId(),
      id,
    });

    return this.prisma.quoteRequest.findUnique({
      where: { id },
      include: { analyses: true },
    });
  }

  async create(data: {
    customer: string;
    project: string;
    estimatedValue: number;
  }): Promise<QuoteRequest> {
    logger.debug('QuoteRepository.create', {
      requestId: getRequestId(),
      data,
    });

    return this.prisma.quoteRequest.create({
      data: {
        customer: data.customer,
        project: data.project,
        estimatedValue: data.estimatedValue,
        status: 'DRAFT',
      },
    });
  }

  async updateStatus(id: string, status: string): Promise<QuoteRequest> {
    logger.debug('QuoteRepository.updateStatus', {
      requestId: getRequestId(),
      id,
      status,
    });

    return this.prisma.quoteRequest.update({
      where: { id },
      data: { status },
    });
  }

  async exists(id: string): Promise<boolean> {
    const count = await this.prisma.quoteRequest.count({
      where: { id },
    });
    return count > 0;
  }
}

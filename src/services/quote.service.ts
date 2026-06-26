// -------------------------------------------------
// QuoteService — business logic layer.
//
// Orchestrates between repositories and the FastAPI service.
// Enforces business rules (status transitions, duplicate analysis checks).
// Never touches HTTP concepts (req, res, status codes).
// -------------------------------------------------

import { IQuoteRepository, IAnalysisRepository, IFastApiService } from '../interfaces';
import {
  QuoteResponseDto,
  AnalysisResponseDto,
  CreateQuoteDto,
  QuoteStatus,
  SearchParams,
} from '../types';
import { NotFoundError, ConflictError } from '../utils/errors';
import { ERROR_MESSAGES } from '../constants';
import { logger } from '../config/logger';
import { getRequestId } from '../middleware/request-id.middleware';

export class QuoteService {
  constructor(
    private readonly quoteRepo: IQuoteRepository,
    private readonly analysisRepo: IAnalysisRepository,
    private readonly fastApiService: IFastApiService,
  ) {}

  async listQuotes(
    params: SearchParams,
  ): Promise<{ data: QuoteResponseDto[]; total: number }> {
    const requestId = getRequestId();
    logger.info('Listing quotes', { requestId, params });

    const result = await this.quoteRepo.findAll(params);

    return {
      data: result.data.map((q) => this.mapToQuoteResponse(q)),
      total: result.total,
    };
  }

  async getQuoteById(id: string): Promise<QuoteResponseDto> {
    const requestId = getRequestId();
    logger.info('Fetching quote', { requestId, id });

    const quote = await this.quoteRepo.findById(id);

    if (!quote) {
      throw new NotFoundError(ERROR_MESSAGES.QUOTE_NOT_FOUND);
    }

    return this.mapToQuoteResponse(quote);
  }

  async createQuote(dto: CreateQuoteDto): Promise<QuoteResponseDto> {
    const requestId = getRequestId();
    logger.info('Creating quote', { requestId, dto });

    const quote = await this.quoteRepo.create({
      customer: dto.customer,
      project: dto.project,
      estimatedValue: dto.estimatedValue,
    });

    logger.info('Quote created', { requestId, quoteId: quote.id });

    return this.mapToQuoteResponse({ ...quote, analyses: [] });
  }

  async updateQuoteStatus(id: string, status: QuoteStatus): Promise<QuoteResponseDto> {
    const requestId = getRequestId();
    logger.info('Updating quote status', { requestId, id, status });

    // Verify quote exists
    const existing = await this.quoteRepo.findById(id);
    if (!existing) {
      throw new NotFoundError(ERROR_MESSAGES.QUOTE_NOT_FOUND);
    }

    // Validate status transition
    this.validateStatusTransition(existing.status as QuoteStatus, status);

    const updated = await this.quoteRepo.updateStatus(id, status);

    logger.info('Quote status updated', {
      requestId,
      quoteId: id,
      from: existing.status,
      to: status,
    });

    return this.mapToQuoteResponse({ ...updated, analyses: existing.analyses });
  }

  async analyzeQuote(id: string): Promise<AnalysisResponseDto> {
    const requestId = getRequestId();
    logger.info('Analyzing quote', { requestId, id });

    // Verify quote exists
    const quote = await this.quoteRepo.findById(id);
    if (!quote) {
      throw new NotFoundError(ERROR_MESSAGES.QUOTE_NOT_FOUND);
    }

    // Call FastAPI analysis service
    const analysisResult = await this.fastApiService.analyzeQuote(id);

    // Persist analysis result
    const saved = await this.analysisRepo.create({
      quoteId: id,
      risk: analysisResult.risk,
      confidence: analysisResult.confidence,
      missingItems: analysisResult.missing_items,
    });

    logger.info('Quote analysis completed and saved', {
      requestId,
      quoteId: id,
      analysisId: saved.id,
      risk: analysisResult.risk,
      confidence: analysisResult.confidence,
    });

    return this.mapToAnalysisResponse(saved);
  }

  // ---- Private helpers ----

  private validateStatusTransition(current: QuoteStatus, next: QuoteStatus): void {
    // Define valid transitions
    const validTransitions: Record<QuoteStatus, QuoteStatus[]> = {
      [QuoteStatus.DRAFT]: [QuoteStatus.SUBMITTED, QuoteStatus.CANCELLED],
      [QuoteStatus.SUBMITTED]: [QuoteStatus.UNDER_REVIEW, QuoteStatus.CANCELLED],
      [QuoteStatus.UNDER_REVIEW]: [QuoteStatus.APPROVED, QuoteStatus.REJECTED, QuoteStatus.CANCELLED],
      [QuoteStatus.APPROVED]: [],
      [QuoteStatus.REJECTED]: [QuoteStatus.DRAFT],
      [QuoteStatus.CANCELLED]: [],
    };

    const allowed = validTransitions[current] || [];
    if (!allowed.includes(next)) {
      throw new ConflictError(
        `${ERROR_MESSAGES.QUOTE_INVALID_STATUS_TRANSITION}: ${current} → ${next}. Allowed: ${allowed.join(', ') || 'none'}`,
      );
    }
  }

  private mapToQuoteResponse(
    quote: {
      id: string;
      customer: string;
      project: string;
      status: string;
      estimatedValue: number;
      createdAt: Date;
      updatedAt: Date;
      analyses?: { id: string; quoteId: string; risk: string; confidence: number; missingItems: string; analyzedAt: Date }[];
    },
  ): QuoteResponseDto {
    return {
      id: quote.id,
      customer: quote.customer,
      project: quote.project,
      status: quote.status as QuoteStatus,
      estimatedValue: quote.estimatedValue,
      createdAt: quote.createdAt.toISOString(),
      updatedAt: quote.updatedAt.toISOString(),
      analyses: quote.analyses?.map((a) => this.mapToAnalysisResponse(a)),
    };
  }

  private mapToAnalysisResponse(
    analysis: { id: string; quoteId: string; risk: string; confidence: number; missingItems: string; analyzedAt: Date },
  ): AnalysisResponseDto {
    let missingItems: string[] = [];
    try {
      missingItems = JSON.parse(analysis.missingItems);
    } catch {
      missingItems = [];
    }

    return {
      id: analysis.id,
      quoteId: analysis.quoteId,
      risk: analysis.risk,
      confidence: analysis.confidence,
      missingItems,
      analyzedAt: analysis.analyzedAt.toISOString(),
    };
  }
}

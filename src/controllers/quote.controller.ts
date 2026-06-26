// -------------------------------------------------
// QuoteController — thin HTTP layer.
//
// Responsibilities:
// 1. Extract data from the request
// 2. Call the appropriate service method
// 3. Format and send the response
//
// Zero business logic lives here.
// -------------------------------------------------

import { Request, Response } from 'express';
import { QuoteService } from '../services/quote.service';
import { HTTP_STATUS } from '../constants';
import { buildSuccessResponse, buildPaginatedResponse, buildPaginationMeta } from '../utils/response';
import { QuoteResponseDto, AnalysisResponseDto } from '../types';

export class QuoteController {
  constructor(private readonly quoteService: QuoteService) {}

  /**
   * GET /quotes
   * List quotes with pagination, search, and filtering.
   */
  listQuotes = async (req: Request, res: Response): Promise<void> => {
    const { page, limit, search, status, sortBy, sortOrder } = req.query as unknown as {
      page: number;
      limit: number;
      search?: string;
      status?: string;
      sortBy: string;
      sortOrder: 'asc' | 'desc';
    };

    const result = await this.quoteService.listQuotes({
      page,
      limit,
      search,
      status,
      sortBy,
      sortOrder,
    });

    const pagination = buildPaginationMeta(result.total, page, limit);
    const response = buildPaginatedResponse<QuoteResponseDto>(result.data, pagination, 'Quotes retrieved successfully');
    response.requestId = req.requestId;

    res.status(HTTP_STATUS.OK).json(response);
  };

  /**
   * GET /quotes/:id
   * Get a single quote by ID.
   */
  getQuoteById = async (req: Request, res: Response): Promise<void> => {
    const id = req.params.id as string;

    const quote = await this.quoteService.getQuoteById(id);

    const response = buildSuccessResponse<QuoteResponseDto>(quote, 'Quote retrieved successfully');
    response.requestId = req.requestId;

    res.status(HTTP_STATUS.OK).json(response);
  };

  /**
   * POST /quotes
   * Create a new quote.
   */
  createQuote = async (req: Request, res: Response): Promise<void> => {
    const { customer, project, estimatedValue } = req.body;

    const quote = await this.quoteService.createQuote({
      customer,
      project,
      estimatedValue,
    });

    const response = buildSuccessResponse<QuoteResponseDto>(quote, 'Quote created successfully');
    response.requestId = req.requestId;

    res.status(HTTP_STATUS.CREATED).json(response);
  };

  /**
   * POST /quotes/:id/analyze
   * Trigger analysis for a quote via FastAPI.
   */
  analyzeQuote = async (req: Request, res: Response): Promise<void> => {
    const id = req.params.id as string;

    const analysis = await this.quoteService.analyzeQuote(id);

    const response = buildSuccessResponse<AnalysisResponseDto>(analysis, 'Quote analysis completed successfully');
    response.requestId = req.requestId;

    res.status(HTTP_STATUS.CREATED).json(response);
  };

  /**
   * PATCH /quotes/:id/status
   * Update quote status.
   */
  updateQuoteStatus = async (req: Request, res: Response): Promise<void> => {
    const id = req.params.id as string;
    const { status } = req.body;

    const quote = await this.quoteService.updateQuoteStatus(id, status);

    const response = buildSuccessResponse<QuoteResponseDto>(quote, 'Quote status updated successfully');
    response.requestId = req.requestId;

    res.status(HTTP_STATUS.OK).json(response);
  };
}

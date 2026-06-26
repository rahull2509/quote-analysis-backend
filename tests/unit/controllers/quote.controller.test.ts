// -------------------------------------------------
// QuoteController unit tests.
//
// Tests the HTTP layer in isolation — mocks the service layer,
// verifies correct status codes, response shapes, and requestId injection.
// -------------------------------------------------

import { Request, Response } from 'express';
import { QuoteController } from '../../../src/controllers/quote.controller';
import { QuoteService } from '../../../src/services/quote.service';
import { QuoteStatus } from '../../../src/types';

jest.mock('../../../src/config/logger', () => ({
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  },
}));

jest.mock('../../../src/middleware/request-id.middleware', () => ({
  getRequestId: jest.fn().mockReturnValue('test-request-id'),
}));

describe('QuoteController', () => {
  let controller: QuoteController;
  let mockService: jest.Mocked<QuoteService>;
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;

  const mockQuoteResponse = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    customer: 'Acme Corp',
    project: 'Cloud Migration',
    status: QuoteStatus.DRAFT,
    estimatedValue: 150000,
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    analyses: [],
  };

  beforeEach(() => {
    mockService = {
      listQuotes: jest.fn(),
      getQuoteById: jest.fn(),
      createQuote: jest.fn(),
      updateQuoteStatus: jest.fn(),
      analyzeQuote: jest.fn(),
    } as unknown as jest.Mocked<QuoteService>;

    controller = new QuoteController(mockService);

    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };

    mockReq = {
      requestId: 'test-request-id',
      params: {},
      body: {},
      query: {},
    };
  });

  // ---- listQuotes ----
  describe('listQuotes', () => {
    it('should return 200 with paginated quotes', async () => {
      mockReq.query = { page: 1, limit: 10, sortBy: 'createdAt', sortOrder: 'desc' } as unknown as Request['query'];
      mockService.listQuotes.mockResolvedValue({
        data: [mockQuoteResponse],
        total: 1,
      });

      await controller.listQuotes(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: [mockQuoteResponse],
          pagination: expect.objectContaining({
            page: 1,
            limit: 10,
            total: 1,
          }),
        }),
      );
    });
  });

  // ---- getQuoteById ----
  describe('getQuoteById', () => {
    it('should return 200 with a quote', async () => {
      mockReq.params = { id: mockQuoteResponse.id };
      mockService.getQuoteById.mockResolvedValue(mockQuoteResponse);

      await controller.getQuoteById(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: mockQuoteResponse,
          message: 'Quote retrieved successfully',
        }),
      );
    });
  });

  // ---- createQuote ----
  describe('createQuote', () => {
    it('should return 201 with created quote', async () => {
      mockReq.body = {
        customer: 'Acme Corp',
        project: 'Cloud Migration',
        estimatedValue: 150000,
      };
      mockService.createQuote.mockResolvedValue(mockQuoteResponse);

      await controller.createQuote(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(201);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: mockQuoteResponse,
          message: 'Quote created successfully',
        }),
      );
    });
  });

  // ---- analyzeQuote ----
  describe('analyzeQuote', () => {
    it('should return 201 with analysis result', async () => {
      mockReq.params = { id: mockQuoteResponse.id };
      const mockAnalysis = {
        id: 'analysis-id',
        quoteId: mockQuoteResponse.id,
        risk: 'Medium',
        confidence: 91,
        missingItems: [] as string[],
        analyzedAt: '2025-01-02T00:00:00.000Z',
      };
      mockService.analyzeQuote.mockResolvedValue(mockAnalysis);

      await controller.analyzeQuote(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(201);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: mockAnalysis,
        }),
      );
    });
  });

  // ---- updateQuoteStatus ----
  describe('updateQuoteStatus', () => {
    it('should return 200 with updated quote', async () => {
      mockReq.params = { id: mockQuoteResponse.id };
      mockReq.body = { status: QuoteStatus.SUBMITTED };
      const updatedQuote = { ...mockQuoteResponse, status: QuoteStatus.SUBMITTED };
      mockService.updateQuoteStatus.mockResolvedValue(updatedQuote);

      await controller.updateQuoteStatus(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({ status: QuoteStatus.SUBMITTED }),
        }),
      );
    });
  });

  // ---- requestId injection ----
  describe('requestId', () => {
    it('should include requestId in every response', async () => {
      mockReq.params = { id: mockQuoteResponse.id };
      mockService.getQuoteById.mockResolvedValue(mockQuoteResponse);

      await controller.getQuoteById(mockReq as Request, mockRes as Response);

      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          requestId: 'test-request-id',
        }),
      );
    });
  });
});

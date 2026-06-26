// -------------------------------------------------
// QuoteService unit tests.
//
// All dependencies (repositories, FastAPI service) are mocked.
// Tests verify business logic in isolation:
// - Listing, getting, creating quotes
// - Status transition validation
// - Analysis flow
// -------------------------------------------------

import { QuoteService } from '../../../src/services/quote.service';
import { IQuoteRepository, IAnalysisRepository, IFastApiService } from '../../../src/interfaces';
import { QuoteStatus } from '../../../src/types';
import { NotFoundError, ConflictError } from '../../../src/utils/errors';

// ---- Mock the middleware module to avoid AsyncLocalStorage issues in tests ----
jest.mock('../../../src/middleware/request-id.middleware', () => ({
  getRequestId: jest.fn().mockReturnValue('test-request-id'),
}));

jest.mock('../../../src/config/logger', () => ({
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  },
}));

describe('QuoteService', () => {
  let quoteService: QuoteService;
  let mockQuoteRepo: jest.Mocked<IQuoteRepository>;
  let mockAnalysisRepo: jest.Mocked<IAnalysisRepository>;
  let mockFastApiService: jest.Mocked<IFastApiService>;

  const mockQuote = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    customer: 'Acme Corp',
    project: 'Cloud Migration',
    status: 'DRAFT',
    estimatedValue: 150000,
    createdAt: new Date('2025-01-01'),
    updatedAt: new Date('2025-01-01'),
    analyses: [],
  };

  const mockAnalysis = {
    id: '660e8400-e29b-41d4-a716-446655440000',
    quoteId: '550e8400-e29b-41d4-a716-446655440000',
    risk: 'Medium',
    confidence: 91,
    missingItems: '[]',
    analyzedAt: new Date('2025-01-02'),
  };

  beforeEach(() => {
    mockQuoteRepo = {
      findAll: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      updateStatus: jest.fn(),
      exists: jest.fn(),
    };

    mockAnalysisRepo = {
      create: jest.fn(),
      findByQuoteId: jest.fn(),
    };

    mockFastApiService = {
      analyzeQuote: jest.fn(),
    };

    quoteService = new QuoteService(mockQuoteRepo, mockAnalysisRepo, mockFastApiService);
  });

  // ---- listQuotes ----
  describe('listQuotes', () => {
    it('should return paginated quotes', async () => {
      mockQuoteRepo.findAll.mockResolvedValue({
        data: [mockQuote],
        total: 1,
      });

      const result = await quoteService.listQuotes({
        page: 1,
        limit: 10,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      });

      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(result.data[0].id).toBe(mockQuote.id);
      expect(result.data[0].customer).toBe('Acme Corp');
      expect(mockQuoteRepo.findAll).toHaveBeenCalledTimes(1);
    });

    it('should pass search and filter params to repository', async () => {
      mockQuoteRepo.findAll.mockResolvedValue({ data: [], total: 0 });

      await quoteService.listQuotes({
        page: 1,
        limit: 10,
        search: 'Acme',
        status: 'DRAFT',
        sortBy: 'createdAt',
        sortOrder: 'desc',
      });

      expect(mockQuoteRepo.findAll).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        search: 'Acme',
        status: 'DRAFT',
        sortBy: 'createdAt',
        sortOrder: 'desc',
      });
    });
  });

  // ---- getQuoteById ----
  describe('getQuoteById', () => {
    it('should return a quote when found', async () => {
      mockQuoteRepo.findById.mockResolvedValue(mockQuote);

      const result = await quoteService.getQuoteById(mockQuote.id);

      expect(result.id).toBe(mockQuote.id);
      expect(result.customer).toBe('Acme Corp');
      expect(result.status).toBe(QuoteStatus.DRAFT);
    });

    it('should throw NotFoundError when quote does not exist', async () => {
      mockQuoteRepo.findById.mockResolvedValue(null);

      await expect(quoteService.getQuoteById('nonexistent-id')).rejects.toThrow(NotFoundError);
    });
  });

  // ---- createQuote ----
  describe('createQuote', () => {
    it('should create a quote with DRAFT status', async () => {
      const createData = {
        customer: 'Acme Corp',
        project: 'Cloud Migration',
        estimatedValue: 150000,
      };

      mockQuoteRepo.create.mockResolvedValue(mockQuote);

      const result = await quoteService.createQuote(createData);

      expect(result.customer).toBe('Acme Corp');
      expect(mockQuoteRepo.create).toHaveBeenCalledWith(createData);
    });
  });

  // ---- updateQuoteStatus ----
  describe('updateQuoteStatus', () => {
    it('should update status for valid transition (DRAFT → SUBMITTED)', async () => {
      mockQuoteRepo.findById.mockResolvedValue(mockQuote);
      mockQuoteRepo.updateStatus.mockResolvedValue({
        ...mockQuote,
        status: 'SUBMITTED',
      });

      const result = await quoteService.updateQuoteStatus(mockQuote.id, QuoteStatus.SUBMITTED);

      expect(result.status).toBe(QuoteStatus.SUBMITTED);
      expect(mockQuoteRepo.updateStatus).toHaveBeenCalledWith(mockQuote.id, QuoteStatus.SUBMITTED);
    });

    it('should throw NotFoundError for non-existent quote', async () => {
      mockQuoteRepo.findById.mockResolvedValue(null);

      await expect(
        quoteService.updateQuoteStatus('nonexistent-id', QuoteStatus.SUBMITTED),
      ).rejects.toThrow(NotFoundError);
    });

    it('should throw ConflictError for invalid transition (DRAFT → APPROVED)', async () => {
      mockQuoteRepo.findById.mockResolvedValue(mockQuote);

      await expect(
        quoteService.updateQuoteStatus(mockQuote.id, QuoteStatus.APPROVED),
      ).rejects.toThrow(ConflictError);
    });

    it('should throw ConflictError for terminal state (APPROVED → any)', async () => {
      const approvedQuote = { ...mockQuote, status: 'APPROVED' };
      mockQuoteRepo.findById.mockResolvedValue(approvedQuote);

      await expect(
        quoteService.updateQuoteStatus(mockQuote.id, QuoteStatus.DRAFT),
      ).rejects.toThrow(ConflictError);
    });

    it('should allow REJECTED → DRAFT transition', async () => {
      const rejectedQuote = { ...mockQuote, status: 'REJECTED' };
      mockQuoteRepo.findById.mockResolvedValue(rejectedQuote);
      mockQuoteRepo.updateStatus.mockResolvedValue({ ...mockQuote, status: 'DRAFT' });

      const result = await quoteService.updateQuoteStatus(mockQuote.id, QuoteStatus.DRAFT);

      expect(result.status).toBe(QuoteStatus.DRAFT);
    });
  });

  // ---- analyzeQuote ----
  describe('analyzeQuote', () => {
    it('should analyze a quote and persist the result', async () => {
      mockQuoteRepo.findById.mockResolvedValue(mockQuote);
      mockFastApiService.analyzeQuote.mockResolvedValue({
        risk: 'Medium',
        confidence: 91,
        missing_items: [],
      });
      mockAnalysisRepo.create.mockResolvedValue(mockAnalysis);

      const result = await quoteService.analyzeQuote(mockQuote.id);

      expect(result.risk).toBe('Medium');
      expect(result.confidence).toBe(91);
      expect(result.missingItems).toEqual([]);
      expect(mockFastApiService.analyzeQuote).toHaveBeenCalledWith(mockQuote.id);
      expect(mockAnalysisRepo.create).toHaveBeenCalledWith({
        quoteId: mockQuote.id,
        risk: 'Medium',
        confidence: 91,
        missingItems: [],
      });
    });

    it('should throw NotFoundError if quote does not exist', async () => {
      mockQuoteRepo.findById.mockResolvedValue(null);

      await expect(quoteService.analyzeQuote('nonexistent-id')).rejects.toThrow(NotFoundError);
      expect(mockFastApiService.analyzeQuote).not.toHaveBeenCalled();
    });

    it('should propagate FastAPI service errors', async () => {
      mockQuoteRepo.findById.mockResolvedValue(mockQuote);
      mockFastApiService.analyzeQuote.mockRejectedValue(new Error('Service unavailable'));

      await expect(quoteService.analyzeQuote(mockQuote.id)).rejects.toThrow('Service unavailable');
    });
  });
});

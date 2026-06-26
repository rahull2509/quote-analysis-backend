// -------------------------------------------------
// OpenAPI 3.0 Swagger specification.
// Complete documentation for all 5 Quote API endpoints.
// -------------------------------------------------

export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Quote Analysis Backend API',
    description:
      'Production-grade Quote Analysis Backend with Clean Architecture, FastAPI integration, and comprehensive error handling.',
    version: '1.0.0',
    contact: {
      name: 'API Support',
    },
    license: {
      name: 'MIT',
    },
  },
  servers: [
    {
      url: '/api/v1',
      description: 'API v1',
    },
  ],
  tags: [
    {
      name: 'Quotes',
      description: 'Quote management operations',
    },
    {
      name: 'Analysis',
      description: 'Quote analysis operations',
    },
  ],
  paths: {
    '/quotes': {
      get: {
        tags: ['Quotes'],
        summary: 'List all quotes',
        description: 'Retrieve a paginated list of quotes with optional search and filtering.',
        operationId: 'listQuotes',
        parameters: [
          {
            name: 'page',
            in: 'query',
            description: 'Page number (1-indexed)',
            schema: { type: 'integer', default: 1, minimum: 1 },
          },
          {
            name: 'limit',
            in: 'query',
            description: 'Number of items per page',
            schema: { type: 'integer', default: 10, minimum: 1, maximum: 100 },
          },
          {
            name: 'search',
            in: 'query',
            description: 'Search term (matches customer and project)',
            schema: { type: 'string' },
          },
          {
            name: 'status',
            in: 'query',
            description: 'Filter by status',
            schema: {
              type: 'string',
              enum: ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'CANCELLED'],
            },
          },
          {
            name: 'sortBy',
            in: 'query',
            description: 'Sort field',
            schema: {
              type: 'string',
              enum: ['createdAt', 'estimatedValue', 'customer', 'project'],
              default: 'createdAt',
            },
          },
          {
            name: 'sortOrder',
            in: 'query',
            description: 'Sort direction',
            schema: { type: 'string', enum: ['asc', 'desc'], default: 'desc' },
          },
        ],
        responses: {
          '200': {
            description: 'Quotes retrieved successfully',
            headers: {
              'X-Request-Id': {
                description: 'Unique request identifier',
                schema: { type: 'string', format: 'uuid' },
              },
            },
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/PaginatedQuoteResponse' },
              },
            },
          },
          '422': { $ref: '#/components/responses/ValidationError' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
      post: {
        tags: ['Quotes'],
        summary: 'Create a new quote',
        description: 'Create a new quote request with customer, project, and estimated value.',
        operationId: 'createQuote',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CreateQuoteRequest' },
              example: {
                customer: 'Acme Corporation',
                project: 'Cloud Migration Phase 2',
                estimatedValue: 150000,
              },
            },
          },
        },
        responses: {
          '201': {
            description: 'Quote created successfully',
            headers: {
              'X-Request-Id': {
                description: 'Unique request identifier',
                schema: { type: 'string', format: 'uuid' },
              },
            },
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/QuoteResponse' },
              },
            },
          },
          '422': { $ref: '#/components/responses/ValidationError' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/quotes/{id}': {
      get: {
        tags: ['Quotes'],
        summary: 'Get quote by ID',
        description: 'Retrieve a single quote with its analysis results.',
        operationId: 'getQuoteById',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            description: 'Quote UUID',
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': {
            description: 'Quote retrieved successfully',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/QuoteResponse' },
              },
            },
          },
          '404': { $ref: '#/components/responses/NotFoundError' },
          '422': { $ref: '#/components/responses/ValidationError' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/quotes/{id}/analyze': {
      post: {
        tags: ['Analysis'],
        summary: 'Analyze a quote',
        description:
          'Trigger analysis of a quote via the FastAPI analysis service. Retries up to 3 times with exponential backoff.',
        operationId: 'analyzeQuote',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            description: 'Quote UUID',
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '201': {
            description: 'Analysis completed successfully',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/AnalysisResponse' },
              },
            },
          },
          '404': { $ref: '#/components/responses/NotFoundError' },
          '503': { $ref: '#/components/responses/ServiceUnavailableError' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/quotes/{id}/status': {
      patch: {
        tags: ['Quotes'],
        summary: 'Update quote status',
        description: 'Update the status of a quote. Enforces valid status transitions.',
        operationId: 'updateQuoteStatus',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            description: 'Quote UUID',
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/UpdateStatusRequest' },
              example: { status: 'SUBMITTED' },
            },
          },
        },
        responses: {
          '200': {
            description: 'Status updated successfully',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/QuoteResponse' },
              },
            },
          },
          '404': { $ref: '#/components/responses/NotFoundError' },
          '409': { $ref: '#/components/responses/ConflictError' },
          '422': { $ref: '#/components/responses/ValidationError' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
  },
  components: {
    schemas: {
      CreateQuoteRequest: {
        type: 'object',
        required: ['customer', 'project', 'estimatedValue'],
        properties: {
          customer: {
            type: 'string',
            minLength: 1,
            maxLength: 255,
            description: 'Customer name',
          },
          project: {
            type: 'string',
            minLength: 1,
            maxLength: 255,
            description: 'Project name',
          },
          estimatedValue: {
            type: 'number',
            exclusiveMinimum: 0,
            description: 'Estimated project value (must be > 0)',
          },
        },
      },
      UpdateStatusRequest: {
        type: 'object',
        required: ['status'],
        properties: {
          status: {
            type: 'string',
            enum: ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'CANCELLED'],
            description: 'New quote status',
          },
        },
      },
      QuoteData: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          customer: { type: 'string' },
          project: { type: 'string' },
          status: {
            type: 'string',
            enum: ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'CANCELLED'],
          },
          estimatedValue: { type: 'number' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
          analyses: {
            type: 'array',
            items: { $ref: '#/components/schemas/AnalysisData' },
          },
        },
      },
      AnalysisData: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          quoteId: { type: 'string', format: 'uuid' },
          risk: { type: 'string' },
          confidence: { type: 'number' },
          missingItems: {
            type: 'array',
            items: { type: 'string' },
          },
          analyzedAt: { type: 'string', format: 'date-time' },
        },
      },
      PaginationMeta: {
        type: 'object',
        properties: {
          page: { type: 'integer' },
          limit: { type: 'integer' },
          total: { type: 'integer' },
          totalPages: { type: 'integer' },
          hasNext: { type: 'boolean' },
          hasPrev: { type: 'boolean' },
        },
      },
      QuoteResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          data: { $ref: '#/components/schemas/QuoteData' },
          message: { type: 'string' },
          requestId: { type: 'string', format: 'uuid' },
          timestamp: { type: 'string', format: 'date-time' },
        },
      },
      PaginatedQuoteResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          data: {
            type: 'array',
            items: { $ref: '#/components/schemas/QuoteData' },
          },
          message: { type: 'string' },
          requestId: { type: 'string', format: 'uuid' },
          timestamp: { type: 'string', format: 'date-time' },
          pagination: { $ref: '#/components/schemas/PaginationMeta' },
        },
      },
      AnalysisResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          data: { $ref: '#/components/schemas/AnalysisData' },
          message: { type: 'string' },
          requestId: { type: 'string', format: 'uuid' },
          timestamp: { type: 'string', format: 'date-time' },
        },
      },
      ErrorBody: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string' },
              message: { type: 'string' },
              details: {},
            },
          },
          requestId: { type: 'string', format: 'uuid' },
          timestamp: { type: 'string', format: 'date-time' },
        },
      },
    },
    responses: {
      ValidationError: {
        description: 'Validation error',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorBody' },
            example: {
              success: false,
              error: {
                code: 'VALIDATION_ERROR',
                message: 'Validation failed',
                details: [{ field: 'customer', message: 'Customer is required' }],
              },
              requestId: '550e8400-e29b-41d4-a716-446655440000',
              timestamp: '2025-01-01T00:00:00.000Z',
            },
          },
        },
      },
      NotFoundError: {
        description: 'Resource not found',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorBody' },
            example: {
              success: false,
              error: { code: 'NOT_FOUND', message: 'Quote not found with the provided ID.' },
              requestId: '550e8400-e29b-41d4-a716-446655440000',
              timestamp: '2025-01-01T00:00:00.000Z',
            },
          },
        },
      },
      ConflictError: {
        description: 'Conflict error',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorBody' },
            example: {
              success: false,
              error: {
                code: 'CONFLICT',
                message: 'Invalid status transition for this quote: DRAFT → APPROVED. Allowed: SUBMITTED, CANCELLED',
              },
              requestId: '550e8400-e29b-41d4-a716-446655440000',
              timestamp: '2025-01-01T00:00:00.000Z',
            },
          },
        },
      },
      ServiceUnavailableError: {
        description: 'External service unavailable',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorBody' },
            example: {
              success: false,
              error: {
                code: 'SERVICE_UNAVAILABLE',
                message: 'Analysis service is temporarily unavailable. Please try again later.',
              },
              requestId: '550e8400-e29b-41d4-a716-446655440000',
              timestamp: '2025-01-01T00:00:00.000Z',
            },
          },
        },
      },
      InternalError: {
        description: 'Internal server error',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorBody' },
            example: {
              success: false,
              error: {
                code: 'INTERNAL_ERROR',
                message: 'An unexpected error occurred. Please try again later.',
              },
              requestId: '550e8400-e29b-41d4-a716-446655440000',
              timestamp: '2025-01-01T00:00:00.000Z',
            },
          },
        },
      },
    },
  },
};

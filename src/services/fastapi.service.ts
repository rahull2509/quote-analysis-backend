// -------------------------------------------------
// FastAPI Service — communicates with the external analysis service.
//
// Key behaviors:
// - 3x retry with exponential backoff + jitter
// - 5-second timeout per attempt
// - Proper error classification (timeout vs connection refused vs 5xx)
// - Structured logging of every attempt
// -------------------------------------------------

import { AxiosInstance, AxiosError } from 'axios';
import { IFastApiService } from '../interfaces';
import { FastApiAnalyzeRequest, FastApiAnalyzeResponse } from '../types';
import { ServiceUnavailableError } from '../utils/errors';
import { withRetry } from '../utils/retry';
import { logger } from '../config/logger';
import { getRequestId } from '../middleware/request-id.middleware';
import { ERROR_MESSAGES } from '../constants';

export class FastApiService implements IFastApiService {
  constructor(
    private readonly httpClient: AxiosInstance,
    private readonly retryAttempts: number = 3,
  ) {}

  async analyzeQuote(quoteId: string): Promise<FastApiAnalyzeResponse> {
    const requestId = getRequestId();

    logger.info('Initiating FastAPI analysis', {
      requestId,
      quoteId,
    });

    const payload: FastApiAnalyzeRequest = { quote_id: quoteId };

    try {
      const response = await withRetry(
        async () => {
          const res = await this.httpClient.post<FastApiAnalyzeResponse>('/analyze', payload);
          return res.data;
        },
        {
          attempts: this.retryAttempts,
          onRetry: (error, attempt) => {
            logger.warn('FastAPI retry attempt', {
              requestId,
              quoteId,
              attempt,
              error: error.message,
            });
          },
        },
      );

      logger.info('FastAPI analysis completed', {
        requestId,
        quoteId,
        risk: response.risk,
        confidence: response.confidence,
      });

      return response;
    } catch (error) {
      const axiosError = error as AxiosError;
      const errorContext = {
        requestId,
        quoteId,
        code: axiosError.code,
        status: axiosError.response?.status,
        message: axiosError.message,
      };

      if (axiosError.code === 'ECONNREFUSED' || axiosError.code === 'ECONNABORTED') {
        logger.error('FastAPI service unreachable', errorContext);
        throw new ServiceUnavailableError(ERROR_MESSAGES.FASTAPI_UNAVAILABLE);
      }

      if (axiosError.code === 'ETIMEDOUT' || axiosError.code === 'ECONNABORTED') {
        logger.error('FastAPI request timed out', errorContext);
        throw new ServiceUnavailableError(ERROR_MESSAGES.FASTAPI_TIMEOUT);
      }

      logger.error('FastAPI request failed', errorContext);
      throw new ServiceUnavailableError(ERROR_MESSAGES.FASTAPI_ERROR);
    }
  }
}

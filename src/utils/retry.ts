// -------------------------------------------------
// Generic retry utility with exponential backoff and jitter.
// Used by the FastAPI service to retry failed analysis calls.
//
// Jitter prevents thundering herd — if the FastAPI service
// comes back up and 100 retries fire simultaneously, the
// random jitter spreads them across the backoff window.
// -------------------------------------------------

import { logger } from '../config/logger';
import { APP_CONSTANTS } from '../constants';

export interface RetryOptions {
  attempts: number;
  baseDelayMs: number;
  maxDelayMs: number;
  onRetry?: (error: Error, attempt: number) => void;
}

const DEFAULT_OPTIONS: RetryOptions = {
  attempts: APP_CONSTANTS.RETRY_ATTEMPTS,
  baseDelayMs: APP_CONSTANTS.RETRY_BASE_DELAY_MS,
  maxDelayMs: APP_CONSTANTS.RETRY_MAX_DELAY_MS,
};

export async function withRetry<T>(
  fn: () => Promise<T>,
  options: Partial<RetryOptions> = {},
): Promise<T> {
  const config = { ...DEFAULT_OPTIONS, ...options };
  let lastError: Error = new Error('Retry failed');

  for (let attempt = 1; attempt <= config.attempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      if (attempt === config.attempts) {
        logger.error('All retry attempts exhausted', {
          attempt,
          totalAttempts: config.attempts,
          error: lastError.message,
        });
        break;
      }

      // Exponential backoff: 1s, 2s, 4s... with ±25% jitter
      const exponentialDelay = config.baseDelayMs * Math.pow(2, attempt - 1);
      const jitter = exponentialDelay * 0.25 * (Math.random() * 2 - 1);
      const delay = Math.min(exponentialDelay + jitter, config.maxDelayMs);

      logger.warn('Retry attempt failed, backing off', {
        attempt,
        totalAttempts: config.attempts,
        nextRetryMs: Math.round(delay),
        error: lastError.message,
      });

      config.onRetry?.(lastError, attempt);

      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError;
}

// -------------------------------------------------
// Pre-configured Axios instance for FastAPI communication.
// Includes timeout, base URL, and request/response interceptors for logging.
// Retry logic is handled separately in the FastAPI service.
// -------------------------------------------------

import axios, { AxiosInstance } from 'axios';
import { env } from './env';
import { logger } from './logger';

export function createAxiosInstance(): AxiosInstance {
  const instance = axios.create({
    baseURL: env.FASTAPI_BASE_URL,
    timeout: env.FASTAPI_TIMEOUT,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  });

  // Request interceptor — log outbound calls
  instance.interceptors.request.use(
    (config) => {
      logger.debug('FastAPI outbound request', {
        method: config.method?.toUpperCase(),
        url: `${config.baseURL}${config.url}`,
        data: config.data,
      });
      return config;
    },
    (error) => {
      logger.error('FastAPI request interceptor error', { error: error.message });
      return Promise.reject(error);
    },
  );

  // Response interceptor — log responses
  instance.interceptors.response.use(
    (response) => {
      logger.debug('FastAPI response received', {
        status: response.status,
        url: response.config.url,
        data: response.data,
      });
      return response;
    },
    (error) => {
      logger.error('FastAPI response error', {
        status: error.response?.status,
        url: error.config?.url,
        message: error.message,
        code: error.code,
      });
      return Promise.reject(error);
    },
  );

  return instance;
}

// Singleton instance for production use
export const fastApiClient = createAxiosInstance();

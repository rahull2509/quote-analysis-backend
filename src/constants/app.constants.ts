// -------------------------------------------------
// Application-wide constants.
// -------------------------------------------------

export const APP_CONSTANTS = {
  // Pagination defaults
  DEFAULT_PAGE: 1,
  DEFAULT_PAGE_SIZE: 10,
  MAX_PAGE_SIZE: 100,

  // FastAPI retry config
  RETRY_ATTEMPTS: 3,
  RETRY_BASE_DELAY_MS: 1000,
  RETRY_MAX_DELAY_MS: 10000,

  // Request
  REQUEST_ID_HEADER: 'X-Request-Id',

  // API prefix
  API_PREFIX: '/api/v1',
} as const;

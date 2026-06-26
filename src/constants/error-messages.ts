// -------------------------------------------------
// Centralized error messages.
// Single source of truth — no duplicate strings across controllers/services.
// -------------------------------------------------

export const ERROR_MESSAGES = {
  // Generic
  INTERNAL_SERVER_ERROR: 'An unexpected error occurred. Please try again later.',
  VALIDATION_ERROR: 'Validation failed. Please check your input.',
  UNAUTHORIZED: 'Authentication is required to access this resource.',

  // Quote-specific
  QUOTE_NOT_FOUND: 'Quote not found with the provided ID.',
  QUOTE_ALREADY_ANALYZED: 'This quote has already been analyzed.',
  QUOTE_INVALID_STATUS_TRANSITION: 'Invalid status transition for this quote.',

  // FastAPI
  FASTAPI_UNAVAILABLE: 'Analysis service is temporarily unavailable. Please try again later.',
  FASTAPI_TIMEOUT: 'Analysis service request timed out.',
  FASTAPI_ERROR: 'Analysis service returned an error.',

  // Database
  DATABASE_ERROR: 'A database error occurred. Please try again later.',
  DATABASE_CONSTRAINT_VIOLATION: 'A database constraint was violated.',
  DATABASE_CONNECTION_ERROR: 'Unable to connect to the database.',
} as const;

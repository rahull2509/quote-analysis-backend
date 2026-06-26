// -------------------------------------------------
// Response builder utilities.
// Every API response goes through these helpers
// to guarantee a consistent shape.
// -------------------------------------------------

import { ApiResponse, PaginatedResponse, PaginationMeta } from '../types';

export function buildSuccessResponse<T>(data: T, message: string = 'Success'): ApiResponse<T> {
  return {
    success: true,
    data,
    message,
    timestamp: new Date().toISOString(),
  };
}

export function buildPaginatedResponse<T>(
  data: T[],
  pagination: PaginationMeta,
  message: string = 'Success',
): PaginatedResponse<T> {
  return {
    success: true,
    data,
    message,
    timestamp: new Date().toISOString(),
    pagination,
  };
}

export function buildPaginationMeta(
  total: number,
  page: number,
  limit: number,
): PaginationMeta {
  const totalPages = Math.ceil(total / limit);
  return {
    page,
    limit,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
}

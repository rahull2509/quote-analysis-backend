// -------------------------------------------------
// Repository interface for QuoteRequest.
// The service layer depends on this abstraction, not on Prisma directly.
// This enables easy testing (mock the interface) and swapping ORMs.
// -------------------------------------------------

import { QuoteRequest, AnalysisResult } from '@prisma/client';
import { SearchParams } from '../types';

export interface IQuoteRepository {
  findAll(params: SearchParams): Promise<{ data: (QuoteRequest & { analyses: AnalysisResult[] })[]; total: number }>;
  findById(id: string): Promise<(QuoteRequest & { analyses: AnalysisResult[] }) | null>;
  create(data: { customer: string; project: string; estimatedValue: number }): Promise<QuoteRequest>;
  updateStatus(id: string, status: string): Promise<QuoteRequest>;
  exists(id: string): Promise<boolean>;
}

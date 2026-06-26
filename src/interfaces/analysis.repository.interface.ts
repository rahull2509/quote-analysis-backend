// -------------------------------------------------
// Repository interface for AnalysisResult.
// -------------------------------------------------

import { AnalysisResult } from '@prisma/client';

export interface IAnalysisRepository {
  create(data: {
    quoteId: string;
    risk: string;
    confidence: number;
    missingItems: string[];
  }): Promise<AnalysisResult>;

  findByQuoteId(quoteId: string): Promise<AnalysisResult[]>;
}

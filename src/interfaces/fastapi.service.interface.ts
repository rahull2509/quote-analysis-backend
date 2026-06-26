// -------------------------------------------------
// Interface for the external FastAPI analysis service.
// -------------------------------------------------

import { FastApiAnalyzeResponse } from '../types';

export interface IFastApiService {
  analyzeQuote(quoteId: string): Promise<FastApiAnalyzeResponse>;
}

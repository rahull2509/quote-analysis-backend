// -------------------------------------------------
// Quote domain types and DTOs.
// These are decoupled from Prisma models intentionally —
// the service layer maps between Prisma entities and these DTOs.
// -------------------------------------------------

export enum QuoteStatus {
  DRAFT = 'DRAFT',
  SUBMITTED = 'SUBMITTED',
  UNDER_REVIEW = 'UNDER_REVIEW',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
}

export interface CreateQuoteDto {
  customer: string;
  project: string;
  estimatedValue: number;
}

export interface UpdateQuoteStatusDto {
  status: QuoteStatus;
}

export interface QuoteResponseDto {
  id: string;
  customer: string;
  project: string;
  status: QuoteStatus;
  estimatedValue: number;
  createdAt: string;
  updatedAt: string;
  analyses?: AnalysisResponseDto[];
}

export interface AnalysisResponseDto {
  id: string;
  quoteId: string;
  risk: string;
  confidence: number;
  missingItems: string[];
  analyzedAt: string;
}

// FastAPI integration types
export interface FastApiAnalyzeRequest {
  quote_id: string;
}

export interface FastApiAnalyzeResponse {
  risk: string;
  confidence: number;
  missing_items: string[];
}

// -------------------------------------------------
// Winston logger configuration.
// - Console transport for dev (colorized)
// - File transports for production (error.log + combined.log)
// - Request ID injected via defaultMeta override at request time
// -------------------------------------------------

import winston from 'winston';
import path from 'path';
import { env } from './env';

const { combine, timestamp, printf, colorize, errors, json } = winston.format;

const logDir = path.resolve(process.cwd(), env.LOG_DIR);

// Custom format for console output
const consoleFormat = printf(({ level, message, timestamp: ts, requestId, ...meta }) => {
  const reqId = requestId ? `[${requestId}]` : '';
  const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
  return `${ts} ${level} ${reqId} ${message}${metaStr}`;
});

// File transport format (structured JSON for log aggregation)
const fileFormat = combine(timestamp(), errors({ stack: true }), json());

const transports: winston.transport[] = [
  // Always log to console
  new winston.transports.Console({
    format: combine(colorize(), timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), consoleFormat),
  }),
];

// File transports only in non-test environments
if (env.NODE_ENV !== 'test') {
  transports.push(
    new winston.transports.File({
      filename: path.join(logDir, 'error.log'),
      level: 'error',
      format: fileFormat,
      maxsize: 10 * 1024 * 1024, // 10 MB
      maxFiles: 5,
    }),
    new winston.transports.File({
      filename: path.join(logDir, 'combined.log'),
      format: fileFormat,
      maxsize: 10 * 1024 * 1024,
      maxFiles: 5,
    }),
  );
}

export const logger = winston.createLogger({
  level: env.LOG_LEVEL,
  defaultMeta: { service: 'quote-analysis-backend' },
  transports,
  // Don't exit on uncaught exceptions — let the process manager decide
  exitOnError: false,
});

import type { Response } from 'express';

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'CONFLICT'
  | 'UNPROCESSABLE'
  | 'INTERNAL_ERROR';

interface ErrorDetail {
  field?: string;
  message: string;
}

/**
 * Sends a structured error response that matches the shape defined in specs.md §6.
 * Never includes stack traces or internal details in the response body.
 */
export function sendError(
  res: Response,
  status: number,
  code: ErrorCode,
  message: string,
  details?: ErrorDetail[],
): void {
  res.status(status).json({
    error: {
      code,
      message,
      ...(details?.length ? { details } : {}),
    },
  });
}

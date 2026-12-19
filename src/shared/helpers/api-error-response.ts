import { HttpStatus } from '@nestjs/common';
import { STATUS_CODES } from 'node:http';
import { ERROR_MESSAGES } from '../constants/error-messages';

export type ApiErrorPayload = {
  success: false;
  statusCode: number;
  message: string;
  error?: string;
  requestId: string;
  timestamp: string;
  path: string;
};

export type ApiErrorContext = {
  requestId: string;
  path: string;
};

export function buildApiErrorPayload(
  statusCode: number,
  message: string | string[],
  error: string | undefined,
  ctx: ApiErrorContext,
): ApiErrorPayload {
  return {
    success: false,
    statusCode: statusCode,
    message: formatClientErrorMsg(message),
    requestId: ctx.requestId,
    timestamp: new Date().toISOString(),
    path: ctx.path,
    error: error || STATUS_CODES[statusCode] || '',
  };
}

const formatClientErrorMsg = (message: string | string[]) => {
  if (Array.isArray(message)) {
    return message
      .map((m) => String(m).trim())
      .filter(Boolean)
      .join(' ');
  }

  return String(message);
};

// Extract error and message from error response
type NestHttpErrorBody = {
  message?: string | string[];
  error?: string;
  statusCode?: number;
};

export function extractFromHttpExceptionBody(
  body: Record<string, unknown> | NestHttpErrorBody,
  fallbackMessage: string,
) {
  const b = body as NestHttpErrorBody;
  const message = b.message !== undefined ? b.message : fallbackMessage;

  const error =
    typeof b.error === 'string' && b.error !== '' ? b.error : undefined;
  return { message, error };
}

export function payloadFromUnknownException(
  ctx: ApiErrorContext,
): ApiErrorPayload {
  return buildApiErrorPayload(
    HttpStatus.INTERNAL_SERVER_ERROR,
    ERROR_MESSAGES.common.internal,
    undefined,
    ctx,
  );
}

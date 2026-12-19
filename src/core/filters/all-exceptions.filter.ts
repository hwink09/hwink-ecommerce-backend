import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { PinoLogger } from 'nestjs-pino';
import { ERROR_MESSAGES } from '../../shared/constants/error-messages';
import {
  buildApiErrorPayload,
  extractFromHttpExceptionBody,
  payloadFromUnknownException,
} from '../../shared/helpers/api-error-response';

@Catch()
@Injectable()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private readonly logger: PinoLogger) {
    this.logger.setContext(AllExceptionsFilter.name);
  }

  catch(exception: unknown, host: ArgumentsHost) {
    if (host.getType() !== 'http') return;

    const httpCtx = host.switchToHttp();
    const req = httpCtx.getRequest<Request>();
    const res = httpCtx.getResponse<Response>();

    const ctx = {
      requestId: (req.headers['x-request-id'] as string) ?? '',
      path: req.url,
    };

    // HTTP exceptions (NotFoundE, BadRequestE....)
    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const body = exception.getResponse();
      const { message, error } =
        typeof body === 'string'
          ? { message: body, error: undefined }
          : extractFromHttpExceptionBody(body, exception.message);

      // Phân biệt lỗi từ bộ định tuyến với lỗi 404 do nghiệp vụ trả về.
      let clientMessage = message;
      if (statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
        clientMessage = ERROR_MESSAGES.common.internal;
      } else if (!req.route && statusCode === HttpStatus.BAD_REQUEST) {
        clientMessage = ERROR_MESSAGES.common.invalidRequest;
      } else if (
        statusCode === HttpStatus.NOT_FOUND &&
        message === `Cannot ${req.method} ${req.originalUrl}`
      ) {
        clientMessage = ERROR_MESSAGES.common.routeNotFound;
      }

      res
        .status(statusCode)
        .json(buildApiErrorPayload(statusCode, clientMessage, error, ctx));
      return;
    }

    // unknown exceptions (database err, 500 server err....)
    this.logger.error({
      msg: 'unhandled.exception',
      requestId: ctx.requestId,
      path: ctx.path,
      error:
        exception instanceof Error ? exception.message : 'Unknown exception',
      stack: exception instanceof Error ? exception.stack : undefined,
    });

    const payload = payloadFromUnknownException(ctx);
    res.status(payload.statusCode).json(payload);
    return;
  }
}

import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
} from '@nestjs/common';
import { Response } from 'express';

type ErrorBody = {
  code: string;
  message: string;
};

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const { status, body } = this.toError(exception);
    response.status(status).json(body);
  }

  private toError(exception: unknown): { status: number; body: ErrorBody } {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();

      if (this.isErrorBody(payload)) {
        return { status, body: payload };
      }

      return {
        status,
        body: {
          code: status === 400 ? 'VALIDATION_ERROR' : 'HTTP_ERROR',
          message: this.readMessage(payload),
        },
      };
    }

    return {
      status: 500,
      body: {
        code: 'INTERNAL_ERROR',
        message: 'Внутренняя ошибка сервера',
      },
    };
  }

  private isErrorBody(payload: unknown): payload is ErrorBody {
    return (
      typeof payload === 'object' &&
      payload !== null &&
      'code' in payload &&
      'message' in payload &&
      typeof payload.code === 'string' &&
      typeof payload.message === 'string'
    );
  }

  private readMessage(payload: unknown): string {
    if (typeof payload === 'string') {
      return payload;
    }

    if (
      typeof payload === 'object' &&
      payload !== null &&
      'message' in payload
    ) {
      const message = payload.message;
      if (typeof message === 'string') {
        return message;
      }
      if (Array.isArray(message) && typeof message[0] === 'string') {
        return message[0];
      }
    }

    return 'Запрос отклонён';
  }
}

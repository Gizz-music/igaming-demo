import { HttpStatus, INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiException } from './api-exception';
import { ApiExceptionFilter } from './api-exception.filter';

export function configureApp(app: INestApplication) {
  const config = app.get(ConfigService);
  const origin = config.get<string>('WEB_ORIGIN', 'http://localhost:5173');

  app.enableCors({ origin });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      exceptionFactory: () =>
        new ApiException(
          HttpStatus.BAD_REQUEST,
          'VALIDATION_ERROR',
          'Некорректные данные запроса',
        ),
    }),
  );
  app.useGlobalFilters(new ApiExceptionFilter());
}

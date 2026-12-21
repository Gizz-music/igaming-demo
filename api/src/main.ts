import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  const origin = config.get<string>('WEB_ORIGIN', 'http://localhost:5173');

  app.enableCors({ origin });

  await app.listen(config.get<number>('PORT', 3000));
}
bootstrap();

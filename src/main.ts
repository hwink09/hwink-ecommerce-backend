import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from 'nestjs-pino';

import { AppModule } from './app.module';

import { setupApp } from './bootstrap/setup-app';
import { setupSwagger } from './bootstrap/setup-swagger';

import { APP_CONFIG } from './config/app/app.config';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });

  app.useLogger(app.get(Logger));

  const config = app.get(ConfigService);
  const appCfg = config.getOrThrow<{ port: number }>(APP_CONFIG);
  const logger = app.get(Logger);

  setupApp(app, logger, config);

  setupSwagger(app);

  const port = appCfg.port;
  await app.listen(port);
  logger.log(`Application is running on port: ${port}`);
  logger.log(
    `Swagger documentation available at: http://localhost:${port}/docs`,
  );
}
void bootstrap().catch((error) => {
  console.error('Bootstrap failed: ', error);
  process.exit(1);
});

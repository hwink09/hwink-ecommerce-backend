import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ERROR_MESSAGES } from '../shared/constants/error-messages';
import { errorExample } from '../swagger/response-examples';

export function setupSwagger(app: NestExpressApplication): void {
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Hwink Ecommerce API')
    .setVersion('1.0')
    .addBearerAuth()
    .addGlobalResponse(
      errorExample(
        429,
        ERROR_MESSAGES.common.tooManyRequests,
        'product/search',
      ),
      errorExample(500, ERROR_MESSAGES.common.internal, 'product/search'),
    )
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);

  SwaggerModule.setup('docs', app, document);
}

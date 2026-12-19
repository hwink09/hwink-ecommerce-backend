import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import { Logger, PinoLogger } from 'nestjs-pino';
import request from 'supertest';
import { CreateProductDto } from '../../app/product/dto/create-product.dto';
import { SuggestProductDto } from '../../app/product/dto/suggest-product.dto';
import { setupApp } from '../../bootstrap/setup-app';
import { setupSwagger } from '../../bootstrap/setup-swagger';
import { AppThrottlerModule } from '../../config/throttler/throttler.module';
import { ERROR_MESSAGES } from '../../shared/constants/error-messages';
import { uuidPipe } from '../../shared/helpers/validation-error';
import { AllExceptionsFilter } from './all-exceptions.filter';

@Controller('test')
class ErrorController {
  @Post()
  create(@Body() dto: CreateProductDto) {
    return dto;
  }

  @Get('suggest')
  suggest(@Query() dto: SuggestProductDto) {
    return dto;
  }

  @Get('limited')
  @UseGuards(ThrottlerGuard)
  limited() {
    return true;
  }

  @Get('failure')
  fail() {
    throw new Error('Database error');
  }

  @Get(':id')
  find(@Param('id', uuidPipe) id: string) {
    if (id) throw new NotFoundException(ERROR_MESSAGES.product.notFound);
  }
}

describe('API error messages', () => {
  let app: NestExpressApplication;
  const path = '/api/v1/test';

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          ignoreEnvFile: true,
          isGlobal: true,
          load: [
            () => ({
              app: { corsOrigins: [] },
              throttler: { ttl: 60000, limit: 1 },
            }),
          ],
        }),
        AppThrottlerModule,
      ],
      controllers: [ErrorController],
      providers: [
        AllExceptionsFilter,
        { provide: Logger, useValue: { warn: jest.fn() } },
        {
          provide: PinoLogger,
          useValue: { setContext: jest.fn(), error: jest.fn() },
        },
      ],
    }).compile();
    app = module.createNestApplication<NestExpressApplication>();
    setupApp(app, module.get(Logger), module.get(ConfigService));
    app.useGlobalFilters(module.get(AllExceptionsFilter));
    setupSwagger(app);
    await app.init();
  });

  afterAll(async () => app.close());

  it.each([
    [path + '/abc', 400, 'Bad Request', 'Mã định danh phải là UUID hợp lệ.'],
    [
      path + '/550e8400-e29b-41d4-a716-446655440001',
      404,
      'Not Found',
      'Không tìm thấy sản phẩm.',
    ],
    [
      path + '/failure',
      500,
      'Internal Server Error',
      'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.',
    ],
    [
      path + '/suggest?query=a&size=11',
      400,
      'Bad Request',
      'Trường "size" phải nhỏ hơn hoặc bằng 10.',
    ],
  ] as const)(
    'preserves the response for %s',
    async (url, statusCode, error, message) => {
      const res = await request(app.getHttpServer())
        .get(url)
        .set('x-request-id', 'test')
        .expect(statusCode);
      expect(res.body).toEqual({
        success: false,
        statusCode,
        error,
        message,
        path: url,
        requestId: 'test',
        timestamp: expect.any(String),
      });
    },
  );

  it('keeps nested and whitelist errors in a single string', async () => {
    const res = await request(app.getHttpServer())
      .post(path)
      .send({ extra: true, variants: [{ sku: '', price: -1 }] })
      .expect(400);
    expect(res.body.message).toContain(
      'Trường "extra" không được phép gửi lên.',
    );
    expect(res.body.message).toContain(
      'Trường "variants.0.sku" không được để trống.',
    );
    expect(res.body.message).toContain(
      'Trường "variants.0.price" phải lớn hơn hoặc bằng 0.',
    );
    expect(res.body.message).not.toMatch(/must|should|expected/);
  });

  it('documents the same error fields and messages in Swagger', async () => {
    const res = await request(app.getHttpServer())
      .get('/docs-json')
      .expect(200);
    const responses = res.body.paths[path + '/limited'].get.responses;
    const example = responses['429'].content['application/json'].schema.example;
    expect(example).toEqual({
      success: false,
      statusCode: 429,
      error: 'Too Many Requests',
      message: ERROR_MESSAGES.common.tooManyRequests,
      path: expect.any(String),
      requestId: expect.any(String),
      timestamp: expect.any(String),
    });
  });

  it('localizes unknown API routes', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/missing')
      .expect(404);
    expect(res.body.message).toBe(ERROR_MESSAGES.common.routeNotFound);
  });

  it('localizes invalid URI encoding', async () => {
    const res = await request(app.getHttpServer())
      .get(path + '/%FF')
      .expect(400);
    expect(res.body.message).toBe(ERROR_MESSAGES.common.invalidRequest);
  });

  it('localizes malformed JSON', async () => {
    const res = await request(app.getHttpServer())
      .post(path)
      .type('json')
      .send('{')
      .expect(400);
    expect(res.body.message).toBe(ERROR_MESSAGES.common.invalidRequest);
  });

  it('localizes throttling without changing the status', async () => {
    await request(app.getHttpServer())
      .get(path + '/limited')
      .expect(200);
    const res = await request(app.getHttpServer())
      .get(path + '/limited')
      .expect(429);
    expect(res.body).toMatchObject({
      message: ERROR_MESSAGES.common.tooManyRequests,
      error: 'Too Many Requests',
    });
  });
});

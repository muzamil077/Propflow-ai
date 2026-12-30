import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import compression from 'compression';
import { AppModule } from './app.module';
import { readAppEnvironment } from './common/config/env';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { requestContextMiddleware } from './common/http/request-id.middleware';

// Prisma returns BigInt for money columns. JSON.stringify cannot handle BigInt,
// so serialise it as a string while keeping full precision.
(BigInt.prototype as unknown as { toJSON: () => string }).toJSON = function () {
  return this.toString();
};

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);
  const env = readAppEnvironment(config);

  // Honour X-Forwarded-For from the configured number of proxy hops (the web
  // app proxies /api/* to this API by default). Set TRUST_PROXY=false when the
  // API is exposed directly without a trusted reverse proxy.
  app.set('trust proxy', env.trustProxy);

  app.setGlobalPrefix('api');
  app.use(requestContextMiddleware);
  app.use(cookieParser());
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: false,
    }),
  );
  app.use(compression());
  app.enableCors({
    origin: env.corsOrigins,
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );
  app.useGlobalFilters(new GlobalExceptionFilter());
  app.enableShutdownHooks();

  if (env.enableSwagger) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('PropFlow AI API')
      .setDescription('AI-powered real estate lead management and follow-up platform')
      .setVersion('1.0')
      .addCookieAuth('pf_session')
      .build();
    SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, swaggerConfig));
  }

  await app.listen(env.apiPort);
  Logger.log(`PropFlow API running on http://localhost:${env.apiPort}/api`, 'Bootstrap');
}

void bootstrap().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  Logger.error(`API failed to start: ${message}`, undefined, 'Bootstrap');
  process.exitCode = 1;
});

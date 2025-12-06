import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const httpAdapter = app.getHttpAdapter();
  httpAdapter.get(
    '/health',
    (
      req: unknown,
      res: { status: (code: number) => { json: (data: unknown) => void } },
    ) => {
      res.status(200).json({ status: 'ok' });
    },
  );

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();

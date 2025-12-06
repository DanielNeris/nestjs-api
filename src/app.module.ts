import { Module } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { ZodValidationPipe } from 'nestjs-zod';
import { AccountsModule } from './modules/accounts/accounts.module';
import { TransfersModule } from './modules/transfers/transfers.module';
import { CustomersModule } from './modules/customers/customers.module';
import { RepositoriesModule } from './common/infra/persistence/repositories.module';
import { validateEnv } from './config/env.validation';
import databaseConfig from './config/database.config';
import bullConfig from './config/bull.config';
import appConfig from './config/app.config';
import type { RedisOptions } from 'bullmq';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      validate: validateEnv,
      load: [databaseConfig, bullConfig, appConfig],
    }),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => {
        const connection = configService.getOrThrow<RedisOptions>('bull.redis');

        return {
          connection,
        };
      },
      inject: [ConfigService],
    }),
    RepositoriesModule,
    AccountsModule,
    TransfersModule,
    CustomersModule,
  ],
  controllers: [],
  providers: [
    {
      provide: APP_PIPE,
      useClass: ZodValidationPipe,
    },
  ],
})
export class AppModule {}

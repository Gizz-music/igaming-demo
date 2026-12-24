import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { OutboxModule, OutboxStorage } from '@nestjs/outbox';
import { fromTypeOrm, PostgresOutboxStore } from '@nestjs/outbox/postgres';
import { DataSource } from 'typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { BlackjackModule } from './blackjack/blackjack.module';
import { ConsultantModule } from './consultant/consultant.module';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { RouletteModule } from './roulette/roulette.module';
import { SlotsModule } from './slots/slots.module';
import { WalletModule } from './wallet/wallet.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../.env'],
    }),
    DatabaseModule,
    OutboxModule.forRoot(),
    HealthModule,
    AuthModule,
    ConsultantModule,
    WalletModule,
    BlackjackModule,
    SlotsModule,
    RouletteModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: PostgresOutboxStore,
      inject: [DataSource, OutboxStorage],
      useFactory: (dataSource: DataSource, outboxStorage: OutboxStorage) =>
        new PostgresOutboxStore(
          { executor: fromTypeOrm(dataSource) },
          outboxStorage,
        ),
    },
  ],
})
export class AppModule {}

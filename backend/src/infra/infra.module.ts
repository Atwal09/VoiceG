import { Global, Module } from '@nestjs/common';
import { DatabaseService } from './database.service';
import { RedisService } from './redis.service';
import { EmailProvider, FcmProvider, PaymentProvider, SmsProvider } from './providers';
import { PostgresRepositoryService } from './postgres-repository.service';

@Global()
@Module({
  providers: [
    DatabaseService,
    RedisService,
    PostgresRepositoryService,
    SmsProvider,
    EmailProvider,
    FcmProvider,
    PaymentProvider,
  ],
  exports: [
    DatabaseService,
    RedisService,
    PostgresRepositoryService,
    SmsProvider,
    EmailProvider,
    FcmProvider,
    PaymentProvider,
  ],
})
export class InfraModule {}

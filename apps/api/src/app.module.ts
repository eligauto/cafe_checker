import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module.js';
import { DatabaseModule } from './db/database.module.js';
import { HealthController } from './health.controller.js';
import { HomeController } from './home.controller.js';
import { ItemsModule } from './items/items.module.js';

@Module({
  imports: [AuthModule, DatabaseModule, ItemsModule],
  controllers: [HealthController, HomeController],
})
export class AppModule {}

import { Module } from '@nestjs/common';
import { ItemsController } from './items.controller.js';
import { ItemsService } from './items.service.js';
import { OpeningController } from './opening.controller.js';

@Module({
  controllers: [ItemsController, OpeningController],
  providers: [ItemsService],
})
export class ItemsModule {}

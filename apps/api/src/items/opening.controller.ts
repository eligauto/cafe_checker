import { Controller, Get } from '@nestjs/common';
import { ItemsService } from './items.service.js';

@Controller('opening')
export class OpeningController {
  constructor(private readonly items: ItemsService) {}

  @Get()
  show() {
    return this.items.opening();
  }
}

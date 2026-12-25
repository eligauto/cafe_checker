import { Body, Controller, Get, Post } from '@nestjs/common';
import { ItemsService } from './items.service.js';
import { parseNewItem } from './new-item.js';

@Controller('items')
export class ItemsController {
  constructor(private readonly items: ItemsService) {}

  @Get()
  list() {
    return this.items.list();
  }

  @Post()
  add(@Body() body: unknown) {
    return this.items.add(parseNewItem(body));
  }
}

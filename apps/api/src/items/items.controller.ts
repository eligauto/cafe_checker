import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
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
  async add(@Body() body: unknown, @Res({ passthrough: true }) response: Response) {
    const { item, created } = await this.items.add(parseNewItem(body));
    response.status(created ? HttpStatus.CREATED : HttpStatus.OK);
    return item;
  }

  @Patch(':id')
  setDone(@Param('id', ParseUUIDPipe) id: string, @Body() body: { done?: unknown } | undefined) {
    if (typeof body?.done !== 'boolean') {
      throw new BadRequestException('Done must be true or false');
    }
    return this.items.setDone(id, body.done);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.items.remove(id);
  }
}

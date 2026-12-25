import { BadRequestException } from '@nestjs/common';
import { itemType } from '../db/schema.js';

const MAX_TEXT = 200;
const MAX_QTY = 20;

export interface NewItem {
  type: (typeof itemType.enumValues)[number];
  text: string;
  qty: string | null;
  /** Added with a quick button, which must not repeat an item. */
  quick: boolean;
}

/** Validates the request body and returns it trimmed. */
export function parseNewItem(body: unknown): NewItem {
  const { type, text, qty, quick = false } = (body ?? {}) as Record<string, unknown>;

  const list = itemType.enumValues.find((value) => value === type);
  if (!list) throw new BadRequestException('Unknown list');

  const name = typeof text === 'string' ? text.trim() : '';
  if (!name || name.length > MAX_TEXT) {
    throw new BadRequestException(`Text must have 1 to ${MAX_TEXT} characters`);
  }

  if (qty !== undefined && qty !== null && typeof qty !== 'string') {
    throw new BadRequestException('Quantity must be text');
  }
  const amount = qty?.trim() ?? '';
  if (amount.length > MAX_QTY) {
    throw new BadRequestException(`Quantity can have up to ${MAX_QTY} characters`);
  }

  if (typeof quick !== 'boolean') throw new BadRequestException('Quick must be true or false');
  if (quick && amount) throw new BadRequestException('Quick buttons carry no quantity');

  return { type: list, text: name, qty: amount || null, quick };
}

import { Controller, Get } from '@nestjs/common';
import { cafeScreen } from './cafe-date.js';

/** Which screen the app starts on. The API decides, so a phone's clock does not matter. */
@Controller('home')
export class HomeController {
  @Get()
  show() {
    return { screen: cafeScreen() };
  }
}

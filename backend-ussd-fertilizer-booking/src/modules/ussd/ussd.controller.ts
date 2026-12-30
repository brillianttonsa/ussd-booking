import {
  Body,
  Controller,
  Header,
  HttpCode,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiConsumes,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { UssdCallbackDto } from './dto/ussd-callback.dto';
import { UssdKeyGuard } from './ussd-key.guard';
import { UssdService } from './ussd.service';

@ApiTags('USSD')
@UseGuards(UssdKeyGuard)
@Controller('ussd')
export class UssdController {
  constructor(private readonly ussd: UssdService) {}

  @Post('callback')
  @HttpCode(200)
  @Header('Content-Type', 'text/plain; charset=utf-8')
  @ApiOperation({ summary: 'Called by the USSD gateway on every key press' })
  @ApiConsumes('application/x-www-form-urlencoded', 'application/json')
  @ApiProduces('text/plain')
  @ApiQuery({
    name: 'key',
    required: false,
    description: 'USSD_CALLBACK_KEY, when configured',
  })
  @ApiOkResponse({
    description: 'CON keeps the call open, END closes it',
    schema: { type: 'string', example: 'CON Karibu Mbolea Kiganjani' },
  })
  callback(@Body() dto: UssdCallbackDto): Promise<string> {
    return this.ussd.handle(dto);
  }
}

import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { LocationsRepository } from './locations.repository';

@ApiTags('Locations')
@Controller('locations')
export class LocationsController {
  // Plain reference data with no rules, so no service layer is needed.
  constructor(private readonly locations: LocationsRepository) {}

  @Get()
  @ApiOperation({ summary: 'List the locations a shop can be placed in' })
  @ApiOkResponse({ schema: { example: [{ id: 2, name: 'Ifakara' }] } })
  findAll() {
    return this.locations.findAll();
  }
}

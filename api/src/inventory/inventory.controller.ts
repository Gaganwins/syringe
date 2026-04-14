import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { ReceiveStockDto } from './dto/receive-stock.dto';
import { CreateLocationDto } from './dto/create-location.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import {
  CurrentUser,
  JwtUserPayload,
} from '../common/decorators/current-user.decorator';
import { LotStatus } from './entities/inventory-lot.entity';

@Controller('inventory')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get('locations')
  @Roles(
    'ADMIN',
    'PLANT_MANAGER',
    'WAREHOUSE_CLERK',
    'PRODUCTION_SUPERVISOR',
    'QA_MANAGER',
    'AUDITOR',
  )
  locations() {
    return this.inventoryService.findLocations();
  }

  @Post('locations')
  @Roles('ADMIN', 'PLANT_MANAGER')
  createLocation(
    @Body() dto: CreateLocationDto,
    @CurrentUser() user: JwtUserPayload,
  ) {
    return this.inventoryService.createLocation(dto, user.sub);
  }

  @Get('lots')
  @Roles(
    'ADMIN',
    'PLANT_MANAGER',
    'WAREHOUSE_CLERK',
    'PRODUCTION_SUPERVISOR',
    'QA_MANAGER',
    'QC_ANALYST',
    'AUDITOR',
  )
  lots(@Query('status') status?: string, @Query('itemId') itemId?: string) {
    return this.inventoryService.findLots({
      status: status as LotStatus | undefined,
      itemId: itemId ? parseInt(itemId, 10) : undefined,
    });
  }

  @Get('lots/:id')
  lot(@Param('id', ParseIntPipe) id: number) {
    return this.inventoryService.findLot(id);
  }

  @Post('receive')
  @Roles('ADMIN', 'WAREHOUSE_CLERK', 'PLANT_MANAGER')
  receive(@Body() dto: ReceiveStockDto, @CurrentUser() user: JwtUserPayload) {
    return this.inventoryService.receiveStock(dto, user.sub);
  }
}

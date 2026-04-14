import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ProcurementService } from './procurement.service';
import { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto';
import { ReceivePoLineDto } from './dto/receive-po-line.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import {
  CurrentUser,
  JwtUserPayload,
} from '../common/decorators/current-user.decorator';

@Controller('procurement')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProcurementController {
  constructor(private readonly procurementService: ProcurementService) {}

  @Post('purchase-orders')
  @Roles('ADMIN', 'BUYER', 'PLANT_MANAGER')
  create(
    @Body() dto: CreatePurchaseOrderDto,
    @CurrentUser() user: JwtUserPayload,
  ) {
    return this.procurementService.create(dto, user.sub);
  }

  @Get('purchase-orders')
  @Roles(
    'ADMIN',
    'BUYER',
    'WAREHOUSE_CLERK',
    'PLANT_MANAGER',
    'FINANCE',
    'AUDITOR',
  )
  findAll() {
    return this.procurementService.findAll();
  }

  @Get('purchase-orders/:id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.procurementService.findOne(id);
  }

  @Post('receive')
  @Roles('ADMIN', 'WAREHOUSE_CLERK', 'PLANT_MANAGER')
  receive(@Body() dto: ReceivePoLineDto, @CurrentUser() user: JwtUserPayload) {
    return this.procurementService.receiveLine(dto, user.sub);
  }
}

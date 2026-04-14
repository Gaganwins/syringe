import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ProductionService } from './production.service';
import { CreateProductionOrderDto } from './dto/create-production-order.dto';
import { CompleteProductionDto } from './dto/complete-production.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import {
  CurrentUser,
  JwtUserPayload,
} from '../common/decorators/current-user.decorator';

@Controller('production')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProductionController {
  constructor(private readonly productionService: ProductionService) {}

  @Post('orders')
  @Roles('ADMIN', 'PRODUCTION_SUPERVISOR', 'PLANT_MANAGER')
  create(
    @Body() dto: CreateProductionOrderDto,
    @CurrentUser() user: JwtUserPayload,
  ) {
    return this.productionService.create(dto, user.sub);
  }

  @Get('orders')
  @Roles(
    'ADMIN',
    'PRODUCTION_SUPERVISOR',
    'PLANT_MANAGER',
    'QA_MANAGER',
    'QC_ANALYST',
    'AUDITOR',
  )
  findAll() {
    return this.productionService.findAll();
  }

  @Get('orders/:id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.productionService.findOne(id);
  }

  @Post('orders/:id/release')
  @Roles('ADMIN', 'PRODUCTION_SUPERVISOR', 'PLANT_MANAGER')
  release(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtUserPayload,
  ) {
    return this.productionService.release(id, user.sub);
  }

  @Post('orders/:id/start')
  @Roles('ADMIN', 'PRODUCTION_SUPERVISOR', 'PLANT_MANAGER')
  start(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtUserPayload,
  ) {
    return this.productionService.start(id, user.sub);
  }

  @Post('orders/:id/complete')
  @Roles('ADMIN', 'PRODUCTION_SUPERVISOR', 'PLANT_MANAGER')
  complete(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CompleteProductionDto,
    @CurrentUser() user: JwtUserPayload,
  ) {
    return this.productionService.complete(id, dto, user.sub);
  }
}

import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ItemsService } from './items.service';
import { CreateItemDto } from './dto/create-item.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import {
  CurrentUser,
  JwtUserPayload,
} from '../common/decorators/current-user.decorator';

@Controller('items')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ItemsController {
  constructor(private readonly itemsService: ItemsService) {}

  @Post()
  @Roles('ADMIN', 'PLANT_MANAGER')
  create(@Body() dto: CreateItemDto, @CurrentUser() user: JwtUserPayload) {
    return this.itemsService.create(dto, user.sub);
  }

  @Get()
  @Roles(
    'ADMIN',
    'PLANT_MANAGER',
    'WAREHOUSE_CLERK',
    'PRODUCTION_SUPERVISOR',
    'QA_MANAGER',
    'QC_ANALYST',
    'BUYER',
    'SALES',
    'FINANCE',
    'AUDITOR',
  )
  findAll() {
    return this.itemsService.findAll();
  }

  @Get(':id')
  @Roles(
    'ADMIN',
    'PLANT_MANAGER',
    'WAREHOUSE_CLERK',
    'PRODUCTION_SUPERVISOR',
    'QA_MANAGER',
    'QC_ANALYST',
    'BUYER',
    'SALES',
    'FINANCE',
    'AUDITOR',
  )
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.itemsService.findOne(id);
  }
}

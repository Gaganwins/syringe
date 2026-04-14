import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { PartiesService } from './parties.service';
import { CreatePartyDto } from './dto/create-party.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import {
  CurrentUser,
  JwtUserPayload,
} from '../common/decorators/current-user.decorator';

@Controller('parties')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PartiesController {
  constructor(private readonly partiesService: PartiesService) {}

  @Post()
  @Roles('ADMIN', 'PLANT_MANAGER', 'BUYER', 'SALES')
  create(@Body() dto: CreatePartyDto, @CurrentUser() user: JwtUserPayload) {
    return this.partiesService.create(dto, user.sub);
  }

  @Get()
  @Roles(
    'ADMIN',
    'PLANT_MANAGER',
    'WAREHOUSE_CLERK',
    'PRODUCTION_SUPERVISOR',
    'QA_MANAGER',
    'BUYER',
    'SALES',
    'FINANCE',
    'AUDITOR',
  )
  findAll() {
    return this.partiesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.partiesService.findOne(id);
  }
}

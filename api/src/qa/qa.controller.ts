import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { QaService } from './qa.service';
import { ReviewBatchReleaseDto } from './dto/review-batch-release.dto';
import { CreateBatchReleaseRequestDto } from './dto/create-batch-release-request.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import {
  CurrentUser,
  JwtUserPayload,
} from '../common/decorators/current-user.decorator';

@Controller('qa')
@UseGuards(JwtAuthGuard, RolesGuard)
export class QaController {
  constructor(private readonly qaService: QaService) {}

  @Post('batch-releases')
  @Roles(
    'ADMIN',
    'QC_ANALYST',
    'QA_MANAGER',
    'PRODUCTION_SUPERVISOR',
    'WAREHOUSE_CLERK',
  )
  request(
    @Body() dto: CreateBatchReleaseRequestDto,
    @CurrentUser() user: JwtUserPayload,
  ) {
    return this.qaService.requestRelease(dto.inventoryLotId, user.sub);
  }

  @Get('batch-releases')
  @Roles('ADMIN', 'QA_MANAGER', 'QC_ANALYST', 'PLANT_MANAGER', 'AUDITOR')
  findAll() {
    return this.qaService.findAll();
  }

  @Get('batch-releases/:id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.qaService.findRelease(id);
  }

  @Post('batch-releases/:id/approve')
  @Roles('ADMIN', 'QA_MANAGER')
  approve(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReviewBatchReleaseDto,
    @CurrentUser() user: JwtUserPayload,
  ) {
    return this.qaService.approve(id, user.sub, dto.reviewNotes);
  }

  @Post('batch-releases/:id/reject')
  @Roles('ADMIN', 'QA_MANAGER')
  reject(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReviewBatchReleaseDto,
    @CurrentUser() user: JwtUserPayload,
  ) {
    return this.qaService.reject(id, user.sub, dto.reviewNotes);
  }
}

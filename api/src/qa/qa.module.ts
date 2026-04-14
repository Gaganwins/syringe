import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BatchRelease } from './entities/batch-release.entity';
import { InventoryLot } from '../inventory/entities/inventory-lot.entity';
import { QaService } from './qa.service';
import { QaController } from './qa.controller';

@Module({
  imports: [TypeOrmModule.forFeature([BatchRelease, InventoryLot])],
  providers: [QaService],
  controllers: [QaController],
  exports: [QaService],
})
export class QaModule {}

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductionOrder } from './entities/production-order.entity';
import { ProductionConsumption } from './entities/production-consumption.entity';
import { Item } from '../items/entities/item.entity';
import { InventoryLot } from '../inventory/entities/inventory-lot.entity';
import { StockMovement } from '../inventory/entities/stock-movement.entity';
import { ProductionService } from './production.service';
import { ProductionController } from './production.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ProductionOrder,
      ProductionConsumption,
      Item,
      InventoryLot,
      StockMovement,
    ]),
  ],
  providers: [ProductionService],
  controllers: [ProductionController],
  exports: [ProductionService],
})
export class ProductionModule {}

import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ProductionOrder } from './production-order.entity';
import { Item } from '../../items/entities/item.entity';
import { InventoryLot } from '../../inventory/entities/inventory-lot.entity';

@Entity('production_consumptions')
export class ProductionConsumption {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => ProductionOrder, (po) => po.consumptions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'production_order_id' })
  productionOrder: ProductionOrder;

  @Column({ name: 'production_order_id', type: 'int' })
  productionOrderId: number;

  @ManyToOne(() => Item)
  @JoinColumn({ name: 'item_id' })
  item: Item;

  @Column({ name: 'item_id', type: 'int' })
  itemId: number;

  @ManyToOne(() => InventoryLot)
  @JoinColumn({ name: 'inventory_lot_id' })
  inventoryLot: InventoryLot;

  @Column({ name: 'inventory_lot_id', type: 'int' })
  inventoryLotId: number;

  @Column({ type: 'decimal', precision: 18, scale: 4 })
  quantity: string;
}

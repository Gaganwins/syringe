import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Item } from '../../items/entities/item.entity';
import { Location } from './location.entity';
import { ProductionOrder } from '../../production/entities/production-order.entity';

export enum LotStatus {
  QUARANTINE = 'QUARANTINE',
  AVAILABLE = 'AVAILABLE',
  REJECTED = 'REJECTED',
  HOLD = 'HOLD',
}

@Entity('inventory_lots')
export class InventoryLot {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Item)
  @JoinColumn({ name: 'item_id' })
  item: Item;

  @Column({ name: 'item_id', type: 'int' })
  itemId: number;

  @ManyToOne(() => Location)
  @JoinColumn({ name: 'location_id' })
  location: Location;

  @Column({ name: 'location_id', type: 'int' })
  locationId: number;

  @Column({ name: 'lot_number', type: 'varchar', length: 64, unique: true })
  lotNumber: string;

  @Column({ type: 'decimal', precision: 18, scale: 4, default: 0 })
  quantity: string;

  @Column({ type: 'enum', enum: LotStatus, default: LotStatus.QUARANTINE })
  status: LotStatus;

  @ManyToOne(() => ProductionOrder, { nullable: true })
  @JoinColumn({ name: 'production_order_id' })
  productionOrder: ProductionOrder | null;

  @Column({ name: 'production_order_id', type: 'int', nullable: true })
  productionOrderId: number | null;

  @Column({ name: 'expires_at', type: 'datetime', nullable: true })
  expiresAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

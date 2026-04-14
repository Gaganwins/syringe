import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Item } from '../../items/entities/item.entity';
import { InventoryLot } from './inventory-lot.entity';
import { User } from '../../users/entities/user.entity';

export enum StockMovementType {
  RECEIPT = 'RECEIPT',
  ISSUE_TO_PRODUCTION = 'ISSUE_TO_PRODUCTION',
  PRODUCTION_OUTPUT = 'PRODUCTION_OUTPUT',
  ADJUSTMENT = 'ADJUSTMENT',
  SHIPMENT = 'SHIPMENT',
}

@Entity('stock_movements')
export class StockMovement {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'enum', enum: StockMovementType })
  type: StockMovementType;

  @ManyToOne(() => Item)
  @JoinColumn({ name: 'item_id' })
  item: Item;

  @Column({ name: 'item_id', type: 'int' })
  itemId: number;

  @ManyToOne(() => InventoryLot, { nullable: true })
  @JoinColumn({ name: 'inventory_lot_id' })
  inventoryLot: InventoryLot | null;

  @Column({ name: 'inventory_lot_id', type: 'int', nullable: true })
  inventoryLotId: number | null;

  @Column({ type: 'decimal', precision: 18, scale: 4 })
  quantity: string;

  @Column({ name: 'reference_type', type: 'varchar', length: 64, nullable: true })
  referenceType: string | null;

  @Column({ name: 'reference_id', type: 'varchar', length: 64, nullable: true })
  referenceId: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'created_by_id' })
  createdBy: User;

  @Column({ name: 'created_by_id', type: 'int' })
  createdById: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

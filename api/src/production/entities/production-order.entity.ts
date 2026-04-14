import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { Item } from '../../items/entities/item.entity';
import { ProductionConsumption } from './production-consumption.entity';

export enum ProductionOrderStatus {
  DRAFT = 'DRAFT',
  RELEASED = 'RELEASED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  PENDING_QA = 'PENDING_QA',
  CLOSED = 'CLOSED',
}

@Entity('production_orders')
export class ProductionOrder {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'order_number', type: 'varchar', length: 64, unique: true })
  orderNumber: string;

  @ManyToOne(() => Item)
  @JoinColumn({ name: 'finished_good_item_id' })
  finishedGoodItem: Item;

  @Column({ name: 'finished_good_item_id', type: 'int' })
  finishedGoodItemId: number;

  @Column({ name: 'planned_qty', type: 'decimal', precision: 18, scale: 4 })
  plannedQty: string;

  @Column({
    name: 'produced_qty',
    type: 'decimal',
    precision: 18,
    scale: 4,
    default: 0,
  })
  producedQty: string;

  @Column({ name: 'batch_number', type: 'varchar', length: 64 })
  batchNumber: string;

  @Column({
    type: 'enum',
    enum: ProductionOrderStatus,
    default: ProductionOrderStatus.DRAFT,
  })
  status: ProductionOrderStatus;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @OneToMany(() => ProductionConsumption, (c) => c.productionOrder, {
    cascade: true,
  })
  consumptions: ProductionConsumption[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

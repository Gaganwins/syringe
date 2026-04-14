import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { Party } from '../../parties/entities/party.entity';
import { PurchaseOrderLine } from './purchase-order-line.entity';

export enum PurchaseOrderStatus {
  DRAFT = 'DRAFT',
  OPEN = 'OPEN',
  PARTIAL = 'PARTIAL',
  CLOSED = 'CLOSED',
  CANCELLED = 'CANCELLED',
}

@Entity('purchase_orders')
export class PurchaseOrder {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'po_number', type: 'varchar', length: 64, unique: true })
  poNumber: string;

  @ManyToOne(() => Party)
  @JoinColumn({ name: 'supplier_id' })
  supplier: Party;

  @Column({ name: 'supplier_id', type: 'int' })
  supplierId: number;

  @Column({
    type: 'enum',
    enum: PurchaseOrderStatus,
    default: PurchaseOrderStatus.DRAFT,
  })
  status: PurchaseOrderStatus;

  @Column({ name: 'order_date', type: 'date' })
  orderDate: string;

  @OneToMany(() => PurchaseOrderLine, (l) => l.purchaseOrder, { cascade: true })
  lines: PurchaseOrderLine[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

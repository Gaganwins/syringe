import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { InventoryLot } from '../../inventory/entities/inventory-lot.entity';
import { User } from '../../users/entities/user.entity';

export enum BatchReleaseStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

@Entity('batch_releases')
export class BatchRelease {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => InventoryLot)
  @JoinColumn({ name: 'inventory_lot_id' })
  inventoryLot: InventoryLot;

  @Column({ name: 'inventory_lot_id', type: 'int' })
  inventoryLotId: number;

  @Column({
    type: 'enum',
    enum: BatchReleaseStatus,
    default: BatchReleaseStatus.PENDING,
  })
  status: BatchReleaseStatus;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'submitted_by_id' })
  submittedBy: User;

  @Column({ name: 'submitted_by_id', type: 'int' })
  submittedById: number;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'reviewed_by_id' })
  reviewedBy: User | null;

  @Column({ name: 'reviewed_by_id', type: 'int', nullable: true })
  reviewedById: number | null;

  @Column({ name: 'review_notes', type: 'text', nullable: true })
  reviewNotes: string | null;

  @Column({ name: 'reviewed_at', type: 'datetime', nullable: true })
  reviewedAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

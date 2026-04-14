import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
} from 'typeorm';

export enum ItemType {
  RAW = 'RAW',
  WIP = 'WIP',
  FG = 'FG',
}

@Entity('items')
export class Item {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 64, unique: true })
  sku: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'enum', enum: ItemType })
  type: ItemType;

  @Column({ type: 'varchar', length: 16, default: 'EA' })
  uom: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'hsn_code', type: 'varchar', length: 16, nullable: true })
  hsnCode: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

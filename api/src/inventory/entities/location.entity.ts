import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
} from 'typeorm';

@Entity('locations')
export class Location {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 32, unique: true })
  code: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ name: 'site_name', type: 'varchar', length: 255, nullable: true })
  siteName: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

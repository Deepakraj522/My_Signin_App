import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('activity_log')
export class ActivityLog {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255 })
  username!: string;

  @Column({ name: 'action_type', type: 'varchar', length: 50 })
  actionType!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}

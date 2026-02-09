import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Chat } from './Chat.js';

@Entity('generated_uis')
export class GeneratedUI {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'chat_id', type: 'int' })
  chatId!: number;

  @ManyToOne(() => Chat, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'chat_id' })
  chat!: Chat;

  @Column({ type: 'varchar', length: 255, nullable: true })
  title!: string | null;

  @Column({ name: 'ui_document', type: 'longtext' })
  uiDocument!: string;

  @Column({ name: 'share_token', type: 'varchar', length: 64, nullable: true, unique: true })
  shareToken!: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}

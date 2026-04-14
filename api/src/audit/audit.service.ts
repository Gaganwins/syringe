import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from './entities/audit-log.entity';

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private readonly repo: Repository<AuditLog>,
  ) {}

  async log(
    userId: number | null,
    action: string,
    entityType: string,
    entityId: string | null,
    metadata?: Record<string, unknown>,
  ): Promise<void> {
    await this.repo.save({
      userId: userId ?? undefined,
      action,
      entityType,
      entityId,
      metadata: metadata ?? null,
    });
  }

  findAll(skip = 0, take = 100) {
    return this.repo.find({
      order: { createdAt: 'DESC' },
      skip,
      take,
      relations: ['user'],
    });
  }
}

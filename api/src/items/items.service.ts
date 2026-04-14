import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Item } from './entities/item.entity';
import { CreateItemDto } from './dto/create-item.dto';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class ItemsService {
  constructor(
    @InjectRepository(Item)
    private readonly repo: Repository<Item>,
    private readonly auditService: AuditService,
  ) {}

  create(dto: CreateItemDto, userId: number) {
    return this.repo
      .save(
        this.repo.create({
          ...dto,
          uom: dto.uom ?? 'EA',
        }),
      )
      .then(async (item) => {
        await this.auditService.log(userId, 'CREATE', 'Item', String(item.id), {
          sku: item.sku,
        });
        return item;
      });
  }

  findAll() {
    return this.repo.find({ order: { sku: 'ASC' } });
  }

  async findOne(id: number) {
    const item = await this.repo.findOne({ where: { id } });
    if (!item) {
      throw new NotFoundException('Item not found');
    }
    return item;
  }
}

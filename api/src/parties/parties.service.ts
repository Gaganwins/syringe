import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Party } from './entities/party.entity';
import { CreatePartyDto } from './dto/create-party.dto';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class PartiesService {
  constructor(
    @InjectRepository(Party)
    private readonly repo: Repository<Party>,
    private readonly auditService: AuditService,
  ) {}

  create(dto: CreatePartyDto, userId: number) {
    return this.repo.save(this.repo.create(dto)).then(async (party) => {
      await this.auditService.log(userId, 'CREATE', 'Party', String(party.id), {
        code: party.code,
      });
      return party;
    });
  }

  findAll() {
    return this.repo.find({ order: { code: 'ASC' } });
  }

  async findOne(id: number) {
    const p = await this.repo.findOne({ where: { id } });
    if (!p) {
      throw new NotFoundException('Party not found');
    }
    return p;
  }
}

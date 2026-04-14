import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  BatchRelease,
  BatchReleaseStatus,
} from './entities/batch-release.entity';
import {
  InventoryLot,
  LotStatus,
} from '../inventory/entities/inventory-lot.entity';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class QaService {
  constructor(
    @InjectRepository(BatchRelease)
    private readonly releaseRepo: Repository<BatchRelease>,
    @InjectRepository(InventoryLot)
    private readonly lotRepo: Repository<InventoryLot>,
    private readonly auditService: AuditService,
  ) {}

  async requestRelease(inventoryLotId: number, userId: number) {
    const lot = await this.lotRepo.findOne({ where: { id: inventoryLotId } });
    if (!lot) {
      throw new NotFoundException('Lot not found');
    }
    if (lot.status !== LotStatus.QUARANTINE) {
      throw new BadRequestException(
        'Only quarantine lots can be submitted for release',
      );
    }
    const pending = await this.releaseRepo.findOne({
      where: { inventoryLotId, status: BatchReleaseStatus.PENDING },
    });
    if (pending) {
      throw new BadRequestException(
        'A pending batch release already exists for this lot',
      );
    }

    const br = await this.releaseRepo.save(
      this.releaseRepo.create({
        inventoryLotId,
        status: BatchReleaseStatus.PENDING,
        submittedById: userId,
        reviewedById: null,
        reviewedAt: null,
        reviewNotes: null,
      }),
    );
    await this.auditService.log(
      userId,
      'BATCH_RELEASE_REQUEST',
      'BatchRelease',
      String(br.id),
      {
        inventoryLotId,
      },
    );
    return this.findRelease(br.id);
  }

  findAll() {
    return this.releaseRepo.find({
      order: { createdAt: 'DESC' },
      relations: [
        'inventoryLot',
        'inventoryLot.item',
        'submittedBy',
        'reviewedBy',
      ],
    });
  }

  async findRelease(id: number) {
    const br = await this.releaseRepo.findOne({
      where: { id },
      relations: [
        'inventoryLot',
        'inventoryLot.item',
        'submittedBy',
        'reviewedBy',
      ],
    });
    if (!br) {
      throw new NotFoundException('Batch release not found');
    }
    return br;
  }

  async approve(id: number, userId: number, reviewNotes?: string) {
    const br = await this.findRelease(id);
    if (br.status !== BatchReleaseStatus.PENDING) {
      throw new BadRequestException('Release is not pending');
    }
    const lot = await this.lotRepo.findOne({
      where: { id: br.inventoryLotId },
    });
    if (!lot) {
      throw new NotFoundException('Lot missing');
    }
    lot.status = LotStatus.AVAILABLE;
    await this.lotRepo.save(lot);

    br.status = BatchReleaseStatus.APPROVED;
    br.reviewedById = userId;
    br.reviewedAt = new Date();
    br.reviewNotes = reviewNotes ?? null;
    await this.releaseRepo.save(br);

    await this.auditService.log(
      userId,
      'BATCH_RELEASE_APPROVE',
      'BatchRelease',
      String(id),
      {
        inventoryLotId: br.inventoryLotId,
      },
    );
    return this.findRelease(id);
  }

  async reject(id: number, userId: number, reviewNotes?: string) {
    const br = await this.findRelease(id);
    if (br.status !== BatchReleaseStatus.PENDING) {
      throw new BadRequestException('Release is not pending');
    }
    const lot = await this.lotRepo.findOne({
      where: { id: br.inventoryLotId },
    });
    if (!lot) {
      throw new NotFoundException('Lot missing');
    }
    lot.status = LotStatus.REJECTED;
    await this.lotRepo.save(lot);

    br.status = BatchReleaseStatus.REJECTED;
    br.reviewedById = userId;
    br.reviewedAt = new Date();
    br.reviewNotes = reviewNotes ?? null;
    await this.releaseRepo.save(br);

    await this.auditService.log(
      userId,
      'BATCH_RELEASE_REJECT',
      'BatchRelease',
      String(id),
      {
        inventoryLotId: br.inventoryLotId,
      },
    );
    return this.findRelease(id);
  }
}

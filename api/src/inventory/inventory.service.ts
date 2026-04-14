import {
  BadRequestException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Location } from './entities/location.entity';
import { InventoryLot, LotStatus } from './entities/inventory-lot.entity';
import {
  StockMovement,
  StockMovementType,
} from './entities/stock-movement.entity';
import { ReceiveStockDto } from './dto/receive-stock.dto';
import { CreateLocationDto } from './dto/create-location.dto';
import { AuditService } from '../audit/audit.service';
import { Item } from '../items/entities/item.entity';

function toDec(n: string | number): number {
  return typeof n === 'string' ? parseFloat(n) : n;
}

@Injectable()
export class InventoryService implements OnModuleInit {
  constructor(
    @InjectRepository(Location)
    private readonly locRepo: Repository<Location>,
    @InjectRepository(InventoryLot)
    private readonly lotRepo: Repository<InventoryLot>,
    @InjectRepository(StockMovement)
    private readonly movRepo: Repository<StockMovement>,
    @InjectRepository(Item)
    private readonly itemRepo: Repository<Item>,
    private readonly dataSource: DataSource,
    private readonly auditService: AuditService,
  ) {}

  async onModuleInit(): Promise<void> {
    const exists = await this.locRepo.findOne({ where: { code: 'MAIN' } });
    if (!exists) {
      await this.locRepo.save(
        this.locRepo.create({
          code: 'MAIN',
          name: 'Main warehouse',
          siteName: 'Plant-1',
        }),
      );
    }
  }

  async createLocation(dto: CreateLocationDto, userId: number) {
    const loc = await this.locRepo.save(this.locRepo.create(dto));
    await this.auditService.log(userId, 'CREATE', 'Location', String(loc.id), {
      code: loc.code,
    });
    return loc;
  }

  findLocations() {
    return this.locRepo.find({ order: { code: 'ASC' } });
  }

  findLots(filters?: { status?: LotStatus; itemId?: number }) {
    const qb = this.lotRepo
      .createQueryBuilder('l')
      .leftJoinAndSelect('l.item', 'item')
      .leftJoinAndSelect('l.location', 'location')
      .leftJoinAndSelect('l.productionOrder', 'po')
      .orderBy('l.createdAt', 'DESC');
    if (filters?.status) {
      qb.andWhere('l.status = :status', { status: filters.status });
    }
    if (filters?.itemId) {
      qb.andWhere('l.itemId = :itemId', { itemId: filters.itemId });
    }
    return qb.getMany();
  }

  async receiveStock(dto: ReceiveStockDto, userId: number) {
    const item = await this.itemRepo.findOne({ where: { id: dto.itemId } });
    if (!item) {
      throw new NotFoundException('Item not found');
    }
    const location = await this.locRepo.findOne({
      where: { id: dto.locationId },
    });
    if (!location) {
      throw new NotFoundException('Location not found');
    }
    const dup = await this.lotRepo.findOne({
      where: { lotNumber: dto.lotNumber },
    });
    if (dup) {
      throw new BadRequestException('Lot number already exists');
    }
    const qty = toDec(dto.quantity);
    if (qty <= 0) {
      throw new BadRequestException('Quantity must be positive');
    }

    const lot = await this.lotRepo.save(
      this.lotRepo.create({
        itemId: dto.itemId,
        locationId: dto.locationId,
        lotNumber: dto.lotNumber,
        quantity: dto.quantity,
        status: LotStatus.QUARANTINE,
        productionOrderId: null,
      }),
    );

    await this.movRepo.save(
      this.movRepo.create({
        type: StockMovementType.RECEIPT,
        itemId: dto.itemId,
        inventoryLotId: lot.id,
        quantity: dto.quantity,
        referenceType: 'MANUAL_RECEIPT',
        referenceId: String(lot.id),
        notes: dto.notes ?? null,
        createdById: userId,
      }),
    );

    await this.auditService.log(
      userId,
      'RECEIPT',
      'InventoryLot',
      String(lot.id),
      {
        lotNumber: lot.lotNumber,
        qty: dto.quantity,
      },
    );

    return this.lotRepo.findOne({
      where: { id: lot.id },
      relations: ['item', 'location'],
    });
  }

  async findLot(id: number) {
    const lot = await this.lotRepo.findOne({
      where: { id },
      relations: ['item', 'location', 'productionOrder'],
    });
    if (!lot) {
      throw new NotFoundException('Lot not found');
    }
    return lot;
  }

  async adjustLotQuantity(
    lotId: number,
    newQty: string,
    notes: string | undefined,
    userId: number,
  ) {
    const lot = await this.findLot(lotId);
    await this.movRepo.save(
      this.movRepo.create({
        type: StockMovementType.ADJUSTMENT,
        itemId: lot.itemId,
        inventoryLotId: lot.id,
        quantity: newQty,
        referenceType: 'ADJUSTMENT',
        referenceId: String(lotId),
        notes: notes ?? null,
        createdById: userId,
      }),
    );
    lot.quantity = newQty;
    await this.lotRepo.save(lot);
    await this.auditService.log(
      userId,
      'ADJUST',
      'InventoryLot',
      String(lotId),
      { newQty },
    );
    return lot;
  }
}

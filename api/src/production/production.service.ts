import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  ProductionOrder,
  ProductionOrderStatus,
} from './entities/production-order.entity';
import { ProductionConsumption } from './entities/production-consumption.entity';
import { CreateProductionOrderDto } from './dto/create-production-order.dto';
import { CompleteProductionDto } from './dto/complete-production.dto';
import { Item, ItemType } from '../items/entities/item.entity';
import {
  InventoryLot,
  LotStatus,
} from '../inventory/entities/inventory-lot.entity';
import {
  StockMovement,
  StockMovementType,
} from '../inventory/entities/stock-movement.entity';
import { AuditService } from '../audit/audit.service';

function toDec(n: string): number {
  return parseFloat(n);
}

@Injectable()
export class ProductionService {
  constructor(
    @InjectRepository(ProductionOrder)
    private readonly orderRepo: Repository<ProductionOrder>,
    @InjectRepository(Item)
    private readonly itemRepo: Repository<Item>,
    @InjectRepository(InventoryLot)
    private readonly lotRepo: Repository<InventoryLot>,
    @InjectRepository(StockMovement)
    private readonly movRepo: Repository<StockMovement>,
    @InjectRepository(ProductionConsumption)
    private readonly consRepo: Repository<ProductionConsumption>,
    private readonly dataSource: DataSource,
    private readonly auditService: AuditService,
  ) {}

  async create(dto: CreateProductionOrderDto, userId: number) {
    const dup = await this.orderRepo.findOne({
      where: { orderNumber: dto.orderNumber },
    });
    if (dup) {
      throw new BadRequestException('Order number already exists');
    }
    const dupBatch = await this.orderRepo.findOne({
      where: { batchNumber: dto.batchNumber },
    });
    if (dupBatch) {
      throw new BadRequestException('Batch number already used');
    }
    const fg = await this.itemRepo.findOne({
      where: { id: dto.finishedGoodItemId },
    });
    if (!fg || fg.type !== ItemType.FG) {
      throw new BadRequestException('Finished good must be an FG item');
    }

    const order = await this.orderRepo.save(
      this.orderRepo.create({
        orderNumber: dto.orderNumber,
        finishedGoodItemId: dto.finishedGoodItemId,
        plannedQty: dto.plannedQty,
        producedQty: '0',
        batchNumber: dto.batchNumber,
        status: ProductionOrderStatus.DRAFT,
        notes: dto.notes ?? null,
      }),
    );
    await this.auditService.log(
      userId,
      'CREATE',
      'ProductionOrder',
      String(order.id),
      {
        orderNumber: order.orderNumber,
      },
    );
    return this.findOne(order.id);
  }

  findAll() {
    return this.orderRepo.find({
      order: { createdAt: 'DESC' },
      relations: ['finishedGoodItem', 'consumptions'],
    });
  }

  async findOne(id: number) {
    const o = await this.orderRepo.findOne({
      where: { id },
      relations: [
        'finishedGoodItem',
        'consumptions',
        'consumptions.item',
        'consumptions.inventoryLot',
      ],
    });
    if (!o) {
      throw new NotFoundException('Production order not found');
    }
    return o;
  }

  async release(id: number, userId: number) {
    const order = await this.findOne(id);
    if (order.status !== ProductionOrderStatus.DRAFT) {
      throw new BadRequestException('Only draft orders can be released');
    }
    order.status = ProductionOrderStatus.RELEASED;
    await this.orderRepo.save(order);
    await this.auditService.log(
      userId,
      'RELEASE',
      'ProductionOrder',
      String(id),
      {},
    );
    return this.findOne(id);
  }

  async start(id: number, userId: number) {
    const order = await this.findOne(id);
    if (order.status !== ProductionOrderStatus.RELEASED) {
      throw new BadRequestException('Order must be released before start');
    }
    order.status = ProductionOrderStatus.IN_PROGRESS;
    await this.orderRepo.save(order);
    await this.auditService.log(
      userId,
      'START',
      'ProductionOrder',
      String(id),
      {},
    );
    return this.findOne(id);
  }

  async complete(id: number, dto: CompleteProductionDto, userId: number) {
    const order = await this.findOne(id);
    if (
      order.status !== ProductionOrderStatus.IN_PROGRESS &&
      order.status !== ProductionOrderStatus.RELEASED
    ) {
      throw new BadRequestException(
        'Order must be in progress or released to complete',
      );
    }

    const outQty = toDec(dto.outputQty);
    if (outQty <= 0) {
      throw new BadRequestException('Output quantity must be positive');
    }

    const fgLotExists = await this.lotRepo.findOne({
      where: { lotNumber: order.batchNumber },
    });
    if (fgLotExists) {
      throw new BadRequestException(
        'FG lot number already exists; batch number collision',
      );
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const consumptions: ProductionConsumption[] = [];

      for (const line of dto.consumptions) {
        const lot = await queryRunner.manager.findOne(InventoryLot, {
          where: { id: line.inventoryLotId },
          lock: { mode: 'pessimistic_write' },
        });
        if (!lot) {
          throw new BadRequestException(`Lot ${line.inventoryLotId} not found`);
        }
        if (lot.status !== LotStatus.AVAILABLE) {
          throw new BadRequestException(
            `Lot ${lot.lotNumber} is not available for issue`,
          );
        }
        const need = toDec(line.quantity);
        const have = toDec(lot.quantity);
        if (need <= 0 || need > have + 1e-9) {
          throw new BadRequestException(
            `Insufficient qty on lot ${lot.lotNumber}`,
          );
        }
        const newQty = have - need;
        lot.quantity = String(newQty);
        if (newQty < 1e-9) {
          lot.quantity = '0';
        }
        await queryRunner.manager.save(lot);

        await queryRunner.manager.save(
          queryRunner.manager.create(StockMovement, {
            type: StockMovementType.ISSUE_TO_PRODUCTION,
            itemId: lot.itemId,
            inventoryLotId: lot.id,
            quantity: line.quantity,
            referenceType: 'PRODUCTION_ORDER',
            referenceId: String(order.id),
            notes: null,
            createdById: userId,
          }),
        );

        consumptions.push(
          queryRunner.manager.create(ProductionConsumption, {
            productionOrderId: order.id,
            itemId: lot.itemId,
            inventoryLotId: lot.id,
            quantity: line.quantity,
          }),
        );
      }

      await queryRunner.manager.save(consumptions);

      const fgLot = await queryRunner.manager.save(
        queryRunner.manager.create(InventoryLot, {
          itemId: order.finishedGoodItemId,
          locationId: dto.fgLocationId,
          lotNumber: order.batchNumber,
          quantity: dto.outputQty,
          status: LotStatus.QUARANTINE,
          productionOrderId: order.id,
        }),
      );

      await queryRunner.manager.save(
        queryRunner.manager.create(StockMovement, {
          type: StockMovementType.PRODUCTION_OUTPUT,
          itemId: order.finishedGoodItemId,
          inventoryLotId: fgLot.id,
          quantity: dto.outputQty,
          referenceType: 'PRODUCTION_ORDER',
          referenceId: String(order.id),
          notes: null,
          createdById: userId,
        }),
      );

      order.producedQty = dto.outputQty;
      order.status = ProductionOrderStatus.COMPLETED;
      await queryRunner.manager.save(order);

      await queryRunner.commitTransaction();
    } catch (e) {
      await queryRunner.rollbackTransaction();
      throw e;
    } finally {
      await queryRunner.release();
    }

    await this.auditService.log(
      userId,
      'COMPLETE',
      'ProductionOrder',
      String(id),
      {
        outputQty: dto.outputQty,
      },
    );
    return this.findOne(id);
  }
}

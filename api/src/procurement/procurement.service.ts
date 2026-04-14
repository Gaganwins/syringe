import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import {
  PurchaseOrder,
  PurchaseOrderStatus,
} from './entities/purchase-order.entity';
import { PurchaseOrderLine } from './entities/purchase-order-line.entity';
import { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto';
import { ReceivePoLineDto } from './dto/receive-po-line.dto';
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
export class ProcurementService {
  constructor(
    @InjectRepository(PurchaseOrder)
    private readonly poRepo: Repository<PurchaseOrder>,
    @InjectRepository(PurchaseOrderLine)
    private readonly lineRepo: Repository<PurchaseOrderLine>,
    @InjectRepository(InventoryLot)
    private readonly lotRepo: Repository<InventoryLot>,
    @InjectRepository(StockMovement)
    private readonly movRepo: Repository<StockMovement>,
    private readonly dataSource: DataSource,
    private readonly auditService: AuditService,
  ) {}

  async create(dto: CreatePurchaseOrderDto, userId: number) {
    const exists = await this.poRepo.findOne({
      where: { poNumber: dto.poNumber },
    });
    if (exists) {
      throw new BadRequestException('PO number already exists');
    }
    const po = await this.poRepo.save(
      this.poRepo.create({
        poNumber: dto.poNumber,
        supplierId: dto.supplierId,
        orderDate: dto.orderDate,
        status: PurchaseOrderStatus.OPEN,
      }),
    );
    for (const l of dto.lines) {
      await this.lineRepo.save(
        this.lineRepo.create({
          purchaseOrderId: po.id,
          itemId: l.itemId,
          qtyOrdered: l.qtyOrdered,
          qtyReceived: '0',
          unitPrice: l.unitPrice ?? null,
        }),
      );
    }
    await this.auditService.log(
      userId,
      'CREATE',
      'PurchaseOrder',
      String(po.id),
      {
        poNumber: po.poNumber,
      },
    );
    return this.poRepo.findOne({
      where: { id: po.id },
      relations: ['lines', 'lines.item', 'supplier'],
    });
  }

  findAll() {
    return this.poRepo.find({
      order: { createdAt: 'DESC' },
      relations: ['supplier', 'lines', 'lines.item'],
    });
  }

  async findOne(id: number) {
    const po = await this.poRepo.findOne({
      where: { id },
      relations: ['supplier', 'lines', 'lines.item'],
    });
    if (!po) {
      throw new NotFoundException('Purchase order not found');
    }
    return po;
  }

  async receiveLine(dto: ReceivePoLineDto, userId: number) {
    const line = await this.lineRepo.findOne({
      where: { id: dto.lineId },
      relations: ['purchaseOrder', 'item'],
    });
    if (!line) {
      throw new NotFoundException('PO line not found');
    }
    if (
      line.purchaseOrder.status === PurchaseOrderStatus.CANCELLED ||
      line.purchaseOrder.status === PurchaseOrderStatus.CLOSED
    ) {
      throw new BadRequestException('PO is not open for receiving');
    }

    const recvQty = toDec(dto.qty);
    if (recvQty <= 0) {
      throw new BadRequestException('Receive quantity must be positive');
    }

    const ordered = toDec(line.qtyOrdered);
    const already = toDec(line.qtyReceived);
    if (already + recvQty > ordered + 1e-9) {
      throw new BadRequestException('Receive quantity exceeds ordered');
    }

    const dup = await this.lotRepo.findOne({
      where: { lotNumber: dto.lotNumber },
    });
    if (dup) {
      throw new BadRequestException('Lot number already exists');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const lot = await queryRunner.manager.save(
        queryRunner.manager.create(InventoryLot, {
          itemId: line.itemId,
          locationId: dto.locationId,
          lotNumber: dto.lotNumber,
          quantity: dto.qty,
          status: LotStatus.QUARANTINE,
          productionOrderId: null,
        }),
      );

      await queryRunner.manager.save(
        queryRunner.manager.create(StockMovement, {
          type: StockMovementType.RECEIPT,
          itemId: line.itemId,
          inventoryLotId: lot.id,
          quantity: dto.qty,
          referenceType: 'PURCHASE_ORDER_LINE',
          referenceId: String(line.id),
          notes: dto.notes ?? null,
          createdById: userId,
        }),
      );

      line.qtyReceived = String(already + recvQty);
      await queryRunner.manager.save(line);

      const po = line.purchaseOrder;
      const lines = await queryRunner.manager.find(PurchaseOrderLine, {
        where: { purchaseOrderId: po.id },
      });
      let allClosed = true;
      for (const l of lines) {
        if (toDec(l.qtyReceived) < toDec(l.qtyOrdered) - 1e-9) {
          allClosed = false;
          break;
        }
      }
      po.status = allClosed
        ? PurchaseOrderStatus.CLOSED
        : PurchaseOrderStatus.PARTIAL;
      await queryRunner.manager.save(po);

      await queryRunner.commitTransaction();
    } catch (e) {
      await queryRunner.rollbackTransaction();
      throw e;
    } finally {
      await queryRunner.release();
    }

    await this.auditService.log(
      userId,
      'PO_RECEIVE',
      'PurchaseOrderLine',
      String(dto.lineId),
      {
        lotNumber: dto.lotNumber,
        qty: dto.qty,
      },
    );

    return this.findOne(line.purchaseOrderId);
  }
}

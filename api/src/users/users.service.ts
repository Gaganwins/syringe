import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from './entities/user.entity';
import { Role } from './entities/role.entity';

const ROLE_NAMES = [
  'ADMIN',
  'PLANT_MANAGER',
  'WAREHOUSE_CLERK',
  'PRODUCTION_SUPERVISOR',
  'QA_MANAGER',
  'QC_ANALYST',
  'BUYER',
  'SALES',
  'FINANCE',
  'AUDITOR',
] as const;

@Injectable()
export class UsersService implements OnModuleInit {
  constructor(
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
    @InjectRepository(Role)
    private readonly rolesRepo: Repository<Role>,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.seedRoles();
    await this.seedAdminUser();
  }

  private async seedRoles(): Promise<void> {
    for (const name of ROLE_NAMES) {
      const exists = await this.rolesRepo.findOne({ where: { name } });
      if (!exists) {
        await this.rolesRepo.save(this.rolesRepo.create({ name }));
      }
    }
  }

  private async seedAdminUser(): Promise<void> {
    const email = process.env.SEED_ADMIN_EMAIL ?? 'admin@example.com';
    const password = process.env.SEED_ADMIN_PASSWORD ?? 'Admin123!';
    const existing = await this.usersRepo.findOne({ where: { email } });
    if (existing) {
      return;
    }
    const adminRole = await this.rolesRepo.findOneOrFail({
      where: { name: 'ADMIN' },
    });
    const passwordHash = await bcrypt.hash(password, 10);
    await this.usersRepo.save(
      this.usersRepo.create({
        email,
        passwordHash,
        firstName: 'System',
        lastName: 'Admin',
        roleId: adminRole.id,
        isActive: true,
      }),
    );
  }

  findByEmail(email: string): Promise<User | null> {
    return this.usersRepo.findOne({ where: { email } });
  }

  findById(id: number): Promise<User | null> {
    return this.usersRepo.findOne({ where: { id } });
  }

  findAll(): Promise<User[]> {
    return this.usersRepo.find({ order: { id: 'ASC' } });
  }
}

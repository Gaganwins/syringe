import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Party } from './entities/party.entity';
import { PartiesService } from './parties.service';
import { PartiesController } from './parties.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Party])],
  providers: [PartiesService],
  controllers: [PartiesController],
  exports: [PartiesService, TypeOrmModule],
})
export class PartiesModule {}

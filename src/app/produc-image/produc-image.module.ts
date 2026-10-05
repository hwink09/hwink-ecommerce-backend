import { Module } from '@nestjs/common';
import { ProducImageService } from './produc-image.service';
import { ProducImageController } from './produc-image.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProducImage } from './entities/produc-image.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ProducImage])],
  controllers: [ProducImageController],
  providers: [ProducImageService],
})
export class ProducImageModule {}

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProducImage } from './entities/produc-image.entity';
import { ProducImageController } from './produc-image.controller';
import { ProducImageService } from './produc-image.service';

@Module({
  imports: [TypeOrmModule.forFeature([ProducImage])],
  controllers: [ProducImageController],
  providers: [ProducImageService],
})
export class ProducImageModule {}

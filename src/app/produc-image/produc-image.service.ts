import { Injectable } from '@nestjs/common';
import { CreateProducImageDto } from './dto/create-produc-image.dto';
import { UpdateProducImageDto } from './dto/update-produc-image.dto';

@Injectable()
export class ProducImageService {
  create(createProducImageDto: CreateProducImageDto) {
    return 'This action adds a new producImage';
  }

  findAll() {
    return `This action returns all producImage`;
  }

  findOne(id: number) {
    return `This action returns a #${id} producImage`;
  }

  update(id: number, updateProducImageDto: UpdateProducImageDto) {
    return `This action updates a #${id} producImage`;
  }

  remove(id: number) {
    return `This action removes a #${id} producImage`;
  }
}

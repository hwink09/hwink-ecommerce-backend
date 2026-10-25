import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { CreateProducImageDto } from './dto/create-produc-image.dto';
import { UpdateProducImageDto } from './dto/update-produc-image.dto';
import { ProducImageService } from './produc-image.service';

@Controller('produc-image')
export class ProducImageController {
  constructor(private readonly producImageService: ProducImageService) {}

  @Post()
  create(@Body() createProducImageDto: CreateProducImageDto) {
    return this.producImageService.create(createProducImageDto);
  }

  @Get()
  findAll() {
    return this.producImageService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.producImageService.findOne(+id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateProducImageDto: UpdateProducImageDto,
  ) {
    return this.producImageService.update(+id, updateProducImageDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.producImageService.remove(+id);
  }
}

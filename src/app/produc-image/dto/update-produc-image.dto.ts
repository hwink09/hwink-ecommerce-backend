import { PartialType } from '@nestjs/swagger';
import { CreateProducImageDto } from './create-produc-image.dto';

export class UpdateProducImageDto extends PartialType(CreateProducImageDto) {}

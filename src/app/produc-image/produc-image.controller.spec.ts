import { Test, TestingModule } from '@nestjs/testing';
import { ProducImageController } from './produc-image.controller';
import { ProducImageService } from './produc-image.service';

describe('ProducImageController', () => {
  let controller: ProducImageController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProducImageController],
      providers: [ProducImageService],
    }).compile();

    controller = module.get<ProducImageController>(ProducImageController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

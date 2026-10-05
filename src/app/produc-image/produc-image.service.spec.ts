import { Test, TestingModule } from '@nestjs/testing';
import { ProducImageService } from './produc-image.service';

describe('ProducImageService', () => {
  let service: ProducImageService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ProducImageService],
    }).compile();

    service = module.get<ProducImageService>(ProducImageService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ERROR_MESSAGES } from '../../shared/constants/error-messages';
import { User } from './entities/user.entity';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}
  async verifyUser(email: string) {
    const res = await this.userRepository.update(
      { email },
      { emailVerified: true },
    );

    if (!res.affected)
      throw new NotFoundException(ERROR_MESSAGES.user.notFound);

    return res;
  }

  getUser(id: string) {
    return this.userRepository.findOne({ where: { id } });
  }
}

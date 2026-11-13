import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { apiNotFound } from '../../shared/helpers/api-i18n';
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

    if (!res.affected) apiNotFound('errors.common.userNotFound');

    return res;
  }

  getUser(id: string) {
    return this.userRepository.findOne({ where: { id } });
  }
}

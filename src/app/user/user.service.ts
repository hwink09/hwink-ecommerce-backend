import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User) private readonly userRepository: Repository<User>,
  ) {}

  async verifyUser(email: string) {
    const res = await this.userRepository.update(
      { email },
      { emailVerified: true },
    );
    if (!res.affected) throw new NotFoundException('Không tìm thấy người dùng');
    return res;
  }

  getUser = (id: string) => this.userRepository.findOneBy({ id });
}

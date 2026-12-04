import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateUserDto } from '@/users/dtos/create-user.dto';
import { Repository } from 'typeorm';
import { User } from '@/users/entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { PasswordService } from '@/password/password.service';
import { UpdateUserDto } from '@/users/dtos/update-user-dto';
import { isUniqueViolation } from '@/common/database/is-unique-violation';
import { StorageService } from '@/infrastructure/storage/storage.service';
import { UserResponseDto } from '@/users/dtos/user-reponse.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly usersRepository: Repository<User>,
    private readonly passwordManager: PasswordService,
    private readonly storageService: StorageService,
  ) {}

  async findUserById(id: string): Promise<User> {
    const user = await this.usersRepository.findOne({
      where: {
        id,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async findUserByIdWithAvatar(id: string): Promise<UserResponseDto> {
    const user = await this.findUserById(id);
    return this.mapUserWithAvatar(user);
  }

  async mapUserWithAvatar(user: User): Promise<UserResponseDto> {
    const avatarUrl = user?.avatarKey
      ? await this.storageService.getPresignedDownloadUrl(user?.avatarKey)
      : null;

    return { ...user, avatarUrl };
  }

  async findUserByEmail(email: string): Promise<User | null> {
    const user = await this.usersRepository.findOne({
      where: {
        email,
      },
    });
    return user;
  }

  async create(createUserDto: CreateUserDto) {
    const hashedPassword = await this.passwordManager.hash(
      createUserDto.password,
    );
    const user = this.usersRepository.create({
      email: createUserDto.email,
      name: createUserDto.name,
      password: hashedPassword,
    });

    let savedUser: User;

    try {
      savedUser = await this.usersRepository.save(user);
      return this.mapUserWithAvatar(savedUser);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('An user with this email already exists');
      }
      throw error;
    }
  }

  async update(userId: string, updateUserDto: UpdateUserDto) {
    const user = await this.findUserById(userId);
    const mergedUser = this.usersRepository.merge(user, updateUserDto);
    const savedUser = await this.usersRepository.save(mergedUser);
    return this.mapUserWithAvatar(savedUser);
  }

  async updateAvatar(userId: string, file: Express.Multer.File) {
    const user = await this.findUserById(userId);

    const key = await this.storageService.upload(
      file.buffer,
      `users/${userId}/avatar`,
      file.mimetype,
    );

    user.avatarKey = key;

    const savedUser = await this.usersRepository.save(user);

    return this.mapUserWithAvatar(savedUser);
  }
}

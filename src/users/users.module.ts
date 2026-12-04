import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersController } from '@/users/users.controller';
import { UsersService } from '@/users/users.service';
import { User } from '@/users/entities/user.entity';
import { StorageModule } from '@/infrastructure/storage/storage.module';
import { PasswordModule } from '@/password/password.module';

@Module({
  imports: [TypeOrmModule.forFeature([User]), StorageModule, PasswordModule],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}

import { PickType } from '@nestjs/swagger';
import { CreateUserDto } from '@/users/dtos/create-user.dto';

export class UpdateUserDto extends PickType(CreateUserDto, ['name']) {}

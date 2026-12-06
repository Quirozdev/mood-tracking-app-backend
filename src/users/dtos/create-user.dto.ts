import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsOptional,
  IsString,
  IsStrongPassword,
  MaxLength,
} from 'class-validator';

export class CreateUserDto {
  @IsEmail()
  @MaxLength(255)
  @Transform(({ value }: { value: string }) => value?.trim().toLowerCase())
  @ApiProperty({
    type: String,
    description: 'Email',
    example: 'test@email.com',
  })
  email!: string;

  @IsString()
  @MaxLength(255)
  @IsOptional()
  @ApiProperty({
    type: String,
    description: 'Name',
    example: 'John Doe',
    nullable: true,
  })
  name?: string | null;

  @IsStrongPassword({
    minLength: 8,
    minLowercase: 1,
    minUppercase: 1,
    minNumbers: 1,
    minSymbols: 1,
  })
  @MaxLength(55)
  @ApiProperty({
    type: String,
    description: 'Password',
    example: 'Password1234.',
  })
  password!: string;
}

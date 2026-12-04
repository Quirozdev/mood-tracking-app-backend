import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, MaxLength } from 'class-validator';

export class SignInDto {
  @IsEmail()
  @MaxLength(255)
  @Transform(({ value }: { value: string }) => value?.trim().toLowerCase())
  @ApiProperty({
    type: String,
    description: 'Email',
    example: 'test@email.com',
  })
  email!: string;

  @MaxLength(55)
  @ApiProperty({
    type: String,
    description: 'Password',
    example: 'Password1234.',
  })
  password!: string;
}

import { Module } from '@nestjs/common';
import { AuthController } from '@/auth/auth.controller';
import { AuthService } from '@/auth/auth.service';
import { UsersModule } from '@/users/users.module';
import { JwtModule, JwtSignOptions } from '@nestjs/jwt';
import { ConfigModule, ConfigType } from '@nestjs/config';
import jwtConfig from '@/config/jwt.config';
import { TokensService } from '@/auth/tokens.service';
import authConfig from '@/auth/auth.config';
import { PasswordModule } from '@/password/password.module';

@Module({
  imports: [
    ConfigModule.forFeature(authConfig),
    UsersModule,
    PasswordModule,
    JwtModule.registerAsync({
      inject: [jwtConfig.KEY],
      global: true,
      useFactory: (config: ConfigType<typeof jwtConfig>) => ({
        secret: config.accessTokenSecret as string,
        signOptions: {
          expiresIn: config.accessTokenExpiresIn as JwtSignOptions['expiresIn'],
        },
      }),
    }),
  ],
  providers: [AuthService, TokensService],
  controllers: [AuthController],
  exports: [AuthService],
})
export class AuthModule {}

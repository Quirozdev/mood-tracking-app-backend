import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Res,
  SerializeOptions,
} from '@nestjs/common';
import { AuthService } from '@/auth/auth.service';
import { SignInDto } from '@/auth/dtos/sign-in.dto';
import {
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { Cookies } from '@/common/decorators/cookies.decorator';
import { UserResponseDto } from '@/users/dtos/user-reponse.dto';
import { Auth } from '@/auth/decorators/auth.decorator';
import { CurrentUser } from '@/auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '@/auth/types/authenticated-user.type';
import { Throttle } from '@nestjs/throttler';
import authConfig from '@/auth/auth.config';
import type { ConfigType } from '@nestjs/config';
import { AccessTokenResponseDto } from '@/auth/dtos/access-token-response.dto';

@Controller('auth')
export class AuthController {
  constructor(
    @Inject(authConfig.KEY)
    private readonly config: ConfigType<typeof authConfig>,

    private readonly authService: AuthService,
  ) {}

  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 15, ttl: 180000 } })
  @Post('/login')
  @ApiOperation({ summary: 'Sign In' })
  @ApiOkResponse({
    description: 'Logged in successfully',
    type: AccessTokenResponseDto,
  })
  @ApiUnauthorizedResponse()
  async signIn(
    @Body() signInDto: SignInDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { accessToken, refreshToken } = await this.authService.signIn(
      signInDto.email,
      signInDto.password,
    );

    this.setRefreshTokenCookie(response, refreshToken);

    return { accessToken };
  }

  @HttpCode(HttpStatus.OK)
  @Post('/refresh-tokens')
  @ApiOperation({ summary: 'Refresh access and refresh tokens' })
  @ApiOkResponse({ type: AccessTokenResponseDto })
  @ApiUnauthorizedResponse()
  async refreshTokens(
    @Cookies('refreshToken') refreshToken: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ) {
    const tokens = await this.authService.refreshTokens(refreshToken);

    this.setRefreshTokenCookie(response, tokens.refreshToken);

    return { accessToken: tokens.accessToken };
  }

  @Auth()
  @Post('/logout')
  @ApiOperation({ summary: 'Log out' })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  logOut(@Res({ passthrough: true }) response: Response) {
    this.clearRefreshTokenCookie(response);
  }

  @Auth()
  @Get('/me')
  @ApiOperation({ summary: 'Get own profile' })
  @ApiOkResponse({ type: UserResponseDto })
  @SerializeOptions({ type: UserResponseDto })
  profile(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.getMe(user.sub);
  }

  private setRefreshTokenCookie(response: Response, refreshToken: string) {
    const cookieConfig = this.config.refreshTokenCookie;

    response.cookie(cookieConfig.name, refreshToken, cookieConfig.options);
  }

  private clearRefreshTokenCookie(response: Response) {
    const cookieConfig = this.config.refreshTokenCookie;

    response.clearCookie(cookieConfig.name, cookieConfig.options);
  }
}

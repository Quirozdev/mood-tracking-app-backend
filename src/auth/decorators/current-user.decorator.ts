import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthenticatedRequest } from '@/auth/types/authenticated-request.type';
import { AuthenticatedUser } from '@/auth/types/authenticated-user.type';

export const CurrentUser = createParamDecorator<
  keyof AuthenticatedUser | undefined
>((data, ctx: ExecutionContext) => {
  const request = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
  const user = request.user;
  return data ? user?.[data] : user;
});

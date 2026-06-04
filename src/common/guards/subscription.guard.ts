import { Injectable, ForbiddenException, CanActivate, ExecutionContext } from '@nestjs/common';
import { UsersService } from '../../modules/users/users.service';
import { SubscriptionStatus } from '../../modules/users/entities/user.entity';

@Injectable()
export class SubscriptionGuard implements CanActivate {
  constructor(private readonly usersService: UsersService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const user = context.switchToHttp().getRequest().user;
    if (!user) return false;
    if (user.subscriptionStatus === SubscriptionStatus.INFLUENCER ||
        user.subscriptionStatus === SubscriptionStatus.ACTIVE ||
        user.subscriptionStatus === SubscriptionStatus.TRIAL) {
      const expired = await this.usersService.isTrialExpired(user);
      if (user.subscriptionStatus === SubscriptionStatus.TRIAL && expired) {
        throw new ForbiddenException('Trial expired. Please subscribe to continue.');
      }
      return true;
    }
    throw new ForbiddenException('Subscription required.');
  }
}

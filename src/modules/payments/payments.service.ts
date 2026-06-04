import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { UsersService } from '../users/users.service';
import { SubscriptionStatus } from '../users/entities/user.entity';

@Injectable()
export class PaymentsService {
  private stripe: Stripe;

  constructor(
    private readonly config: ConfigService,
    private readonly usersService: UsersService,
  ) {
    this.stripe = new Stripe(config.get<string>('STRIPE_SECRET_KEY', ''), {
      apiVersion: '2024-06-20',
    });
  }

  async createOrRetrieveCustomer(userId: string): Promise<string> {
    const user = await this.usersService.findById(userId);
    if (user.stripeCustomerId) return user.stripeCustomerId;

    const customer = await this.stripe.customers.create({
      email: user.email,
      metadata: { userId },
    });

    await this.usersService.update(userId, {
      stripeCustomerId: customer.id,
    } as any);
    return customer.id;
  }

  async createSubscription(userId: string): Promise<{ clientSecret: string; subscriptionId: string }> {
    const customerId = await this.createOrRetrieveCustomer(userId);
    const priceId = this.config.get<string>('STRIPE_PRICE_ID_MONTHLY', '');

    const subscription = await this.stripe.subscriptions.create({
      customer: customerId,
      items: [{ price: priceId }],
      payment_behavior: 'default_incomplete',
      payment_settings: { save_default_payment_method: 'on_subscription' },
      expand: ['latest_invoice.payment_intent'],
    });

    const latestInvoice = subscription.latest_invoice as Stripe.Invoice;
    const paymentIntent = latestInvoice.payment_intent as Stripe.PaymentIntent;

    return {
      clientSecret: paymentIntent.client_secret ?? '',
      subscriptionId: subscription.id,
    };
  }

  async cancelSubscription(userId: string): Promise<void> {
    const user = await this.usersService.findById(userId);
    if (!user.stripeCustomerId) throw new NotFoundException('No subscription');

    const subscriptions = await this.stripe.subscriptions.list({
      customer: user.stripeCustomerId,
      status: 'active',
      limit: 1,
    });

    if (subscriptions.data.length === 0) {
      throw new BadRequestException('No active subscription');
    }

    await this.stripe.subscriptions.cancel(subscriptions.data[0].id);
    await this.usersService.update(userId, {
      subscriptionStatus: SubscriptionStatus.CANCELED,
    } as any);
  }

  async handleWebhook(rawBody: Buffer, signature: string): Promise<void> {
    const secret = this.config.get<string>('STRIPE_WEBHOOK_SECRET', '');
    let event: Stripe.Event;

    try {
      event = this.stripe.webhooks.constructEvent(rawBody, signature, secret);
    } catch {
      throw new BadRequestException('Invalid webhook signature');
    }

    switch (event.type) {
      case 'invoice.payment_succeeded': {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = invoice.customer as string;
        const user = await this.findUserByStripeCustomer(customerId);
        if (user) {
          const periodEnd = new Date(
            (invoice.lines.data[0]?.period?.end ?? 0) * 1000,
          );
          await this.usersService.update(user.id, {
            subscriptionStatus: SubscriptionStatus.ACTIVE,
            subscriptionExpiresAt: periodEnd,
          } as any);
        }
        break;
      }
      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription;
        const customerId = sub.customer as string;
        const user = await this.findUserByStripeCustomer(customerId);
        if (user) {
          await this.usersService.update(user.id, {
            subscriptionStatus: SubscriptionStatus.EXPIRED,
          } as any);
        }
        break;
      }
    }
  }

  private async findUserByStripeCustomer(customerId: string) {
    return this.usersService['userRepo'].findOne({
      where: { stripeCustomerId: customerId },
    });
  }

  async getStatus(userId: string) {
    const user = await this.usersService.findById(userId);
    const trialExpired = await this.usersService.isTrialExpired(user);
    return {
      status: user.subscriptionStatus,
      trialExpired,
      expiresAt: user.subscriptionExpiresAt,
    };
  }
}

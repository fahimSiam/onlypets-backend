import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { UsersService } from '../users/users.service';
import { SubscriptionStatus } from '../users/entities/user.entity';

// Mock the Stripe SDK with a controllable instance.
const stripeMock = {
  customers: { create: jest.fn() },
  subscriptions: { create: jest.fn(), list: jest.fn(), cancel: jest.fn() },
  webhooks: { constructEvent: jest.fn() },
};
jest.mock('stripe', () => ({
  __esModule: true,
  default: jest.fn(() => stripeMock),
}));

const config: Record<string, string> = {
  STRIPE_SECRET_KEY: 'sk_test_x',
  STRIPE_PRICE_ID_MONTHLY: 'price_x',
  STRIPE_WEBHOOK_SECRET: 'whsec_x',
};

describe('PaymentsService', () => {
  let service: PaymentsService;
  let usersService: any;

  beforeEach(async () => {
    jest.clearAllMocks();
    usersService = {
      findById: jest.fn(),
      update: jest.fn(),
      isTrialExpired: jest.fn(),
      userRepo: { findOne: jest.fn() },
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentsService,
        {
          provide: ConfigService,
          useValue: { get: (k: string, d?: string) => config[k] ?? d ?? '' },
        },
        { provide: UsersService, useValue: usersService },
      ],
    }).compile();
    service = module.get<PaymentsService>(PaymentsService);
  });

  describe('createOrRetrieveCustomer', () => {
    it('returns an existing stripe customer id without creating a new one', async () => {
      usersService.findById.mockResolvedValue({ id: 'u1', stripeCustomerId: 'cus_1' });
      const id = await service.createOrRetrieveCustomer('u1');
      expect(id).toBe('cus_1');
      expect(stripeMock.customers.create).not.toHaveBeenCalled();
    });

    it('creates and persists a customer when none exists', async () => {
      usersService.findById.mockResolvedValue({ id: 'u1', email: 'a@b.com', stripeCustomerId: null });
      stripeMock.customers.create.mockResolvedValue({ id: 'cus_new' });
      const id = await service.createOrRetrieveCustomer('u1');
      expect(id).toBe('cus_new');
      expect(usersService.update).toHaveBeenCalledWith('u1', { stripeCustomerId: 'cus_new' });
    });
  });

  describe('createSubscription', () => {
    it('returns the client secret from the latest invoice payment intent', async () => {
      usersService.findById.mockResolvedValue({ id: 'u1', email: 'a@b.com', stripeCustomerId: 'cus_1' });
      stripeMock.subscriptions.create.mockResolvedValue({
        id: 'sub_1',
        latest_invoice: { payment_intent: { client_secret: 'secret_123' } },
      });
      const result = await service.createSubscription('u1');
      expect(result).toEqual({ clientSecret: 'secret_123', subscriptionId: 'sub_1' });
    });
  });

  describe('cancelSubscription', () => {
    it('throws NotFoundException when the user has no stripe customer', async () => {
      usersService.findById.mockResolvedValue({ id: 'u1', stripeCustomerId: null });
      await expect(service.cancelSubscription('u1')).rejects.toThrow(NotFoundException);
    });

    it('throws BadRequestException when there is no active subscription', async () => {
      usersService.findById.mockResolvedValue({ id: 'u1', stripeCustomerId: 'cus_1' });
      stripeMock.subscriptions.list.mockResolvedValue({ data: [] });
      await expect(service.cancelSubscription('u1')).rejects.toThrow(BadRequestException);
    });

    it('cancels the active subscription and marks the user canceled', async () => {
      usersService.findById.mockResolvedValue({ id: 'u1', stripeCustomerId: 'cus_1' });
      stripeMock.subscriptions.list.mockResolvedValue({ data: [{ id: 'sub_1' }] });
      await service.cancelSubscription('u1');
      expect(stripeMock.subscriptions.cancel).toHaveBeenCalledWith('sub_1');
      expect(usersService.update).toHaveBeenCalledWith('u1', {
        subscriptionStatus: SubscriptionStatus.CANCELED,
      });
    });
  });

  describe('handleWebhook', () => {
    it('rejects an invalid signature', async () => {
      stripeMock.webhooks.constructEvent.mockImplementation(() => {
        throw new Error('bad sig');
      });
      await expect(
        service.handleWebhook(Buffer.from(''), 'sig'),
      ).rejects.toThrow(BadRequestException);
    });

    it('activates the subscription on invoice.payment_succeeded', async () => {
      stripeMock.webhooks.constructEvent.mockReturnValue({
        type: 'invoice.payment_succeeded',
        data: {
          object: {
            customer: 'cus_1',
            lines: { data: [{ period: { end: 1_700_000_000 } }] },
          },
        },
      });
      usersService.userRepo.findOne.mockResolvedValue({ id: 'u1' });
      await service.handleWebhook(Buffer.from(''), 'sig');
      expect(usersService.update).toHaveBeenCalledWith(
        'u1',
        expect.objectContaining({ subscriptionStatus: SubscriptionStatus.ACTIVE }),
      );
    });

    it('expires the subscription on customer.subscription.deleted', async () => {
      stripeMock.webhooks.constructEvent.mockReturnValue({
        type: 'customer.subscription.deleted',
        data: { object: { customer: 'cus_1' } },
      });
      usersService.userRepo.findOne.mockResolvedValue({ id: 'u1' });
      await service.handleWebhook(Buffer.from(''), 'sig');
      expect(usersService.update).toHaveBeenCalledWith('u1', {
        subscriptionStatus: SubscriptionStatus.EXPIRED,
      });
    });
  });

  describe('getStatus', () => {
    it('returns status, trial state and expiry', async () => {
      usersService.findById.mockResolvedValue({
        subscriptionStatus: SubscriptionStatus.TRIAL,
        subscriptionExpiresAt: null,
      });
      usersService.isTrialExpired.mockResolvedValue(false);
      const result = await service.getStatus('u1');
      expect(result).toEqual({
        status: SubscriptionStatus.TRIAL,
        trialExpired: false,
        expiresAt: null,
      });
    });
  });
});

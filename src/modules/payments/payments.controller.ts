import {
  Controller,
  Post,
  Delete,
  Get,
  Body,
  Headers,
  RawBodyRequest,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { Public } from '../../common/decorators/public.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaymentsService } from './payments.service';

@ApiTags('payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('subscribe')
  subscribe(@CurrentUser('id') userId: string) {
    return this.paymentsService
      .createSubscription(userId)
      .then((data) => ({ data }));
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Delete('cancel')
  cancel(@CurrentUser('id') userId: string) {
    return this.paymentsService
      .cancelSubscription(userId)
      .then(() => ({ data: { canceled: true } }));
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('status')
  status(@CurrentUser('id') userId: string) {
    return this.paymentsService
      .getStatus(userId)
      .then((data) => ({ data }));
  }

  @Public()
  @Post('webhook')
  webhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature: string,
  ) {
    return this.paymentsService
      .handleWebhook(req.rawBody ?? Buffer.alloc(0), signature)
      .then(() => ({ data: { received: true } }));
  }
}

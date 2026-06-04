import { Controller, Get, Post, Param, Body, Query, UseGuards, ParseUUIDPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { MessagesService } from './messages.service';

@ApiTags('messages')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('conversations')
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Get()
  list(@CurrentUser('id') userId: string) {
    return this.messagesService.getConversations(userId).then((data) => ({ data }));
  }

  @Post('with/:userId')
  startOrGet(
    @CurrentUser('id') userId: string,
    @Param('userId', ParseUUIDPipe) otherId: string,
  ) {
    return this.messagesService
      .getOrCreateConversation(userId, otherId)
      .then((data) => ({ data }));
  }

  @Get(':id/messages')
  messages(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @Query('page') page = 1,
  ) {
    return this.messagesService
      .getMessages(id, userId, +page)
      .then((data) => ({ data }));
  }

  @Post(':id/messages')
  send(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @Body() body: { content: string; type?: string },
  ) {
    return this.messagesService
      .sendMessage(id, userId, body as any)
      .then((data) => ({ data }));
  }
}

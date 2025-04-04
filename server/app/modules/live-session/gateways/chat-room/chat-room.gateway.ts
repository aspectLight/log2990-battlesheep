import { Injectable } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { ChatMessageRequestDto, ChatMessageResponseDto, ChatSocketEvent } from '@common/dtos/chat-event.dto';

@WebSocketGateway({
    cors: true,
})
@Injectable()
export class ChatRoomGateway {
    @WebSocketServer() private readonly server: Server;

    @SubscribeMessage(ChatSocketEvent.ChatMessageRequest)
    handleChatMessage(@ConnectedSocket() client: Socket, @MessageBody() data: ChatMessageRequestDto): void {
        const response: ChatMessageResponseDto = {
            chatMessage: data.chatMessage,
            senderId: client.id,
        };

        this.server.to(data.channelId).emit(ChatSocketEvent.ChatMessageResponse, response);
    }
}

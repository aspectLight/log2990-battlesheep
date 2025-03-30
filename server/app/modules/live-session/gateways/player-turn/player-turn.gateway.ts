import { Injectable } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import { Socket } from 'socket.io';

import { TurnConditionService } from '@app/modules/live-session/services/turn-condition/turn-condition.service';
import { PlayerEndTurnRequestDto, PlayerEndTurnResponseDto, PlayerSocketEvent } from '@common/dtos/player-event.dto';

@Injectable()
@WebSocketGateway({ cors: true })
export class PlayerTurnGateway {
    constructor(private readonly turnConditionService: TurnConditionService) {}

    @SubscribeMessage(PlayerSocketEvent.EndTurn)
    handleEndTurn(@ConnectedSocket() client: Socket, @MessageBody() request: PlayerEndTurnRequestDto): PlayerEndTurnResponseDto {
        return { success: this.turnConditionService.handleForwardTurn(request.channelId, request.playerId) };
    }
}

import { PlayerSocketEvent } from '@app/modules/live-session/dto/player.event-type';
import { PlayerEndTurnRequestDto } from '@app/modules/live-session/dto/requests/player-action.request.dto';
import { PlayerEndTurnResponseDto } from '@app/modules/live-session/dto/responses/player-action.response.dto';
import { TurnHandlerService } from '@app/modules/live-session/services/turn-handler.service';
import { Injectable, Logger, UsePipes, ValidationPipe } from '@nestjs/common';
import { ConnectedSocket, MessageBody, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

/**
 * Gateway for handling player turn actions via WebSockets
 */
@UsePipes(new ValidationPipe({ transform: true }))
@WebSocketGateway({
    cors: true,
})
@Injectable()
export class PlayerTurnGateway implements OnGatewayInit {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(PlayerTurnGateway.name);

    constructor(private readonly turnHandlerService: TurnHandlerService) {}

    /**
     * Handle player request to forward their turn
     * @param client The socket client
     * @param forwardRequest The forward turn request data
     * @returns Response indicating success or failure
     */
    @SubscribeMessage(PlayerSocketEvent.EndTurn)
    handleForwardTurn(@ConnectedSocket() client: Socket, @MessageBody() forwardRequest: PlayerEndTurnRequestDto): PlayerEndTurnResponseDto {
        this.logger.log(`Received forward turn request from player ${forwardRequest.playerId} in channel ${forwardRequest.channelId}`);

        const success = this.turnHandlerService.handleForwardTurn(forwardRequest.channelId, forwardRequest.playerId);

        const response: PlayerEndTurnResponseDto = {
            success,
        };

        return response;
    }

    /**
     * Called after gateway initialization
     */
    afterInit(): void {
        this.logger.log('PlayerTurnGateway initialized');
    }
}

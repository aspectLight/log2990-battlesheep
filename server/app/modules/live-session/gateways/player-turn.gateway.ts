import { Injectable, Logger, UsePipes, ValidationPipe } from '@nestjs/common';
import { ConnectedSocket, MessageBody, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { TurnHandlerService } from '@app/modules/live-session/services/turn-handler.service';

import { PlayerEndTurnRequestDto, PlayerEndTurnResponseDto, PlayerSocketEvent } from '@common/dto/player-event.dto';

@UsePipes(new ValidationPipe({ transform: true }))
@WebSocketGateway({
    cors: true,
})
@Injectable()
export class PlayerTurnGateway implements OnGatewayInit {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(PlayerTurnGateway.name);

    constructor(private readonly turnHandlerService: TurnHandlerService) {}

    @SubscribeMessage(PlayerSocketEvent.EndTurn)
    handleEndTurn(@ConnectedSocket() client: Socket, @MessageBody() endTurnRequest: PlayerEndTurnRequestDto): PlayerEndTurnResponseDto {
        try {
            this.logger.log(`Received end turn request from player ${endTurnRequest.playerId} in channel ${endTurnRequest.channelId}`);

            const validationResult = this.validateEndTurnRequest(endTurnRequest);
            if (!validationResult.isValid) {
                this.logger.warn(`Invalid end turn request: ${validationResult.message}`);
                return { success: false };
            }

            const success = this.processEndTurnRequest(endTurnRequest);

            return this.createEndTurnResponse(success);
        } catch (error) {
            this.handleError(`Error processing end turn request for player ${endTurnRequest.playerId}`, error);
            return { success: false };
        }
    }

    afterInit(): void {
        this.logger.log('PlayerTurnGateway initialized');
    }

    private validateEndTurnRequest(request: PlayerEndTurnRequestDto): { isValid: boolean; message?: string } {
        if (!request.channelId) {
            return { isValid: false, message: 'Missing channelId' };
        }

        if (!request.playerId) {
            return { isValid: false, message: 'Missing playerId' };
        }

        return { isValid: true };
    }

    private processEndTurnRequest(request: PlayerEndTurnRequestDto): boolean {
        try {
            const success = this.turnHandlerService.handleForwardTurn(request.channelId, request.playerId);

            if (success) {
                this.logger.log(`Successfully ended turn for player ${request.playerId} in channel ${request.channelId}`);
            } else {
                this.logger.warn(`Failed to end turn for player ${request.playerId} in channel ${request.channelId}`);
            }

            return success;
        } catch (error) {
            this.handleError(`Error in turn handler service for player ${request.playerId}`, error);
            return false;
        }
    }

    private createEndTurnResponse(success: boolean): PlayerEndTurnResponseDto {
        return { success };
    }

    private handleError(message: string, error: unknown): void {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        this.logger.error(`${message}: ${errorMessage}`);

        if (error instanceof Error && error.stack) {
            this.logger.error(error.stack);
        } else {
            this.logger.error('No stack trace available');
        }
    }
}

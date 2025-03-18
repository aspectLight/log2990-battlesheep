import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit, UsePipes, ValidationPipe } from '@nestjs/common';
import { ConnectedSocket, MessageBody, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { TurnHandlerService } from '@app/modules/live-session/services/turn-handler.service';

import { ValidationResult } from '@app/modules/live-session/interfaces/player-turn.interface';
import { PlayerEndTurnRequestDto, PlayerEndTurnResponseDto, PlayerSocketEvent } from '@common/dtos/player-event.dto';

@UsePipes(new ValidationPipe({ transform: true }))
@WebSocketGateway({
    cors: true,
})
@Injectable()
export class PlayerTurnGateway implements OnGatewayInit, OnModuleDestroy, OnModuleInit {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(PlayerTurnGateway.name);

    @Inject(TurnHandlerService)
    private readonly turnHandlerService: TurnHandlerService;

    @SubscribeMessage(PlayerSocketEvent.EndTurn)
    handleEndTurn(@ConnectedSocket() client: Socket, @MessageBody() endTurnRequest: PlayerEndTurnRequestDto): PlayerEndTurnResponseDto {
        try {
            this.logEndTurnRequest(endTurnRequest);

            const validationResult = this.validateEndTurnRequest(endTurnRequest);
            if (!validationResult.isValid) {
                this.logValidationFailure(validationResult.message);
                return this.createEndTurnResponse(false);
            }

            const success = this.processEndTurnRequest(endTurnRequest);
            return this.createEndTurnResponse(success);
        } catch (error) {
            this.handleError(`Error processing end turn request for player ${endTurnRequest.playerId}`, error);
            return this.createEndTurnResponse(false);
        }
    }

    onModuleInit(): void {
        try {
            this.logger.log('PlayerTurnGateway initializing...');
        } catch (error) {
            this.handleError('Error during PlayerTurnGateway initialization', error);
        }
    }

    onModuleDestroy(): void {
        try {
            this.logger.log('PlayerTurnGateway resources cleaned up');
        } catch (error) {
            this.handleError('Error during PlayerTurnGateway cleanup', error);
        }
    }

    afterInit(): void {
        this.logger.log('PlayerTurnGateway initialized');
    }

    private logEndTurnRequest(request: PlayerEndTurnRequestDto): void {
        this.logger.log(`Received end turn request from player ${request.playerId} in channel ${request.channelId}`);
    }

    private logValidationFailure(message?: string): void {
        this.logger.warn(`Invalid end turn request: ${message}`);
    }

    private validateEndTurnRequest(request: PlayerEndTurnRequestDto): ValidationResult {
        if (!this.isChannelIdValid(request.channelId)) {
            return { isValid: false, message: 'Missing channelId' };
        }

        if (!this.isPlayerIdValid(request.playerId)) {
            return { isValid: false, message: 'Missing playerId' };
        }

        return { isValid: true };
    }

    private isChannelIdValid(channelId: string): boolean {
        return !!channelId;
    }

    private isPlayerIdValid(playerId: string): boolean {
        return !!playerId;
    }

    private processEndTurnRequest(request: PlayerEndTurnRequestDto): boolean {
        try {
            const success = this.endPlayerTurn(request.channelId, request.playerId);
            if (success) {
                this.logEndTurnSuccess(request.playerId, request.channelId);
            } else {
                this.logEndTurnFailure(request.playerId, request.channelId);
            }
            return success;
        } catch (error) {
            this.handleError(`Error in turn handler service for player ${request.playerId}`, error);
            return false;
        }
    }

    private endPlayerTurn(channelId: string, playerId: string): boolean {
        return this.turnHandlerService.handleForwardTurn(channelId, playerId);
    }

    private logEndTurnSuccess(playerId: string, channelId: string): void {
        this.logger.log(`Successfully ended turn for player ${playerId} in channel ${channelId}`);
    }

    private logEndTurnFailure(playerId: string, channelId: string): void {
        this.logger.warn(`Failed to end turn for player ${playerId} in channel ${channelId}`);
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

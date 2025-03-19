import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
import { DebugModeChangedEventDto, DebugModeEventType, DebugModeToggleRequestDto, DebugModeToggleResponseDto } from '@common/dtos/debug-event.dto';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
    cors: true,
})
@Injectable()
export class DebugModeGateway {
    @WebSocketServer() private readonly server: Server;

    @Inject() private readonly sessionOrchestrator: LiveSessionOrchestrator;

    private readonly logger = new Logger(DebugModeGateway.name);

    @SubscribeMessage(DebugModeEventType.ToggleDebugMode)
    handleToggleDebugMode(@ConnectedSocket() client: Socket, @MessageBody() data: DebugModeToggleRequestDto): DebugModeToggleResponseDto {
        try {
            const { channelId, enabled } = data;
            const playerId = client.id;

            this.logger.log(`Player ${playerId} attempting to toggle debug mode to ${enabled} for session ${channelId}`);

            const validationResult = this.validateSessionAndPermissions(channelId, playerId);
            if (!validationResult.success) {
                return validationResult;
            }

            this.updateSessionDebugMode(channelId, enabled);
            this.broadcastDebugModeChange(channelId, enabled);

            return {
                success: true,
                debugModeEnabled: enabled,
            };
        } catch (error) {
            return this.handleError(error);
        }
    }

    private validateSessionAndPermissions(channelId: string, playerId: string): DebugModeToggleResponseDto {
        const session = this.sessionOrchestrator.getSession(channelId);

        if (!session) {
            return this.createErrorResponse(`Session ${channelId} not found`);
        }

        if (session.hostId !== playerId) {
            return this.createErrorResponse('Only the session admin can toggle debug mode');
        }

        return { success: true };
    }

    private updateSessionDebugMode(channelId: string, enabled: boolean): void {
        const session = this.sessionOrchestrator.getSession(channelId);
        session.state.debugModeEnabled = enabled;

        this.logger.log(`Debug mode ${enabled ? 'enabled' : 'disabled'} for session ${channelId}`);
    }

    private broadcastDebugModeChange(channelId: string, enabled: boolean): void {
        const event: DebugModeChangedEventDto = {
            channelId,
            debugModeEnabled: enabled,
        };

        this.server.to(channelId).emit(DebugModeEventType.DebugModeChanged, event);
        this.logger.log(`Broadcasted debug mode change (${enabled}) to all clients in session ${channelId}`);
    }

    private handleError(error: unknown): DebugModeToggleResponseDto {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        this.logger.error(`Error toggling debug mode: ${errorMessage}`);
        return this.createErrorResponse('An error occurred while toggling debug mode');
    }

    private createErrorResponse(message: string): DebugModeToggleResponseDto {
        this.logger.warn(message);
        return {
            success: false,
        };
    }
}

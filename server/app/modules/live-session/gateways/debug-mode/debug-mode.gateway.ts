import { Injectable } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { safeAsync } from '@app/modules/live-session/utils/async-utils';
import { DebugModeChangedEventDto, DebugModeEventType, DebugModeToggleRequestDto, DebugModeToggleResponseDto } from '@common/dtos/debug-event.dto';

@WebSocketGateway({
    cors: true,
})
@Injectable()
export class DebugModeGateway {
    @WebSocketServer() private readonly server: Server;

    constructor(private readonly sessionOrchestrator: LiveSessionOrchestrator) {}

    @SubscribeMessage(DebugModeEventType.ToggleDebugMode)
    async handleToggleDebugMode(
        @ConnectedSocket() client: Socket,
        @MessageBody() data: DebugModeToggleRequestDto,
    ): Promise<DebugModeToggleResponseDto> {
        const { channelId, enabled } = data;

        const result = await safeAsync(async () => this.processToggleDebugMode(channelId, enabled));

        if (result.error) {
            return { success: false };
        }

        return result.data;
    }

    private async processToggleDebugMode(channelId: string, enabled: boolean): Promise<DebugModeToggleResponseDto> {
        const session = this.sessionOrchestrator.getSession(channelId);

        session.state.debugModeEnabled = enabled;
        this.broadcastDebugModeChange(channelId, enabled);

        return {
            success: true,
            debugModeEnabled: enabled,
        };
    }

    private broadcastDebugModeChange(channelId: string, enabled: boolean): void {
        const event: DebugModeChangedEventDto = {
            channelId,
            debugModeEnabled: enabled,
        };

        this.server.to(channelId).emit(DebugModeEventType.DebugModeChanged, event);
    }
}

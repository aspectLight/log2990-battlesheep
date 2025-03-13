import { CombatSocketEvent } from '@app/modules/live-session/dto/combat.event-type';
import { CombatInitializeRequestDto } from '@app/modules/live-session/dto/requests/combat.request.dto';
import { CombatInitializeResponseDto, CombatResponseStatus } from '@app/modules/live-session/dto/responses/combat.response.dto';
import { GameStateGateway } from '@app/modules/live-session/gateways/game-state.gateway';
import { CombatService } from '@app/modules/live-session/services/combat.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
import { Injectable, Logger, UsePipes, ValidationPipe } from '@nestjs/common';
import { ConnectedSocket, MessageBody, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

const REQUIRED_COMBAT_WINS = 3;

@UsePipes(new ValidationPipe({ transform: true }))
@WebSocketGateway({
    cors: true,
})
@Injectable()
export class CombatLifecycleGateway implements OnGatewayInit {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(CombatLifecycleGateway.name);

    constructor(
        private readonly combatService: CombatService,
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
        private readonly gameStateGateway: GameStateGateway,
    ) {}

    /**
     * Handle a combat initialization request
     */
    @SubscribeMessage(CombatSocketEvent.Initialize)
    handleCombatInitialization(
        @ConnectedSocket() client: Socket,
        @MessageBody() combatData: CombatInitializeRequestDto,
    ): CombatInitializeResponseDto {
        const { attackerId, defenderId, channelId } = combatData;
        this.logger.log(`Received combat initialization request: ${attackerId} -> ${defenderId} in channel ${channelId}`);

        try {
            if (!this.validateCombatRequest(attackerId, defenderId)) {
                return {
                    status: CombatResponseStatus.InvalidRequest,
                };
            }

            const session = this.sessionOrchestrator.getSession(channelId);
            if (!session) {
                this.logger.warn(`Session ${channelId} not found`);
                return {
                    status: CombatResponseStatus.InvalidRequest,
                };
            }

            const attacker = session.participants.find((p) => p.id === attackerId);
            const defender = session.participants.find((p) => p.id === defenderId);

            if (!attacker || !defender) {
                this.logger.warn(`Attacker ${attackerId} or defender ${defenderId} not found in session ${channelId}`);
                return {
                    status: CombatResponseStatus.InvalidRequest,
                };
            }

            if (attacker.hasAbandoned || defender.hasAbandoned) {
                this.logger.warn(`Attacker ${attackerId} or defender ${defenderId} has abandoned the game`);
                return {
                    status: CombatResponseStatus.InvalidRequest,
                };
            }

            this.logger.log(`Processing combat between ${attackerId} and ${defenderId}`);
            const combatResult = this.combatService.processCombat(attacker, defender, channelId, session.participants);

            const hasReachedWinThreshold = combatResult.attacker.combatsWon >= REQUIRED_COMBAT_WINS;

            if (hasReachedWinThreshold) {
                this.logger.log(`Player ${attackerId} has won ${combatResult.attacker.combatsWon} combats, ending game`);
                this.handleGameEnd(channelId, attackerId);
            }

            return {
                status: CombatResponseStatus.Success,
                attackerId,
                defenderId,
            };
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            this.logger.error(`Error processing combat initiation: ${errorMessage}`, error instanceof Error ? error.stack : '');

            return {
                status: CombatResponseStatus.ServerError,
            };
        }
    }

    afterInit(): void {
        this.logger.log('Combat Lifecycle Gateway initialized');
    }

    /**
     * Validates the combat request
     */
    private validateCombatRequest(attackerId: string, defenderId: string): boolean {
        if (attackerId === defenderId) {
            this.logger.warn(`Attacker and defender cannot be the same player: ${attackerId}`);
            return false;
        }

        return true;
    }

    /**
     * Handle game end when a player has won the required number of combats
     */
    private handleGameEnd(channelId: string, winnerId: string): void {
        this.gameStateGateway.handleGameEndByCombat(channelId, winnerId);
    }
}

import { Injectable, Logger, UsePipes, ValidationPipe } from '@nestjs/common';
import { ConnectedSocket, MessageBody, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { CombatService } from '@app/modules/live-session/services/combat.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
import {
    CombatCompletedEventDto,
    CombatInitializeRequestDto,
    CombatInitializeResponseDto,
    CombatResponseStatus,
    CombatSocketEvent,
} from '@common/dto/combat-event.dto';
import { GameEndReason } from '@common/dto/game-event.dto';
import { GameEndGateway } from './game-end.gateway';

/**
 * @interface CombatParticipants
 * @description The players involved in a combat scenario
 */
interface CombatParticipants {
    readonly attackerId: string;
    readonly defenderId: string;
    readonly channelId: string;
}

/**
 * @interface CombatValidationResult
 * @description Result of combat request validation
 */
interface CombatValidationResult {
    readonly isValid: boolean;
    readonly response?: CombatInitializeResponseDto;
    readonly errorMessage?: string;
}

/**
 * @interface SessionValidationResult
 * @description Result of session validation for combat
 */
interface SessionValidationResult {
    readonly isValid: boolean;
    readonly response?: CombatInitializeResponseDto;
    readonly errorMessage?: string;
}

/**
 * @interface CombatProcessResult
 * @description Result of processing combat between two players
 */
interface CombatProcessResult {
    readonly success: boolean;
    readonly winnerId?: string;
    readonly loserId?: string;
    readonly response: CombatInitializeResponseDto;
}

/**
 * @interface BroadcastParams
 * @description Parameters for broadcasting combat results
 */
interface BroadcastParams {
    readonly channelId: string;
    readonly winnerId: string;
    readonly loserId: string;
}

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
        private readonly gameEndGateway: GameEndGateway,
    ) {}

    @SubscribeMessage(CombatSocketEvent.Initialize)
    handleCombatInitialization(
        @ConnectedSocket() client: Socket,
        @MessageBody() combatData: CombatInitializeRequestDto,
    ): CombatInitializeResponseDto {
        try {
            const { defenderId, channelId } = combatData;
            const attackerId = client.id;

            this.logger.log(`Received combat initialization request: ${attackerId} -> ${defenderId} in channel ${channelId}`);

            const participants: CombatParticipants = {
                attackerId,
                defenderId,
                channelId,
            };

            const validationResult = this.validateCombatRequest(participants);
            if (!validationResult.isValid) {
                this.logger.warn(`Combat validation failed: ${validationResult.errorMessage}`);
                return validationResult.response;
            }

            const sessionResult = this.validateSessionAndParticipants(participants);
            if (!sessionResult.isValid) {
                this.logger.warn(`Session validation failed: ${sessionResult.errorMessage}`);
                return sessionResult.response;
            }

            const combatResult = this.processCombat(participants);

            this.combatResultBroadcast(participants.channelId, combatResult.winnerId, combatResult.loserId);

            return combatResult.response;
        } catch (error) {
            return this.handleError('Error processing combat initiation', error);
        }
    }

    afterInit(): void {
        this.logger.log('Combat Lifecycle Gateway initialized');
    }

    private validateCombatRequest(participants: CombatParticipants): CombatValidationResult {
        const { attackerId, defenderId } = participants;

        if (attackerId === defenderId) {
            return {
                isValid: false,
                errorMessage: `Attacker and defender cannot be the same player: ${attackerId}`,
                response: {
                    status: CombatResponseStatus.SamePlayerError,
                },
            };
        }

        return {
            isValid: true,
        };
    }

    private validateSessionAndParticipants(participants: CombatParticipants): SessionValidationResult {
        const { attackerId, defenderId, channelId } = participants;

        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            return {
                isValid: false,
                errorMessage: `Session ${channelId} not found`,
                response: {
                    status: CombatResponseStatus.SessionNotFound,
                },
            };
        }

        const attacker = session.participants.find((p) => p.id === attackerId);
        const defender = session.participants.find((p) => p.id === defenderId);

        if (!attacker || !defender) {
            return {
                isValid: false,
                errorMessage: `Attacker ${attackerId} or defender ${defenderId} not found in session ${channelId}`,
                response: {
                    status: CombatResponseStatus.PlayerNotFound,
                },
            };
        }

        if (attacker.hasAbandoned || defender.hasAbandoned) {
            return {
                isValid: false,
                errorMessage: `Attacker ${attackerId} or defender ${defenderId} has abandoned the game`,
                response: {
                    status: CombatResponseStatus.PlayerAbandoned,
                },
            };
        }

        if (attacker.actionsPerRound <= 0) {
            return {
                isValid: false,
                errorMessage: `Attacker ${attackerId} or defender ${defenderId} has no actions per round`,
                response: {
                    status: CombatResponseStatus.PlayerNoActions,
                },
            };
        }

        return {
            isValid: true,
        };
    }

    private processCombat(participants: CombatParticipants): CombatProcessResult {
        const { attackerId, defenderId, channelId } = participants;

        this.logger.log(`Processing combat between ${attackerId} and ${defenderId}`);

        const session = this.sessionOrchestrator.getSession(channelId);
        const attacker = session.participants.find((p) => p.id === attackerId);
        const defender = session.participants.find((p) => p.id === defenderId);

        const combatResult = this.combatService.processCombat(attacker, defender, channelId, session.participants);

        return {
            success: true,
            winnerId: combatResult.winnerId,
            loserId: defenderId,
            response: {
                status: CombatResponseStatus.Success,
                defenderId,
            },
        };
    }

    private combatResultBroadcast(channelId: string, winnerId: string, loserId: string): void {
        this.broadcastCombatResult({
            channelId,
            winnerId,
            loserId,
        });

        this.checkForWinCondition(channelId, winnerId);
    }

    private broadcastCombatResult(params: BroadcastParams): void {
        const { channelId, winnerId, loserId } = params;

        const combatCompletedEvent: CombatCompletedEventDto = {
            channelId,
            winnerId,
            loserId,
        };

        this.logger.log(`Broadcasting combat result: ${winnerId} defeated ${loserId} in channel ${channelId}`);
        this.server.to(channelId).emit(CombatSocketEvent.Completed, combatCompletedEvent);
    }

    private checkForWinCondition(channelId: string, playerId: string): void {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) return;

        const player = session.participants.find((p) => p.id === playerId);
        if (!player) return;

        const hasReachedWinThreshold = player.combatsWon >= REQUIRED_COMBAT_WINS;

        if (hasReachedWinThreshold) {
            this.logger.log(`Player ${playerId} has won ${player.combatsWon} combats, ending game`);
            this.handleGameEnd(channelId, playerId);
        }
    }

    private handleGameEnd(channelId: string, winnerId: string): void {
        this.gameEndGateway.handleGameEndByCombat({
            channelId,
            winnerId,
            reason: GameEndReason.CombatDomination,
        });
    }

    private handleError(message: string, error: unknown): CombatInitializeResponseDto {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        this.logger.error(`${message}: ${errorMessage}`);

        if (error instanceof Error && error.stack) {
            this.logger.error(error.stack);
        } else {
            this.logger.error('No stack trace available');
        }

        return {
            status: CombatResponseStatus.ServerError,
        };
    }
}

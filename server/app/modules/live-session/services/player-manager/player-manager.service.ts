import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class PlayerManager {
    private readonly logger = new Logger(PlayerManager.name);

    constructor(private readonly sessionOrchestrator: LiveSessionOrchestrator) {}

    updateAttributes(channelId: string, playerId: string, attributeChanges: Partial<Record<Attribute, number>>): boolean {
        if (Object.keys(attributeChanges).length === 0) {
            return false;
        }

        return this.sessionOrchestrator.updateSession(channelId, (session) => {
            const player = this.findParticipant(session, playerId);

            if (!player) {
                this.logger.warn(`Player ${playerId} not found in session ${channelId}`);
                return;
            }

            let hasChanged = false;
            Object.entries(attributeChanges).forEach(([attribute, change]) => {
                if (change === 0) return;

                const typedAttribute = attribute as Attribute;
                const currentValue = player.attributes[typedAttribute];
                const maxValue = player.maxAttributes[typedAttribute];
                const newValue = Math.max(0, Math.min(maxValue, currentValue + change));

                if (newValue !== currentValue) {
                    player.attributes[typedAttribute] = newValue;
                    hasChanged = true;
                }
            });

            if (hasChanged) {
                this.logger.log(`Updated attributes for player ${playerId}`);
            }
            return session;
        });
    }

    updateMovementPoints(channelId: string, playerId: string, newPoints: number): boolean {
        return this.sessionOrchestrator.updateSession(channelId, (session) => {
            const player = this.findParticipant(session, playerId);

            if (!player) {
                this.logger.warn(`Player ${playerId} not found in session ${channelId}`);
                return;
            }

            const sanitizedPoints = Math.max(0, newPoints);
            if (player.attributes[Attribute.Speed] === sanitizedPoints) {
                return session;
            }

            player.attributes[Attribute.Speed] = sanitizedPoints;
            this.logger.log(`Updated movement points for player ${playerId}`);
            return session;
        });
    }

    updatePosition(channelId: string, playerId: string, newPosition: GridCoordinate): boolean {
        return this.sessionOrchestrator.updateSession(channelId, (session) => {
            const player = this.findParticipant(session, playerId);

            if (!player) {
                this.logger.warn(`Player ${playerId} not found in session ${channelId}`);
                return;
            }

            if (player.position.row === newPosition.row && player.position.col === newPosition.col) {
                this.logger.debug(`Position for player ${playerId} unchanged, skipping update`);
                return session;
            }

            player.position = newPosition;
            this.logger.log(`Updated position for player ${playerId} to (${newPosition.row}, ${newPosition.col})`);
            return session;
        });
    }

    markPlayerAbandoned(channelId: string, playerId: string): boolean {
        return this.sessionOrchestrator.updateSession(channelId, (session) => {
            const playerIndex = session.participants.findIndex((p) => p.id === playerId);

            if (playerIndex === -1) {
                this.logger.warn(`Player ${playerId} not found in session ${channelId}`);
                return session;
            }

            if (session.participants[playerIndex].hasAbandoned) {
                return session;
            }

            const updatedPlayer = {
                ...session.participants[playerIndex],
                hasAbandoned: true,
            };

            session.participants[playerIndex] = updatedPlayer;

            session.state.activeParticipantCount = session.participants.filter((p) => !p.hasAbandoned).length;

            this.logger.log(`Marked player ${playerId} as abandoned`);
            return session;
        });
    }

    incrementCombatsWon(channelId: string, playerId: string): boolean {
        return this.sessionOrchestrator.updateSession(channelId, (session) => {
            const playerIndex = session.participants.findIndex((p) => p.id === playerId);

            if (playerIndex === -1) {
                this.logger.warn(`Player ${playerId} not found in session ${channelId}`);
                return session;
            }

            const player = session.participants[playerIndex];

            const updatedPlayer = {
                ...player,
                combatsWon: player.combatsWon + 1,
            };

            session.participants[playerIndex] = updatedPlayer;

            this.logger.log(`Incremented combats won for player ${playerId}`);
            return session;
        });
    }

    decrementActionsPerRound(channelId: string, playerId: string): boolean {
        return this.sessionOrchestrator.updateSession(channelId, (session) => {
            const player = this.findParticipant(session, playerId);

            if (!player) {
                this.logger.warn(`Player ${playerId} not found in session ${channelId}`);
                return;
            }

            if (player.actionsPerRound === 0) {
                return session;
            }

            player.actionsPerRound--;

            this.logger.log(`Decremented actions per round for player ${playerId}`);
            return session;
        });
    }

    updateActionsPerRound(channelId: string, playerId: string, actionsCount: number): boolean {
        return this.sessionOrchestrator.updateSession(channelId, (session) => {
            const player = this.findParticipant(session, playerId);

            if (!player) {
                this.logger.warn(`Player ${playerId} not found in session ${channelId}`);
                return;
            }

            player.actionsPerRound = actionsCount;

            this.logger.log(`Updated actions per round for player ${playerId} to ${actionsCount}`);
            return session;
        });
    }

    getPlayer(channelId: string, playerId: string): SessionParticipant | null {
        const session = this.sessionOrchestrator.getSession(channelId);

        if (!session) {
            this.logger.warn(`Session ${channelId} not found`);
            return null;
        }

        const player = this.findParticipant(session, playerId);

        if (!player) {
            this.logger.warn(`Player ${playerId} not found in session ${channelId}`);
            return null;
        }

        return player;
    }

    private findParticipant(session: LiveSession, playerId: string): SessionParticipant | undefined {
        return session.participants.find((p) => p.id === playerId);
    }
}

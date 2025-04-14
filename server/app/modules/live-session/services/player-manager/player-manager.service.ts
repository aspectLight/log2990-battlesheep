import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Injectable } from '@nestjs/common';

@Injectable()
export class PlayerManager {
    constructor(private readonly sessionOrchestrator: LiveSessionOrchestrator) {}

    updateAttributes(channelId: string, playerId: string, attributeChanges: Partial<Record<Attribute, number>>): boolean {
        if (Object.keys(attributeChanges).length === 0) {
            return false;
        }

        return this.sessionOrchestrator.updateSession(channelId, (session) => {
            const player = this.findParticipant(session, playerId);

            if (!player) {
                return;
            }

            Object.entries(attributeChanges).forEach(([attribute, change]) => {
                if (change === 0) return;

                const typedAttribute = attribute as Attribute;
                const currentValue = player.attributes[typedAttribute];
                const maxValue = player.maxAttributes[typedAttribute];
                const newValue = Math.max(0, Math.min(maxValue, currentValue + change));

                if (newValue !== currentValue) {
                    player.attributes[typedAttribute] = newValue;
                }
            });

            return session;
        });
    }

    updateMovementPoints(channelId: string, playerId: string, newPoints: number): boolean {
        return this.sessionOrchestrator.updateSession(channelId, (session) => {
            const player = this.findParticipant(session, playerId);

            if (!player) {
                return;
            }

            const sanitizedPoints = Math.max(0, newPoints);
            if (player.attributes[Attribute.Speed] === sanitizedPoints) {
                return session;
            }

            player.attributes[Attribute.Speed] = sanitizedPoints;
            return session;
        });
    }

    updatePosition(channelId: string, playerId: string, newPosition: GridCoordinate): boolean {
        return this.sessionOrchestrator.updateSession(channelId, (session) => {
            const player = this.findParticipant(session, playerId);

            if (!player) {
                return;
            }

            if (player.position.row === newPosition.row && player.position.col === newPosition.col) {
                return session;
            }

            player.position = newPosition;
            return session;
        });
    }

    markPlayerAbandoned(channelId: string, playerId: string): boolean {
        return this.sessionOrchestrator.updateSession(channelId, (session) => {
            const playerIndex = session.participants.findIndex((p) => p.id === playerId);

            if (playerIndex === -1) {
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

            return session;
        });
    }

    incrementCombatsWon(channelId: string, playerId: string): boolean {
        return this.sessionOrchestrator.updateSession(channelId, (session) => {
            const playerIndex = session.participants.findIndex((p) => p.id === playerId);

            if (playerIndex === -1) {
                return session;
            }

            const player = session.participants[playerIndex];

            const updatedPlayer = {
                ...player,
                combatsWon: player.combatsWon + 1,
            };

            session.participants[playerIndex] = updatedPlayer;

            return session;
        });
    }

    decrementActionsPerRound(channelId: string, playerId: string): boolean {
        return this.sessionOrchestrator.updateSession(channelId, (session) => {
            const player = this.findParticipant(session, playerId);

            if (!player) {
                return;
            }

            if (player.actionsPerRound === 0) {
                return session;
            }

            player.actionsPerRound--;

            return session;
        });
    }

    updateActionsPerRound(channelId: string, playerId: string, actionsCount: number): boolean {
        return this.sessionOrchestrator.updateSession(channelId, (session) => {
            const player = this.findParticipant(session, playerId);

            if (!player) {
                return;
            }

            player.actionsPerRound = actionsCount;

            return session;
        });
    }

    getPlayer(channelId: string, playerId: string): SessionParticipant | null {
        const session = this.sessionOrchestrator.getSession(channelId);

        if (!session) {
            return null;
        }

        const player = this.findParticipant(session, playerId);

        if (!player) {
            return null;
        }

        return player;
    }

    private findParticipant(session: LiveSession, playerId: string): SessionParticipant | undefined {
        return session.participants.find((p) => p.id === playerId);
    }
}

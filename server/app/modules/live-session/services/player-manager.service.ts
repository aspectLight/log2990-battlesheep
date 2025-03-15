import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { Attribute } from '@common/enums/attribute.enum';
import { Injectable, Logger } from '@nestjs/common';
import { LiveSessionOrchestrator } from './live-session-orchestrator.service';

/**
 * Service responsible for managing player state modifications
 */
@Injectable()
export class PlayerManager {
    private readonly logger = new Logger(PlayerManager.name);

    constructor(private readonly sessionOrchestrator: LiveSessionOrchestrator) {}

    /**
     * Updates a participant's attributes
     * @param channelId The session channel ID
     * @param playerId The player ID
     * @param attributeChanges Record of attribute changes to apply
     * @returns True if the update was successful, false otherwise
     */
    updateAttributes(channelId: string, playerId: string, attributeChanges: Partial<Record<Attribute, number>>): boolean {
        if (Object.keys(attributeChanges).length === 0) {
            return false;
        }

        return this.sessionOrchestrator.updateSession(channelId, (session) => {
            const player = this.findParticipant(session, playerId);

            if (!player) {
                this.logger.warn(`Player ${playerId} not found in session ${channelId}`);
                return session;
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

    /**
     * Updates a player's movement points
     * @param channelId The session channel ID
     * @param playerId The player ID
     * @param newPoints The new movement points value
     * @returns True if the update was successful, false otherwise
     */
    updateMovementPoints(channelId: string, playerId: string, newPoints: number): boolean {
        return this.sessionOrchestrator.updateSession(channelId, (session) => {
            const player = this.findParticipant(session, playerId);

            if (!player) {
                this.logger.warn(`Player ${playerId} not found in session ${channelId}`);
                return session;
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

    /**
     * Updates a player's position on the grid
     * @param channelId The session channel ID
     * @param playerId The player ID
     * @param newPosition The new grid position
     * @returns True if the update was successful, false otherwise
     */
    updatePosition(channelId: string, playerId: string, newPosition: GridCoordinate): boolean {
        return this.sessionOrchestrator.updateSession(channelId, (session) => {
            const player = this.findParticipant(session, playerId);

            if (!player) {
                this.logger.warn(`Player ${playerId} not found in session ${channelId}`);
                return session;
            }

            // Check if the position is actually different
            if (player.spawnPoint.row === newPosition.row && player.spawnPoint.col === newPosition.col) {
                return session;
            }

            player.spawnPoint = newPosition;
            this.logger.log(`Updated position for player ${playerId}`);
            return session;
        });
    }

    /**
     * Marks a player as having abandoned the game
     * @param channelId The session channel ID
     * @param playerId The ID of the player who abandoned
     * @returns True if the update was successful, false otherwise
     */
    markPlayerAbandoned(channelId: string, playerId: string): boolean {
        return this.sessionOrchestrator.updateSession(channelId, (session) => {
            const playerIndex = session.participants.findIndex((p) => p.id === playerId);

            if (playerIndex === -1) {
                this.logger.warn(`Player ${playerId} not found in session ${channelId}`);
                return session;
            }

            // If player is already marked as abandoned, do nothing
            if (session.participants[playerIndex].hasAbandoned) {
                return session;
            }

            const updatedPlayer = {
                ...session.participants[playerIndex],
                hasAbandoned: true,
            };

            session.participants[playerIndex] = updatedPlayer;

            // Update active participant count in the session state
            session.state.activeParticipantCount = session.participants.filter((p) => !p.hasAbandoned).length;

            this.logger.log(`Marked player ${playerId} as abandoned`);
            return session;
        });
    }

    /**
     * Increments the combat victories count for a player
     * @param channelId The session channel ID
     * @param playerId The ID of the player
     * @returns True if the update was successful, false otherwise
     */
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

    /**
     * Gets a player from the session
     * @param channelId The session channel ID
     * @param playerId The ID of the player
     * @returns The player if found, null otherwise
     */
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

    /**
     * Helper function to find a participant by ID in a session
     * @param session The session to search in
     * @param playerId The player ID to find
     * @returns The participant object if found, undefined otherwise
     */
    private findParticipant(session: LiveSession, playerId: string): SessionParticipant | undefined {
        return session.participants.find((p) => p.id === playerId);
    }
}

import { GameState, GameStateMap } from '@app/model/game/game-state.model';
import { GameService } from '@app/services/game/game.service';
import { SessionService } from '@app/services/session/session.service';
import {
    GameCurrentPlayerResult,
    GameInfoDto,
    GameInfoResult,
    GamePlayersResult,
    GameStateDto,
    GameTurnTimerResult,
    PlayerDto,
} from '@common/dto/events/game-state-events';
import { AvailablePositionsResult, PlayerMoveResult } from '@common/dto/events/player-action-events';
import { WaitingRoomPlayerDto } from '@common/dto/events/waiting-room-events';
import { PositionDto } from '@common/dto/shared/position.dto';
import { DiceType } from '@common/enums/dice-type.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';

const DEFAULT_TURN_TIMER = 60; // seconds
const DEFAULT_MOVEMENT_POINTS = 5;
const DEFAULT_ACTION_POINTS = 3;

@Injectable()
export class GameStateService {
    private readonly activeGames: GameStateMap = {};
    private readonly timers: Map<string, NodeJS.Timeout> = new Map();
    private readonly logger = new Logger(GameStateService.name);

    constructor(
        private readonly gameService: GameService,
        private readonly sessionService: SessionService,
    ) {}

    async createGameFromSession(roomId: string, players?: WaitingRoomPlayerDto[]): Promise<GameState | null> {
        const session = this.sessionService.getSession(roomId);
        if (!session) {
            this.logger.warn(`Session ${roomId} not found`);
            return null;
        }

        try {
            const game = await this.gameService.getGame(session.gameId);

            // Use provided players or get them from the session
            const sessionPlayers = players || session.players;
            const gamePlayers = this.convertSessionPlayersToGamePlayers(sessionPlayers);

            const adminId = session.adminId;
            const firstPlayerId = gamePlayers[0].id;

            const gameInfo: GameInfoDto = {
                size: game.size as GameSize,
                numberOfPlayers: gamePlayers.length,
                activePlayerId: firstPlayerId,
            };

            const gameState: GameState = {
                gameId: session.gameId,
                gameInfo,
                players: gamePlayers,
                currentPlayerId: firstPlayerId,
                adminId,
                timer: DEFAULT_TURN_TIMER,
                activePlayerCount: gamePlayers.length,
                availablePositions: new Map(),
                roomId,
            };

            this.activeGames[roomId] = gameState;
            this.startTurnTimer(roomId);

            return gameState;
        } catch (error: unknown) {
            if (error instanceof Error) {
                this.logger.error(`Failed to create game from session ${roomId}: ${error.message}`);
            } else {
                this.logger.error(`Failed to create game from session ${roomId}: Unknown error`);
            }
            return null;
        }
    }

    getGameState(roomId: string): GameState {
        const gameState = this.activeGames[roomId];
        if (!gameState) {
            throw new NotFoundException(`Game with room ID ${roomId} not found`);
        }
        return gameState;
    }

    getGameStateDto(roomId: string): GameStateDto {
        const gameState = this.getGameState(roomId);
        return {
            gameInfo: gameState.gameInfo,
            timer: gameState.timer,
            activePlayerCount: gameState.activePlayerCount,
            currentPlayerId: gameState.currentPlayerId,
            adminId: gameState.adminId,
        };
    }

    getGameInfo(roomId: string): GameInfoResult {
        const gameState = this.getGameState(roomId);
        return {
            size: gameState.gameInfo.size,
            numberOfPlayers: gameState.gameInfo.numberOfPlayers,
            activePlayerId: gameState.gameInfo.activePlayerId,
        };
    }

    getGamePlayers(roomId: string): GamePlayersResult {
        const gameState = this.getGameState(roomId);
        return {
            players: gameState.players,
        };
    }

    getCurrentPlayer(roomId: string): GameCurrentPlayerResult {
        const gameState = this.getGameState(roomId);
        if (!gameState.currentPlayerId) {
            throw new NotFoundException('No current player found');
        }
        return {
            playerId: gameState.currentPlayerId,
        };
    }

    getTurnTimer(roomId: string): GameTurnTimerResult {
        const gameState = this.getGameState(roomId);
        return {
            timeRemaining: gameState.timer,
        };
    }

    getActivePlayerCount(roomId: string): number {
        const gameState = this.getGameState(roomId);
        return gameState.activePlayerCount;
    }

    setAvailablePositions(roomId: string, playerId: string, positions: PositionDto[]): AvailablePositionsResult {
        const gameState = this.getGameState(roomId);
        gameState.availablePositions.set(playerId, positions);

        return {
            availablePositions: positions,
        };
    }

    getAvailablePositions(roomId: string, playerId: string): PositionDto[] {
        const gameState = this.getGameState(roomId);
        return gameState.availablePositions.get(playerId) || [];
    }

    calculateAvailablePositions(roomId: string, position: PositionDto): PositionDto[] {
        const gameState = this.getGameState(roomId);
        const currentPlayer = this.getCurrentPlayerObject(roomId);

        if (!currentPlayer) {
            return [];
        }

        // Simple movement logic - can move to adjacent tiles
        // In a real game, this would be more complex based on the game rules
        const availablePositions: PositionDto[] = [];
        const directions = [
            { row: -1, col: 0 }, // up
            { row: 1, col: 0 }, // down
            { row: 0, col: -1 }, // left
            { row: 0, col: 1 }, // right
        ];

        const movementPoints = currentPlayer.movementPoints;

        // Simple calculation of available positions based on movement points
        for (let i = -movementPoints; i <= movementPoints; i++) {
            for (let j = -movementPoints; j <= movementPoints; j++) {
                if (Math.abs(i) + Math.abs(j) <= movementPoints) {
                    const newPosition = {
                        row: position.row + i,
                        col: position.col + j,
                    };

                    // Add boundary check based on game size
                    if (this.isPositionValid(newPosition, gameState.gameInfo.size)) {
                        availablePositions.push(newPosition);
                    }
                }
            }
        }

        return availablePositions;
    }

    calculateMovementPath(start: PositionDto, end: PositionDto): PositionDto[] {
        // Simple direct path calculation
        const path: PositionDto[] = [];

        // Add the start position
        path.push({ ...start });

        const dx = end.col - start.col;
        const dy = end.row - start.row;

        // Calculate the number of steps needed
        const steps = Math.max(Math.abs(dx), Math.abs(dy));

        for (let i = 1; i <= steps; i++) {
            // Calculate the position at this step
            const progress = i / steps;
            const row = Math.round(start.row + dy * progress);
            const col = Math.round(start.col + dx * progress);

            path.push({ row, col });
        }

        return path;
    }

    movePlayer(roomId: string, playerId: string, newPosition: PositionDto): PlayerMoveResult {
        const gameState = this.getGameState(roomId);
        const player = gameState.players.find((p) => p.id === playerId);

        if (!player) {
            return { success: false };
        }

        if (gameState.currentPlayerId !== playerId) {
            return { success: false };
        }

        const availablePositions = this.getAvailablePositions(roomId, playerId);
        const canMoveTo = availablePositions.some((pos) => pos.row === newPosition.row && pos.col === newPosition.col);

        if (!canMoveTo) {
            return { success: false };
        }

        // Calculate the path
        const path = this.calculateMovementPath(player.position, newPosition);

        // Update player position
        const updatedPlayers = gameState.players.map((p) => {
            if (p.id === playerId) {
                return {
                    ...p,
                    position: newPosition,
                    movementPoints: p.movementPoints - this.calculateDistance(p.position, newPosition),
                };
            }
            return p;
        });

        this.activeGames[roomId] = {
            ...gameState,
            players: updatedPlayers,
        };

        return {
            success: true,
            path,
            availablePositions: this.calculateNewAvailablePositions(roomId, playerId, newPosition),
        };
    }

    endTurn(roomId: string): boolean {
        const gameState = this.getGameState(roomId);

        if (!gameState.currentPlayerId) {
            return false;
        }

        // Find the next player (simple round-robin)
        const currentPlayerIndex = gameState.players.findIndex((p) => p.id === gameState.currentPlayerId);
        let nextPlayerIndex = (currentPlayerIndex + 1) % gameState.players.length;

        // Skip players who abandoned the game
        while (gameState.players[nextPlayerIndex].hasAbandoned && nextPlayerIndex !== currentPlayerIndex) {
            nextPlayerIndex = (nextPlayerIndex + 1) % gameState.players.length;
        }

        // If we've looped through all players and they've all abandoned, game is over
        if (nextPlayerIndex === currentPlayerIndex && gameState.players[nextPlayerIndex].hasAbandoned) {
            this.endGame(roomId);
            return false;
        }

        const nextPlayerId = gameState.players[nextPlayerIndex].id;

        // Reset movement and action points for the next player
        const updatedPlayers = gameState.players.map((p) => {
            if (p.id === nextPlayerId) {
                return {
                    ...p,
                    movementPoints: DEFAULT_MOVEMENT_POINTS,
                    actionPoints: DEFAULT_ACTION_POINTS,
                };
            }
            return p;
        });

        // Update game state
        this.activeGames[roomId] = {
            ...gameState,
            players: updatedPlayers,
            currentPlayerId: nextPlayerId,
            gameInfo: {
                ...gameState.gameInfo,
                activePlayerId: nextPlayerId,
            },
            timer: DEFAULT_TURN_TIMER,
        };

        // Reset and restart timer
        this.resetTurnTimer(roomId);

        return true;
    }

    abandonGame(roomId: string, playerId: string): boolean {
        const gameState = this.getGameState(roomId);

        const playerIndex = gameState.players.findIndex((p) => p.id === playerId);
        if (playerIndex === -1) {
            return false;
        }

        // Mark player as abandoned
        const updatedPlayers = gameState.players.map((p) => {
            if (p.id === playerId) {
                return {
                    ...p,
                    hasAbandoned: true,
                };
            }
            return p;
        });

        // Update active player count
        const activePlayerCount = gameState.activePlayerCount - 1;

        // Update game state
        this.activeGames[roomId] = {
            ...gameState,
            players: updatedPlayers,
            activePlayerCount,
        };

        // If current player abandoned, end their turn
        if (gameState.currentPlayerId === playerId) {
            this.endTurn(roomId);
        }

        // If there's only one player left or none, end the game
        if (activePlayerCount <= 1) {
            this.endGame(roomId);
        }

        return true;
    }

    private getCurrentPlayerObject(roomId: string): PlayerDto | undefined {
        const gameState = this.getGameState(roomId);
        if (!gameState.currentPlayerId) return undefined;
        return gameState.players.find((p) => p.id === gameState.currentPlayerId);
    }

    private convertSessionPlayersToGamePlayers(sessionPlayers: WaitingRoomPlayerDto[]): PlayerDto[] {
        return sessionPlayers.map((player, index) => {
            return {
                id: player.id,
                name: player.name,
                avatar: player.avatar,
                attributes: player.attributes,
                maxAttributes: player.attributes, // Initially max = current
                diceType: DiceType.D6, // Use enum instead of string literal
                movementPoints: DEFAULT_MOVEMENT_POINTS,
                actionPoints: DEFAULT_ACTION_POINTS,
                combatsWon: 0,
                hasAbandoned: false,
                position: this.getStartingPosition(index),
            };
        });
    }

    private getStartingPosition(playerIndex: number): PositionDto {
        // Simple starting positions - could be more complex in a real game
        // Each player starts in a different corner
        const positions = [
            { row: 0, col: 0 }, // Top-left
            { row: 0, col: 9 }, // Top-right
            { row: 9, col: 0 }, // Bottom-left
            { row: 9, col: 9 }, // Bottom-right
            { row: 0, col: 5 }, // Top-middle
            { row: 5, col: 0 }, // Middle-left
            { row: 5, col: 9 }, // Middle-right
            { row: 9, col: 5 }, // Bottom-middle
        ];

        return positions[playerIndex % positions.length];
    }

    private isPositionValid(position: PositionDto, gameSize: GameSize): boolean {
        // Get max boundaries based on game size
        let maxSize = 10; // Default for medium

        if (gameSize === GameSize.Small) {
            maxSize = 8;
        } else if (gameSize === GameSize.Large) {
            maxSize = 12;
        }

        return position.row >= 0 && position.row < maxSize && position.col >= 0 && position.col < maxSize;
    }

    private calculateDistance(pos1: PositionDto, pos2: PositionDto): number {
        // Manhattan distance
        return Math.abs(pos1.row - pos2.row) + Math.abs(pos1.col - pos2.col);
    }

    private calculateNewAvailablePositions(roomId: string, playerId: string, position: PositionDto): PositionDto[] {
        const newPositions = this.calculateAvailablePositions(roomId, position);
        this.setAvailablePositions(roomId, playerId, newPositions);
        return newPositions;
    }

    private startTurnTimer(roomId: string): void {
        const interval = 1000; // 1 second

        const timer = setInterval(() => {
            const gameState = this.getGameState(roomId);

            if (gameState.timer <= 0) {
                this.endTurn(roomId);
                return;
            }

            this.activeGames[roomId] = {
                ...gameState,
                timer: gameState.timer - 1,
            };
        }, interval);

        this.timers.set(roomId, timer);
    }

    private resetTurnTimer(roomId: string): void {
        const existingTimer = this.timers.get(roomId);
        if (existingTimer) {
            clearInterval(existingTimer);
        }

        this.startTurnTimer(roomId);
    }

    private endGame(roomId: string): void {
        const timer = this.timers.get(roomId);
        if (timer) {
            clearInterval(timer);
            this.timers.delete(roomId);
        }

        delete this.activeGames[roomId];
    }
}

import { GameService } from '@app/services/game.service';
import { Character, Player } from '@app/shared/interfaces/player.interface';
import { ItemType } from '@common/enums/item.enum';
import { Position } from '@common/interfaces/position.interface';
import { Injectable } from '@nestjs/common';

interface BoardConfig {
    items: { type: ItemType; position: Position }[];
    size: { rows: number; cols: number };
}

export interface GameSession {
    gameId: string; // The actual game ID from database
    accessCode: string; // Room access code
    adminId: string;
    players: Player[];
    state: 'waiting' | 'playing' | 'finished';
    maxPlayers: number;
    boardConfig: BoardConfig;
}

@Injectable()
export class GameSessionService {
    private readonly activeSessions: Map<string, GameSession> = new Map(); // accessCode -> session
    private readonly playerSockets: Map<string, string> = new Map(); // playerId -> socketId

    constructor(private readonly gameService: GameService) {}

    initSession(gameId: string, accessCode: string, admin: Player): GameSession {
        // Filter items for this specific game
        const gameItems = game.items.filter((item) => item.type === ItemType.SpawnPoint || item.type === ItemType.Flag);
        const spawnPoints = gameItems.filter((item) => item.type === ItemType.SpawnPoint).map((item) => item.position);

        if (spawnPoints.length === 0) {
            throw new Error('No spawn points found in the game');
        }

        const admin: Player = {
            id: adminName, // Using player name as ID since it must be unique
            name: adminName,
            character: adminCharacter,
            spawnPosition: spawnPoints[0], // First spawn point for admin
            currentPosition: spawnPoints[0],
            movementPoints: adminCharacter.attributes.speed.current,
            isAdmin: true,
        };

        const session: GameSession = {
            gameId,
            accessCode,
            adminId: admin.id,
            players: [admin],
            state: 'waiting',
            maxPlayers: spawnPoints.length, // Number of spawn points determines max players
            boardConfig: {
                items: gameItems,
                size: game.size,
            },
        };

        this.activeSessions.set(accessCode, session);
        return session;
    }

    async addPlayer(accessCode: string, playerData: { name: string; character: Character }): Promise<Player | null> {
        const session = this.activeSessions.get(accessCode);
        if (!session || session.state !== 'waiting' || session.players.length >= session.maxPlayers) {
            return null;
        }

        const spawnPoints = session.boardConfig.items.filter((item) => item.type === ItemType.SpawnPoint).map((item) => item.position);

        // Find first spawn point not used by any player
        const nextSpawnPoint = spawnPoints.find(
            (point) =>
                !session.players.some(
                    (existingPlayer) => existingPlayer.spawnPosition.row === point.row && existingPlayer.spawnPosition.col === point.col,
                ),
        );

        if (!nextSpawnPoint) return null;

        const player: Player = {
            id: playerData.name, // Using player name as ID since it must be unique
            name: playerData.name,
            character: playerData.character,
            spawnPosition: nextSpawnPoint,
            currentPosition: nextSpawnPoint,
            movementPoints: playerData.character.attributes.speed.current,
            isAdmin: false,
        };

        session.players.push(player);
        return player;
    }

    removePlayer(accessCode: string, playerId: string): void {
        const session = this.activeSessions.get(accessCode);
        if (!session) return;

        session.players = session.players.filter((p) => p.id !== playerId);
        this.playerSockets.delete(playerId);

        if (session.players.length === 0) {
            this.activeSessions.delete(accessCode);
        } else if (playerId === session.adminId && session.players.length > 0) {
            const newAdmin = session.players[0];
            newAdmin.isAdmin = true;
            session.adminId = newAdmin.id;
        }
    }

    getSession(accessCode: string): GameSession | null {
        return this.activeSessions.get(accessCode) || null;
    }

    getSessionByGameId(gameId: string): GameSession | null {
        for (const session of this.activeSessions.values()) {
            if (session.gameId === gameId) {
                return session;
            }
        }
        return null;
    }

    setPlayerSocket(playerId: string, socketId: string): void {
        this.playerSockets.set(playerId, socketId);
    }

    getPlayerBySocket(socketId: string): { player: Player; accessCode: string } | null {
        for (const [playerId, playerSocketId] of this.playerSockets.entries()) {
            if (playerSocketId === socketId) {
                for (const [accessCode, session] of this.activeSessions.entries()) {
                    const player = session.players.find((p) => p.id === playerId);
                    if (player) {
                        return { player, accessCode };
                    }
                }
            }
        }
        return null;
    }

    movePlayer(accessCode: string, playerId: string, targetPosition: Position): boolean {
        const session = this.activeSessions.get(accessCode);
        if (!session || session.state !== 'playing') {
            return false;
        }

        const player = session.players.find((p) => p.id === playerId);
        if (!player) {
            return false;
        }

        const distance = Math.abs(targetPosition.row - player.currentPosition.row) + Math.abs(targetPosition.col - player.currentPosition.col);

        if (distance > player.movementPoints) {
            return false;
        }

        player.currentPosition = targetPosition;
        player.movementPoints -= distance;
        return true;
    }

    startGame(accessCode: string, adminId: string): boolean {
        const session = this.activeSessions.get(accessCode);
        if (!session || session.adminId !== adminId || session.state !== 'waiting') {
            return false;
        }

        session.state = 'playing';
        return true;
    }
}

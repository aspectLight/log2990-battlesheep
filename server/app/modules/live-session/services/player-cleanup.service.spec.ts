import { GameLobby } from '@app/modules/live-session/models/lobby';
import { Avatar } from '@common/enums/avatar.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server } from 'socket.io';
import { PlayerCleanupService } from './player-cleanup.service';

describe('PlayerCleanupService', () => {
    let service: PlayerCleanupService;
    let loggerSpy: jest.SpyInstance;
    let mockServer: Server;

    // Mock player data
    const hostId = 'host-id';
    const player1Id = 'player1-id';
    const player2Id = 'player2-id';
    const ghostPlayerId = 'ghost-player-id';
    const roomId = 'test-room';
    const contextMsg = 'TEST';

    const mockLobby: GameLobby = {
        channelId: roomId,
        gameTemplateId: 'template-1',
        hostId,
        players: [
            {
                id: hostId,
                name: 'Host Player',
                avatar: Avatar.BlueWarrior,
            },
            {
                id: player1Id,
                name: 'Player 1',
                avatar: Avatar.RedPawn,
            },
            {
                id: player2Id,
                name: 'Player 2',
                avatar: Avatar.BluePawn,
            },
            {
                id: ghostPlayerId,
                name: 'Ghost Player',
                avatar: Avatar.RedWarrior,
            },
        ],
        maxPlayers: 4,
        isInLiveMode: false,
    };

    beforeEach(async () => {
        // Mock the logger
        loggerSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);

        // Create a mock Socket.IO server
        mockServer = {
            sockets: {
                sockets: new Map([
                    [hostId, { id: hostId }],
                    [player1Id, { id: player1Id }],
                    [player2Id, { id: player2Id }],
                    // Note: No entry for ghostPlayerId
                ]),
            },
        } as unknown as Server;

        const module: TestingModule = await Test.createTestingModule({
            providers: [PlayerCleanupService],
        }).compile();

        service = module.get<PlayerCleanupService>(PlayerCleanupService);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('cleanupGhostPlayers', () => {
        it('should remove disconnected players from the lobby', () => {
            // Create a copy of the lobby to avoid modifying the original
            const lobbyToClean = JSON.parse(JSON.stringify(mockLobby)) as GameLobby;

            // Should have 4 players initially
            expect(lobbyToClean.players.length).toBe(4);

            // Call the cleanup method
            const result = service.cleanupGhostPlayers(lobbyToClean, mockServer, contextMsg);

            // Should return true because a player was removed
            expect(result).toBe(true);

            // Should have removed the ghost player
            expect(lobbyToClean.players.length).toBe(3);
            expect(lobbyToClean.players.map((p) => p.id)).not.toContain(ghostPlayerId);

            // Should have logged the cleanup action
            expect(loggerSpy).toHaveBeenCalledWith(expect.stringContaining(`[${contextMsg}] Found 1 ghost players in room ${roomId}`));

            // Should have logged the updated player list
            expect(loggerSpy).toHaveBeenCalledWith(expect.stringContaining(`[${contextMsg}] Room ${roomId} updated state - players: 3/4`));
        });

        it('should not modify the lobby if all players are connected', () => {
            // Create a lobby without the ghost player
            const lobbyWithoutGhost: GameLobby = {
                ...mockLobby,
                players: mockLobby.players.filter((p) => p.id !== ghostPlayerId),
            };

            // Should have 3 players initially
            expect(lobbyWithoutGhost.players.length).toBe(3);

            // Logger should not have been called with cleanup messages
            // We need to clear initial logs not related to our test
            jest.clearAllMocks();

            // Call the cleanup method again
            const result = service.cleanupGhostPlayers(lobbyWithoutGhost, mockServer, contextMsg);

            // Should return false because no players were removed
            expect(result).toBe(false);

            // Verify logger was not called with any cleanup messages
            expect(loggerSpy).not.toHaveBeenCalledWith(expect.stringContaining(`[${contextMsg}] Found`));
        });

        it('should always keep the host player even if disconnected', () => {
            // Create a mock server where the host socket is not found
            const serverWithoutHost = {
                sockets: {
                    sockets: new Map([
                        // No entry for host
                        [player1Id, { id: player1Id }],
                        [player2Id, { id: player2Id }],
                    ]),
                },
            } as unknown as Server;

            // Create a copy of the lobby
            const lobbyToClean = JSON.parse(JSON.stringify(mockLobby)) as GameLobby;

            // Call the cleanup method
            const result = service.cleanupGhostPlayers(lobbyToClean, serverWithoutHost, contextMsg);

            // Should return true because a player was removed (the ghost)
            expect(result).toBe(true);

            // Should have removed only the ghost player, not the host
            expect(lobbyToClean.players.length).toBe(3);
            expect(lobbyToClean.players.map((p) => p.id)).toContain(hostId);
            expect(lobbyToClean.players.map((p) => p.id)).not.toContain(ghostPlayerId);
        });
    });
});

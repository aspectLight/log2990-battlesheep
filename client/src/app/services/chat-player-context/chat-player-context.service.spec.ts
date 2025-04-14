/* eslint-disable @typescript-eslint/no-explicit-any */
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { UNKNOWN_PLAYER_NAME } from '@app/constants/chat.constants';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { Player } from '@app/interfaces/player/player-state.interface';
import { GameInitializationSocketService } from '@app/services/game-initialization-socket/game-initialization-socket.service';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { LobbyStateService } from '@app/services/lobby-state/lobby-state.service';
import { GameInitializationResponseDto } from '@common/dtos/game-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { of } from 'rxjs';
import { ChatPlayerContextService } from './chat-player-context.service';

fdescribe('ChatPlayerContextService', () => {
    let service: ChatPlayerContextService;
    let lobbyStateMock: jasmine.SpyObj<LobbyStateService>;
    let gamePlayerServiceMock: jasmine.SpyObj<GamePlayerService>;
    let gameInitSocketMock: jasmine.SpyObj<GameInitializationSocketService>;

    // Create a function to generate mock players that satisfy the Player interface
    const createMockPlayer = (id: string, name: string, hasAbandoned: boolean): Player => {
        const mockPosition: Position = { row: 0, col: 0 };
        return {
            id,
            name,
            avatar: Avatar.BlueWarrior,
            attributes: {
                [Attribute.Health]: 100,
                [Attribute.Speed]: 5,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 5,
            },
            attributeModifier: Attribute.Health,
            hasAbandoned,
            position: mockPosition,
            spawnPoint: mockPosition,
            maxAttributes: {
                [Attribute.Health]: 100,
                [Attribute.Speed]: 5,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 5,
            },
            combatsWon: 0,
            actionsPerRound: 2,
        };
    };

    const mockPlayers: Player[] = [
        createMockPlayer('player1', 'Player 1', false),
        createMockPlayer('player2', 'Player 2', false),
        createMockPlayer('player3', 'Player 3', true),
    ];

    // Simple mock participants for lobby state that just need id and name
    const mockLobbyParticipants = [
        { id: 'player1', name: 'Player 1' },
        { id: 'player2', name: 'Player 2' },
        { id: 'player3', name: 'Player 3' },
    ];

    beforeEach(() => {
        // Create mock services before configuring TestBed
        const lobbyStateSpyObj = jasmine.createSpyObj('LobbyStateService', ['currentPlayerId', 'roomId'], {
            players: signal(mockLobbyParticipants),
        });
        const gamePlayerServiceSpyObj = jasmine.createSpyObj('GamePlayerService', ['getPlayers']);
        // Initialize with a valid observable
        const gameInitSocketSpyObj = jasmine.createSpyObj('GameInitializationSocketService', ['onGameInitialized']);
        gameInitSocketSpyObj.onGameInitialized.and.returnValue(
            of({
                success: true,
                sessionId: 'mock-game-id',
            } as GameInitializationResponseDto),
        );

        // Default mock setups
        lobbyStateSpyObj.currentPlayerId.and.returnValue('player1');
        lobbyStateSpyObj.roomId.and.returnValue('lobby-123');
        gamePlayerServiceSpyObj.getPlayers.and.returnValue(mockPlayers);

        TestBed.configureTestingModule({
            providers: [
                { provide: LobbyStateService, useValue: lobbyStateSpyObj },
                { provide: GamePlayerService, useValue: gamePlayerServiceSpyObj },
                { provide: GameInitializationSocketService, useValue: gameInitSocketSpyObj },
            ],
        });

        // Get the mocks from TestBed
        lobbyStateMock = TestBed.inject(LobbyStateService) as jasmine.SpyObj<LobbyStateService>;
        gamePlayerServiceMock = TestBed.inject(GamePlayerService) as jasmine.SpyObj<GamePlayerService>;
        gameInitSocketMock = TestBed.inject(GameInitializationSocketService) as jasmine.SpyObj<GameInitializationSocketService>;

        // Create service with TestBed AFTER all the mocks are properly set up
        service = TestBed.inject(ChatPlayerContextService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('setGameMode', () => {
        it('should use lobby channel ID when in lobby mode', () => {
            service.setGameMode(false);
            expect(service.getChannelId()).toBe('lobby-123');
        });

        it('should use game channel ID when in game mode', () => {
            service.setGameMode(true);
            expect(service.getChannelId()).toBe('mock-game-id');
        });

        it('should switch between lobby and game modes correctly', () => {
            // First set to game mode
            service.setGameMode(true);
            expect(service.getChannelId()).toBe('mock-game-id');

            // Then switch back to lobby mode
            service.setGameMode(false);
            expect(service.getChannelId()).toBe('lobby-123');
        });
    });

    describe('getPlayerName', () => {
        it('should get player name from lobby state when not in game mode', () => {
            service.setGameMode(false);
            expect(service.getPlayerName('player1')).toBe('Player 1');
            expect(service.getPlayerName('player2')).toBe('Player 2');
        });

        it('should get player name from game player service when in game mode', () => {
            service.setGameMode(true);
            expect(service.getPlayerName('player1')).toBe('Player 1');
            expect(service.getPlayerName('player2')).toBe('Player 2');
        });

        it('should return unknown player name when player not found in lobby', () => {
            service.setGameMode(false);
            expect(service.getPlayerName('unknown')).toBe(UNKNOWN_PLAYER_NAME);
        });

        it('should return unknown player name when player not found in game', () => {
            service.setGameMode(true);
            expect(service.getPlayerName('unknown')).toBe(UNKNOWN_PLAYER_NAME);
        });
    });

    describe('getCurrentPlayerId', () => {
        it('should get current player id from lobby state when not in game mode', () => {
            service.setGameMode(false);
            expect(service.getCurrentPlayerId()).toBe('player1');
        });

        it('should get current player id from lobby state when in game mode', () => {
            service.setGameMode(true);
            expect(service.getCurrentPlayerId()).toBe('player1');
        });

        it('should return null when no current player id is available', () => {
            lobbyStateMock.currentPlayerId.and.returnValue(null);
            expect(service.getCurrentPlayerId()).toBeNull();
        });
    });

    describe('getChannelId', () => {
        it('should get channel id from lobby state when not in game mode', () => {
            service.setGameMode(false);
            expect(service.getChannelId()).toBe('lobby-123');
        });

        it('should get channel id from game when in game mode', () => {
            // Verify the gameInitSocketMock was called correctly
            expect(gameInitSocketMock.onGameInitialized).toHaveBeenCalled();

            // The game channel ID should already be set in the constructor via the mock
            service.setGameMode(true);
            expect(service.getChannelId()).toBe('mock-game-id');
        });

        it('should return null when no channel id is available', () => {
            lobbyStateMock.roomId.and.returnValue(null);
            service.setGameMode(false);
            expect(service.getChannelId()).toBeNull();
        });
    });

    describe('isUserAlone', () => {
        it('should return true when there is only one player in lobby', () => {
            service.setGameMode(false);
            (lobbyStateMock.players as any).set([{ id: 'player1', name: 'Player 1' }]);
            expect(service.isUserAlone()).toBe(true);
        });

        it('should return false when there are multiple players in lobby', () => {
            service.setGameMode(false);
            (lobbyStateMock.players as any).set([
                { id: 'player1', name: 'Player 1' },
                { id: 'player2', name: 'Player 2' },
            ]);
            expect(service.isUserAlone()).toBe(false);
        });

        it('should return true when there is only one active player in game', () => {
            service.setGameMode(true);
            gamePlayerServiceMock.getPlayers.and.returnValue([
                createMockPlayer('player1', 'Player 1', false),
                createMockPlayer('player2', 'Player 2', true),
            ]);
            expect(service.isUserAlone()).toBe(true);
        });

        it('should return false when there are multiple active players in game', () => {
            service.setGameMode(true);
            gamePlayerServiceMock.getPlayers.and.returnValue([
                createMockPlayer('player1', 'Player 1', false),
                createMockPlayer('player2', 'Player 2', false),
            ]);
            expect(service.isUserAlone()).toBe(false);
        });
    });

    describe('ngOnDestroy', () => {
        it('should call next and complete on destroy$ subject', () => {
            const nextSpy = spyOn((service as any).destroy$, 'next');
            const completeSpy = spyOn((service as any).destroy$, 'complete');

            service.ngOnDestroy();

            expect(nextSpy).toHaveBeenCalled();
            expect(completeSpy).toHaveBeenCalled();
        });
    });
});

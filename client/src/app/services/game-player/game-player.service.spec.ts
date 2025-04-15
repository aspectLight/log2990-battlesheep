/* eslint-disable max-lines */
import { TestBed } from '@angular/core/testing';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { Player } from '@app/interfaces/player/player-state.interface';
import { CombatSocketService } from '@app/services/combat-socket/combat-socket.service';
import { GameInitializationSocketService } from '@app/services/game-initialization-socket/game-initialization-socket.service';
import { GameJournalService } from '@app/services/game-journal/game-journal.service';
import { JournalMessageHandlersService } from '@app/services/journal-message-handler/journal-message-handlers.service';
import { PlayerMapper } from '@app/services/player-mapper/player.mapper';
import { PlayerSocketService } from '@app/services/player-socket/player-socket.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { CombatCompletedEventDto, CombatEndReasonType, CombatWinsUpdatedDto } from '@common/dtos/combat-event.dto';
import { GameInitializationResponseDto, SessionParticipantDto } from '@common/dtos/game-event.dto';
import {
    PlayerAbandonmentEventDto,
    PlayerAbandonmentResponseDto,
    PlayerActionsPerRoundUpdatedEventDto,
    PlayerAttributeUpdatedEventDto,
    PlayerEndTurnResponseDto,
    PlayerPositionEventDto,
    PositionUpdateType,
} from '@common/dtos/player-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { BehaviorSubject, of, Subject } from 'rxjs';
import { GamePlayerService } from './game-player.service';

// Constants to avoid magic numbers
const healthValues = {
    default: 10,
    updated: 15,
};

const actionsPerRoundValues = {
    default: 2,
    updated: 3,
};

const combatWinValues = {
    default: 0,
    updated: 5,
};

fdescribe('GamePlayerService', () => {
    let service: GamePlayerService;
    let playerSocketMock: jasmine.SpyObj<PlayerSocketService>;
    let playerMapperMock: jasmine.SpyObj<PlayerMapper>;
    let socketClientMock: jasmine.SpyObj<SocketClientService>;
    let gameInitSocketMock: jasmine.SpyObj<GameInitializationSocketService>;
    let combatSocketMock: jasmine.SpyObj<CombatSocketService>;
    let messageHandlersMock: jasmine.SpyObj<JournalMessageHandlersService>;

    let playerPositionUpdatedSubject: Subject<PlayerPositionEventDto>;
    let playerAbandonmentUpdatedSubject: Subject<PlayerAbandonmentEventDto>;
    let playerAttributeUpdatedSubject: Subject<PlayerAttributeUpdatedEventDto>;
    let playerActionsPerRoundUpdatedSubject: Subject<PlayerActionsPerRoundUpdatedEventDto>;
    let socketIdSubject: BehaviorSubject<string | null>;
    let gameInitializedSubject: Subject<GameInitializationResponseDto>;
    let combatCompletedSubject: Subject<CombatCompletedEventDto>;
    let combatWinsUpdatedSubject: Subject<CombatWinsUpdatedDto>;

    const mockPosition: Position = { row: 1, col: 1 };
    const mockPlayer: Player = {
        id: 'player1',
        name: 'Player One',
        avatar: Avatar.BlueWarrior,
        spawnPoint: mockPosition,
        attributeModifier: Attribute.Attack,
        attributes: {
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 10,
            [Attribute.Health]: 10,
            [Attribute.Speed]: 10,
        },
        maxAttributes: {
            [Attribute.Attack]: 20,
            [Attribute.Defense]: 20,
            [Attribute.Health]: 20,
            [Attribute.Speed]: 20,
        },
        combatsWon: combatWinValues.default,
        hasAbandoned: false,
        position: mockPosition,
        actionsPerRound: actionsPerRoundValues.default,
    };

    const mockParticipant: SessionParticipantDto = {
        id: 'player1',
        name: 'Player One',
        avatar: Avatar.BlueWarrior,
        spawnPoint: { row: 1, col: 1 },
        attributeModifier: Attribute.Attack,
        attributes: {
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 10,
            [Attribute.Health]: 10,
            [Attribute.Speed]: 10,
        },
        maxAttributes: {
            [Attribute.Attack]: 20,
            [Attribute.Defense]: 20,
            [Attribute.Health]: 20,
            [Attribute.Speed]: 20,
        },
        combatsWon: combatWinValues.default,
        hasAbandoned: false,
        actionsPerRound: actionsPerRoundValues.default,
    };

    beforeEach(() => {
        playerPositionUpdatedSubject = new Subject<PlayerPositionEventDto>();
        playerAbandonmentUpdatedSubject = new Subject<PlayerAbandonmentEventDto>();
        playerAttributeUpdatedSubject = new Subject<PlayerAttributeUpdatedEventDto>();
        playerActionsPerRoundUpdatedSubject = new Subject<PlayerActionsPerRoundUpdatedEventDto>();
        socketIdSubject = new BehaviorSubject<string | null>(null);
        gameInitializedSubject = new Subject<GameInitializationResponseDto>();
        combatCompletedSubject = new Subject<CombatCompletedEventDto>();
        combatWinsUpdatedSubject = new Subject<CombatWinsUpdatedDto>();

        playerSocketMock = jasmine.createSpyObj('PlayerSocketService', [
            'onPlayerPositionUpdated',
            'onPlayerAbandonmentUpdated',
            'onPlayerAttributeUpdated',
            'onActionsPerRoundChanged',
            'abandonGame',
            'endTurn',
        ]);

        playerMapperMock = jasmine.createSpyObj('PlayerMapper', ['mapParticipantToPlayer', 'mapPositionEventToPosition']);

        socketClientMock = jasmine.createSpyObj('SocketClientService', ['getSocketId$']);

        gameInitSocketMock = jasmine.createSpyObj('GameInitializationSocketService', ['onGameInitialized']);

        combatSocketMock = jasmine.createSpyObj('CombatSocketService', ['onCombatCompleted', 'onCombatWinsUpdated']);

        messageHandlersMock = jasmine.createSpyObj('JournalMessageHandlersService', ['getGameEndMessage']);
        messageHandlersMock.getGameEndMessage.and.returnValue('Game ended');

        playerSocketMock.onPlayerPositionUpdated.and.returnValue(playerPositionUpdatedSubject.asObservable());
        playerSocketMock.onPlayerAbandonmentUpdated.and.returnValue(playerAbandonmentUpdatedSubject.asObservable());
        playerSocketMock.onPlayerAttributeUpdated.and.returnValue(playerAttributeUpdatedSubject.asObservable());
        playerSocketMock.onActionsPerRoundChanged.and.returnValue(playerActionsPerRoundUpdatedSubject.asObservable());
        socketClientMock.getSocketId$.and.returnValue(socketIdSubject.asObservable());
        gameInitSocketMock.onGameInitialized.and.returnValue(gameInitializedSubject.asObservable());
        combatSocketMock.onCombatCompleted.and.returnValue(combatCompletedSubject.asObservable());
        combatSocketMock.onCombatWinsUpdated.and.returnValue(combatWinsUpdatedSubject.asObservable());

        playerMapperMock.mapParticipantToPlayer.and.returnValue(mockPlayer);
        playerMapperMock.mapPositionEventToPosition.and.returnValue({ row: 2, col: 2 });

        TestBed.configureTestingModule({
            providers: [
                GamePlayerService,
                { provide: PlayerSocketService, useValue: playerSocketMock },
                { provide: PlayerMapper, useValue: playerMapperMock },
                { provide: SocketClientService, useValue: socketClientMock },
                { provide: GameInitializationSocketService, useValue: gameInitSocketMock },
                { provide: CombatSocketService, useValue: combatSocketMock },
                { provide: JournalMessageHandlersService, useValue: messageHandlersMock },
                { provide: GameJournalService, useValue: {} },
            ],
        });

        service = TestBed.inject(GamePlayerService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('getPlayers', () => {
        it('should return players array', () => {
            const players = service.getPlayers();
            expect(players).toEqual([]);
        });
    });

    describe('getDirtyPositions', () => {
        it('should return dirty positions set', () => {
            const dirtyPositions = service.getDirtyPositions();
            expect(dirtyPositions).toEqual(new Set());
        });
    });

    describe('clearDirtyPositions', () => {
        it('should clear dirty positions', () => {
            service['dirtyPositions'].set(new Set([{ row: 1, col: 1 }]));
            expect(service.getDirtyPositions().size).toBe(1);

            service.clearDirtyPositions();
            expect(service.getDirtyPositions().size).toBe(0);
        });
    });

    describe('markAllPlayerPositionsDirty', () => {
        it('should mark all player positions as dirty', () => {
            service['players'].set([mockPlayer]);

            service.markAllPlayerPositionsDirty();

            expect(service.getDirtyPositions().size).toBe(1);
            const dirtyPositions = service.getDirtyPositions();
            const hasDirtyPosition = Array.from(dirtyPositions).some(
                (pos) => pos.row === mockPlayer.position.row && pos.col === mockPlayer.position.col,
            );
            expect(hasDirtyPosition).toBeTrue();
        });

        it('should set an empty set of dirty positions when there are no players', () => {
            // Arrange
            service['players'].set([]);
            service['dirtyPositions'].set(new Set([{ row: 5, col: 5 }])); // Set some initial dirty position

            // Act
            service.markAllPlayerPositionsDirty();

            // Assert
            expect(service.getDirtyPositions().size).toBe(0);
            expect(service.getDirtyPositions()).toEqual(new Set());
        });
    });

    describe('initializePlayers', () => {
        it('should initialize players from participants', () => {
            const participants: SessionParticipantDto[] = [mockParticipant];

            service.initializePlayers(participants);

            expect(service.getPlayers().length).toBe(1);
            expect(playerMapperMock.mapParticipantToPlayer).toHaveBeenCalledWith(mockParticipant);
            expect(service.getDirtyPositions().size).toBe(1);

            const dirtyPositions = service.getDirtyPositions();
            const hasDirtyPosition = Array.from(dirtyPositions).some(
                (pos) => pos.row === mockPlayer.position.row && pos.col === mockPlayer.position.col,
            );
            expect(hasDirtyPosition).toBeTrue();
        });
    });

    describe('abandonGame', () => {
        it('should call playerSocket.abandonGame with correct parameters', () => {
            const mockResponse: PlayerAbandonmentResponseDto = {
                channelId: 'session1',
                success: true,
                playerId: 'player1',
            };
            playerSocketMock.abandonGame.and.returnValue(of(mockResponse));
            socketIdSubject.next('player1');
            gameInitializedSubject.next({ success: true, sessionId: 'session1' });

            service.abandonGame().subscribe();

            expect(playerSocketMock.abandonGame).toHaveBeenCalledWith('session1', 'player1');
        });

        it('should throw error if channelId is not initialized', () => {
            socketIdSubject.next('player1');

            expect(() => service.abandonGame()).toThrowError('Cannot abandon game: Channel ID or Player ID not initialized');
        });

        it('should throw error if playerId is not initialized', () => {
            gameInitializedSubject.next({ success: true, sessionId: 'session1' });

            expect(() => service.abandonGame()).toThrowError('Cannot abandon game: Channel ID or Player ID not initialized');
        });
    });

    describe('endTurn', () => {
        it('should call playerSocket.endTurn with correct parameters', () => {
            const mockResponse: PlayerEndTurnResponseDto = {
                success: true,
            };
            playerSocketMock.endTurn.and.returnValue(of(mockResponse));
            socketIdSubject.next('player1');
            gameInitializedSubject.next({ success: true, sessionId: 'session1' });

            service.endTurn().subscribe();

            expect(playerSocketMock.endTurn).toHaveBeenCalledWith('session1', 'player1');
        });

        it('should throw error if channelId is not initialized', () => {
            socketIdSubject.next('player1');

            expect(() => service.endTurn()).toThrowError('Cannot end turn: Channel ID or Player ID not initialized');
        });

        it('should throw error if playerId is not initialized', () => {
            gameInitializedSubject.next({ success: true, sessionId: 'session1' });

            expect(() => service.endTurn()).toThrowError('Cannot end turn: Channel ID or Player ID not initialized');
        });
    });

    describe('Position updates', () => {
        beforeEach(() => {
            service['players'].set([mockPlayer]);
        });

        it('should update player position when position event is received', () => {
            const positionEvent: PlayerPositionEventDto = {
                channelId: 'session1',
                playerId: 'player1',
                positionUpdate: { row: 2, col: 2 },
                updateType: PositionUpdateType.Movement,
            };

            playerPositionUpdatedSubject.next(positionEvent);

            expect(service.getPlayers()[0].position).toEqual({ row: 2, col: 2 });
            expect(service.getDirtyPositions().size).toBe(2);

            const dirtyPositions = service.getDirtyPositions();
            const hasOldPosition = Array.from(dirtyPositions).some((pos) => pos.row === mockPosition.row && pos.col === mockPosition.col);
            const hasNewPosition = Array.from(dirtyPositions).some((pos) => pos.row === 2 && pos.col === 2);
            expect(hasOldPosition).toBeTrue();
            expect(hasNewPosition).toBeTrue();
        });

        it('should do nothing if player is not found', () => {
            const positionEvent: PlayerPositionEventDto = {
                channelId: 'session1',
                playerId: 'nonexistent',
                positionUpdate: { row: 2, col: 2 },
                updateType: PositionUpdateType.Movement,
            };

            playerPositionUpdatedSubject.next(positionEvent);

            expect(service.getPlayers()[0].position).toEqual(mockPosition);
        });
    });

    describe('Abandonment updates', () => {
        beforeEach(() => {
            service['players'].set([mockPlayer]);
        });

        it('should update player abandonment status when abandonment event is received', () => {
            const abandonmentEvent: PlayerAbandonmentEventDto = {
                channelId: 'session1',
                playerId: 'player1',
                hasAbandoned: true,
            };

            playerAbandonmentUpdatedSubject.next(abandonmentEvent);

            expect(service.getPlayers()[0].hasAbandoned).toBeTrue();
            expect(service.getDirtyPositions().size).toBe(1);

            const dirtyPositions = service.getDirtyPositions();
            const hasDirtyPosition = Array.from(dirtyPositions).some((pos) => pos.row === mockPosition.row && pos.col === mockPosition.col);
            expect(hasDirtyPosition).toBeTrue();
        });

        it('should do nothing if player is not found', () => {
            const abandonmentEvent: PlayerAbandonmentEventDto = {
                channelId: 'session1',
                playerId: 'nonexistent',
                hasAbandoned: true,
            };

            playerAbandonmentUpdatedSubject.next(abandonmentEvent);

            expect(service.getPlayers()[0].hasAbandoned).toBeFalse();
        });
    });

    describe('Attribute updates', () => {
        beforeEach(() => {
            service['players'].set([mockPlayer]);
        });

        it('should update player attribute when attribute event is received', () => {
            const attributeEvent: PlayerAttributeUpdatedEventDto = {
                channelId: 'session1',
                playerId: 'player1',
                attributeType: Attribute.Health,
                newValue: healthValues.updated,
            };

            playerAttributeUpdatedSubject.next(attributeEvent);

            expect(service.getPlayers()[0].attributes[Attribute.Health]).toBe(healthValues.updated);
        });

        it('should do nothing if player is not found', () => {
            const attributeEvent: PlayerAttributeUpdatedEventDto = {
                channelId: 'session1',
                playerId: 'nonexistent',
                attributeType: Attribute.Health,
                newValue: healthValues.updated,
            };

            playerAttributeUpdatedSubject.next(attributeEvent);

            expect(service.getPlayers()[0].attributes[Attribute.Health]).toBe(healthValues.default);
        });
    });

    describe('Combat completion updates', () => {
        beforeEach(() => {
            service['players'].set([mockPlayer]);
        });

        it('should not directly update stats from combat completion events', () => {
            // The service doesn't directly handle combat completion events
            // for player stats - it only listens to CombatWinsUpdatedDto
            const combatEvent: CombatCompletedEventDto = {
                channelId: 'session1',
                winnerId: 'player1',
                loserId: 'player2',
                endReason: CombatEndReasonType.PlayerVictory,
                attackerId: 'player1',
                defenderId: 'player2',
            };

            combatCompletedSubject.next(combatEvent);

            // Verify player stats haven't changed just from combat completion
            expect(service.getPlayers()[0].combatsWon).toBe(combatWinValues.default);
            expect(service.getPlayers()[0].actionsPerRound).toBe(actionsPerRoundValues.default);

            // The server would normally emit a CombatWinsUpdatedDto after combat completion
            // Simulate this server-side behavior
            const winsUpdateEvent: CombatWinsUpdatedDto = {
                channelId: 'session1',
                playerId: 'player1',
                newValue: combatWinValues.default + 1,
            };

            combatWinsUpdatedSubject.next(winsUpdateEvent);

            // Now the wins should be updated
            expect(service.getPlayers()[0].combatsWon).toBe(combatWinValues.default + 1);
        });

        it('should handle actionsPerRound updates separately', () => {
            // Actions per round should be updated via PlayerActionsPerRoundUpdatedEventDto
            const actionsEvent: PlayerActionsPerRoundUpdatedEventDto = {
                channelId: 'session1',
                playerId: 'player1',
                newValue: actionsPerRoundValues.default - 1,
            };

            playerActionsPerRoundUpdatedSubject.next(actionsEvent);

            expect(service.getPlayers()[0].actionsPerRound).toBe(actionsPerRoundValues.default - 1);
        });

        it('should do nothing if player is not found in combat wins update', () => {
            const combatWinsEvent: CombatWinsUpdatedDto = {
                channelId: 'session1',
                playerId: 'nonexistent',
                newValue: combatWinValues.default + 1,
            };

            combatWinsUpdatedSubject.next(combatWinsEvent);

            expect(service.getPlayers()[0].combatsWon).toBe(combatWinValues.default);
        });
    });

    describe('Player ID subscription', () => {
        it('should update playerId when socket ID changes', () => {
            socketIdSubject.next('player123');
            expect(service['playerId']).toBe('player123');
        });
    });

    describe('Channel ID subscription', () => {
        it('should update channelId when game is initialized successfully', () => {
            gameInitializedSubject.next({ success: true, sessionId: 'session123' });
            expect(service['channelId']).toBe('session123');
        });

        it('should not update channelId when game initialization fails', () => {
            gameInitializedSubject.next({ success: false, sessionId: 'session123' });
            expect(service['channelId']).toBeUndefined();
        });
    });

    describe('ngOnDestroy', () => {
        it('should complete the destroy subject', () => {
            // Mock the methods instead of replacing the destroy$ object
            const nextSpy = spyOn(service['destroy$'], 'next');
            const completeSpy = spyOn(service['destroy$'], 'complete');

            service.ngOnDestroy();

            expect(nextSpy).toHaveBeenCalled();
            expect(completeSpy).toHaveBeenCalled();
        });
    });

    describe('Actions per round updates', () => {
        beforeEach(() => {
            service['players'].set([mockPlayer]);
        });

        it('should update player actions per round when event is received', () => {
            const actionsPerRoundEvent: PlayerActionsPerRoundUpdatedEventDto = {
                channelId: 'session1',
                playerId: 'player1',
                newValue: actionsPerRoundValues.updated,
            };

            playerActionsPerRoundUpdatedSubject.next(actionsPerRoundEvent);

            expect(service.getPlayers()[0].actionsPerRound).toBe(actionsPerRoundValues.updated);
        });

        it('should do nothing if player is not found', () => {
            const actionsPerRoundEvent: PlayerActionsPerRoundUpdatedEventDto = {
                channelId: 'session1',
                playerId: 'nonexistent',
                newValue: actionsPerRoundValues.updated,
            };

            playerActionsPerRoundUpdatedSubject.next(actionsPerRoundEvent);

            expect(service.getPlayers()[0].actionsPerRound).toBe(actionsPerRoundValues.default);
        });
    });

    describe('Combat wins updates', () => {
        beforeEach(() => {
            service['players'].set([mockPlayer]);
        });

        it('should update player combat wins when event is received', () => {
            const combatWinsEvent: CombatWinsUpdatedDto = {
                channelId: 'session1',
                playerId: 'player1',
                newValue: combatWinValues.updated,
            };

            combatWinsUpdatedSubject.next(combatWinsEvent);

            expect(service.getPlayers()[0].combatsWon).toBe(combatWinValues.updated);
        });

        it('should do nothing if player is not found', () => {
            const combatWinsEvent: CombatWinsUpdatedDto = {
                channelId: 'session1',
                playerId: 'nonexistent',
                newValue: combatWinValues.updated,
            };

            combatWinsUpdatedSubject.next(combatWinsEvent);

            expect(service.getPlayers()[0].combatsWon).toBe(combatWinValues.default);
        });
    });
});

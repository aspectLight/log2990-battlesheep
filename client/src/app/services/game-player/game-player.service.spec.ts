// /* eslint-disable max-lines */
// import { TestBed } from '@angular/core/testing';
// import { Position } from '@app/interfaces/game.interface';
// import { Player } from '@app/interfaces/player.interface';
// import { CombatCompletedEventDto } from '@common/dtos/combat-event.dto';
// import { SessionParticipantDto } from '@common/dtos/game-event.dto';
// import {
//     PlayerAbandonmentEventDto,
//     PlayerAbandonmentResponseDto,
//     PlayerAttributeUpdatedEventDto,
//     PlayerEndTurnResponseDto,
//     PlayerPositionEventDto,
//     PositionUpdateType,
// } from '@common/dtos/player-event.dto';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { BehaviorSubject, Subject, of } from 'rxjs';
// import { CombatSocketService } from './character-creation/combat-socket.service/combat-socket.service';
// import { GameInitializationSocketService } from './game-initialization-socket.service';
// import { GamePlayerService } from './game-player.service';
// import { PlayerSocketService } from './player-socket.service';
// import { PlayerMapper } from './player.mapper';
// import { SocketClientService } from './socket-client.service';

// // Constants to avoid magic numbers
// const healthValues = {
//     default: 10,
//     updated: 15,
// };

// describe('GamePlayerService', () => {
//     let service: GamePlayerService;
//     let playerSocketMock: jasmine.SpyObj<PlayerSocketService>;
//     let playerMapperMock: jasmine.SpyObj<PlayerMapper>;
//     let socketClientMock: jasmine.SpyObj<SocketClientService>;
//     let gameInitSocketMock: jasmine.SpyObj<GameInitializationSocketService>;
//     let combatSocketMock: jasmine.SpyObj<CombatSocketService>;

//     let playerPositionUpdatedSubject: Subject<PlayerPositionEventDto>;
//     let playerAbandonmentUpdatedSubject: Subject<PlayerAbandonmentEventDto>;
//     let playerAttributeUpdatedSubject: Subject<PlayerAttributeUpdatedEventDto>;
//     let socketIdSubject: BehaviorSubject<string | null>;
//     let gameInitializedSubject: Subject<unknown>;
//     let combatCompletedSubject: Subject<CombatCompletedEventDto>;

//     const mockPosition: Position = { row: 1, col: 1 };
//     const mockPlayer: Player = {
//         id: 'player1',
//         name: 'Player One',
//         avatar: Avatar.BlueWarrior,
//         spawnPoint: mockPosition,
//         attributeModifier: Attribute.Attack,
//         attributes: {
//             [Attribute.Attack]: 10,
//             [Attribute.Defense]: 10,
//             [Attribute.Health]: 10,
//             [Attribute.Speed]: 10,
//         },
//         maxAttributes: {
//             [Attribute.Attack]: 20,
//             [Attribute.Defense]: 20,
//             [Attribute.Health]: 20,
//             [Attribute.Speed]: 20,
//         },
//         combatsWon: 0,
//         hasAbandoned: false,
//         position: mockPosition,
//         actionsPerRound: 2,
//     };

//     const mockParticipant: SessionParticipantDto = {
//         id: 'player1',
//         name: 'Player One',
//         avatar: Avatar.BlueWarrior,
//         spawnPoint: { row: 1, col: 1 },
//         attributeModifier: Attribute.Attack,
//         attributes: {
//             [Attribute.Attack]: 10,
//             [Attribute.Defense]: 10,
//             [Attribute.Health]: 10,
//             [Attribute.Speed]: 10,
//         },
//         maxAttributes: {
//             [Attribute.Attack]: 20,
//             [Attribute.Defense]: 20,
//             [Attribute.Health]: 20,
//             [Attribute.Speed]: 20,
//         },
//         combatsWon: 0,
//         hasAbandoned: false,
//         actionsPerRound: 2,
//     };

//     beforeEach(() => {
//         playerPositionUpdatedSubject = new Subject<PlayerPositionEventDto>();
//         playerAbandonmentUpdatedSubject = new Subject<PlayerAbandonmentEventDto>();
//         playerAttributeUpdatedSubject = new Subject<PlayerAttributeUpdatedEventDto>();
//         socketIdSubject = new BehaviorSubject<string | null>(null);
//         gameInitializedSubject = new Subject();
//         combatCompletedSubject = new Subject<CombatCompletedEventDto>();

//         playerSocketMock = jasmine.createSpyObj('PlayerSocketService', [
//             'onPlayerPositionUpdated',
//             'onPlayerAbandonmentUpdated',
//             'onPlayerAttributeUpdated',
//             'abandonGame',
//             'endTurn',
//         ]);

//         playerMapperMock = jasmine.createSpyObj('PlayerMapper', ['mapParticipantToPlayer', 'mapPositionEventToPosition']);

//         socketClientMock = jasmine.createSpyObj('SocketClientService', ['getSocketId$']);

//         gameInitSocketMock = jasmine.createSpyObj('GameInitializationSocketService', ['onGameInitialized']);

//         combatSocketMock = jasmine.createSpyObj('CombatSocketService', ['onCombatCompleted']);

//         playerSocketMock.onPlayerPositionUpdated.and.returnValue(playerPositionUpdatedSubject.asObservable());
//         playerSocketMock.onPlayerAbandonmentUpdated.and.returnValue(playerAbandonmentUpdatedSubject.asObservable());
//         playerSocketMock.onPlayerAttributeUpdated.and.returnValue(playerAttributeUpdatedSubject.asObservable());
//         socketClientMock.getSocketId$.and.returnValue(socketIdSubject.asObservable());
//         gameInitSocketMock.onGameInitialized.and.returnValue(gameInitializedSubject.asObservable());
//         combatSocketMock.onCombatCompleted.and.returnValue(combatCompletedSubject.asObservable());

//         playerMapperMock.mapParticipantToPlayer.and.returnValue(mockPlayer);
//         playerMapperMock.mapPositionEventToPosition.and.returnValue({ row: 2, col: 2 });

//         TestBed.configureTestingModule({
//             providers: [
//                 GamePlayerService,
//                 { provide: PlayerSocketService, useValue: playerSocketMock },
//                 { provide: PlayerMapper, useValue: playerMapperMock },
//                 { provide: SocketClientService, useValue: socketClientMock },
//                 { provide: GameInitializationSocketService, useValue: gameInitSocketMock },
//                 { provide: CombatSocketService, useValue: combatSocketMock },
//             ],
//         });

//         service = TestBed.inject(GamePlayerService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('getPlayers', () => {
//         it('should return players array', () => {
//             const players = service.getPlayers();
//             expect(players).toEqual([]);
//         });
//     });

//     describe('getDirtyPositions', () => {
//         it('should return dirty positions set', () => {
//             const dirtyPositions = service.getDirtyPositions();
//             expect(dirtyPositions).toEqual(new Set());
//         });
//     });

//     describe('clearDirtyPositions', () => {
//         it('should clear dirty positions', () => {
//             service['dirtyPositions'].set(new Set([{ row: 1, col: 1 }]));
//             expect(service.getDirtyPositions().size).toBe(1);

//             service.clearDirtyPositions();
//             expect(service.getDirtyPositions().size).toBe(0);
//         });
//     });

//     describe('markAllPlayerPositionsDirty', () => {
//         it('should mark all player positions as dirty', () => {
//             service['players'].set([mockPlayer]);

//             service.markAllPlayerPositionsDirty();

//             expect(service.getDirtyPositions().size).toBe(1);
//             const dirtyPositions = service.getDirtyPositions();
//             const hasDirtyPosition = Array.from(dirtyPositions).some(
//                 (pos) => pos.row === mockPlayer.position.row && pos.col === mockPlayer.position.col,
//             );
//             expect(hasDirtyPosition).toBeTrue();
//         });

//         it('should set an empty set of dirty positions when there are no players', () => {
//             service['players'].set([]);

//             service.markAllPlayerPositionsDirty();

//             expect(service.getDirtyPositions().size).toBe(0);
//             expect(service.getDirtyPositions()).toEqual(new Set());
//         });
//     });

//     describe('initializePlayers', () => {
//         it('should initialize players from participants', () => {
//             const participants: SessionParticipantDto[] = [mockParticipant];

//             service.initializePlayers(participants);

//             expect(service.getPlayers().length).toBe(1);
//             expect(playerMapperMock.mapParticipantToPlayer).toHaveBeenCalledWith(mockParticipant);
//             expect(service.getDirtyPositions().size).toBe(1);

//             const dirtyPositions = service.getDirtyPositions();
//             const hasDirtyPosition = Array.from(dirtyPositions).some(
//                 (pos) => pos.row === mockPlayer.position.row && pos.col === mockPlayer.position.col,
//             );
//             expect(hasDirtyPosition).toBeTrue();
//         });
//     });

//     describe('abandonGame', () => {
//         it('should call playerSocket.abandonGame with correct parameters', () => {
//             const mockResponse: PlayerAbandonmentResponseDto = {
//                 channelId: 'session1',
//                 success: true,
//                 playerId: 'player1',
//             };
//             playerSocketMock.abandonGame.and.returnValue(of(mockResponse));
//             socketIdSubject.next('player1');
//             gameInitializedSubject.next({ success: true, sessionId: 'session1' });

//             service.abandonGame().subscribe();

//             expect(playerSocketMock.abandonGame).toHaveBeenCalledWith('session1', 'player1');
//         });

//         it('should throw error if channelId is not initialized', () => {
//             socketIdSubject.next('player1');

//             expect(() => service.abandonGame()).toThrowError('Cannot abandon game: Channel ID or Player ID not initialized');
//         });

//         it('should throw error if playerId is not initialized', () => {
//             gameInitializedSubject.next({ success: true, sessionId: 'session1' });

//             expect(() => service.abandonGame()).toThrowError('Cannot abandon game: Channel ID or Player ID not initialized');
//         });
//     });

//     describe('endTurn', () => {
//         it('should call playerSocket.endTurn with correct parameters', () => {
//             const mockResponse: PlayerEndTurnResponseDto = {
//                 success: true,
//             };
//             playerSocketMock.endTurn.and.returnValue(of(mockResponse));
//             socketIdSubject.next('player1');
//             gameInitializedSubject.next({ success: true, sessionId: 'session1' });

//             service.endTurn().subscribe();

//             expect(playerSocketMock.endTurn).toHaveBeenCalledWith('session1', 'player1');
//         });

//         it('should throw error if channelId is not initialized', () => {
//             socketIdSubject.next('player1');

//             expect(() => service.endTurn()).toThrowError('Cannot end turn: Channel ID or Player ID not initialized');
//         });

//         it('should throw error if playerId is not initialized', () => {
//             gameInitializedSubject.next({ success: true, sessionId: 'session1' });

//             expect(() => service.endTurn()).toThrowError('Cannot end turn: Channel ID or Player ID not initialized');
//         });
//     });

//     describe('Position updates', () => {
//         beforeEach(() => {
//             service['players'].set([mockPlayer]);
//         });

//         it('should update player position when position event is received', () => {
//             const positionEvent: PlayerPositionEventDto = {
//                 channelId: 'session1',
//                 playerId: 'player1',
//                 positionUpdate: { row: 2, col: 2 },
//                 updateType: PositionUpdateType.Movement,
//             };

//             playerPositionUpdatedSubject.next(positionEvent);

//             expect(service.getPlayers()[0].position).toEqual({ row: 2, col: 2 });
//             expect(service.getDirtyPositions().size).toBe(2);

//             const dirtyPositions = service.getDirtyPositions();
//             const hasOldPosition = Array.from(dirtyPositions).some((pos) => pos.row === mockPosition.row && pos.col === mockPosition.col);
//             const hasNewPosition = Array.from(dirtyPositions).some((pos) => pos.row === 2 && pos.col === 2);
//             expect(hasOldPosition).toBeTrue();
//             expect(hasNewPosition).toBeTrue();
//         });

//         it('should do nothing if player is not found', () => {
//             const positionEvent: PlayerPositionEventDto = {
//                 channelId: 'session1',
//                 playerId: 'nonexistent',
//                 positionUpdate: { row: 2, col: 2 },
//                 updateType: PositionUpdateType.Movement,
//             };

//             playerPositionUpdatedSubject.next(positionEvent);

//             expect(service.getPlayers()[0].position).toEqual(mockPosition);
//         });
//     });

//     describe('Abandonment updates', () => {
//         beforeEach(() => {
//             service['players'].set([mockPlayer]);
//         });

//         it('should update player abandonment status when abandonment event is received', () => {
//             const abandonmentEvent: PlayerAbandonmentEventDto = {
//                 channelId: 'session1',
//                 playerId: 'player1',
//                 attributes: mockPlayer.attributes,
//                 hasAbandoned: true,
//             };

//             playerAbandonmentUpdatedSubject.next(abandonmentEvent);

//             expect(service.getPlayers()[0].hasAbandoned).toBeTrue();
//             expect(service.getDirtyPositions().size).toBe(1);

//             const dirtyPositions = service.getDirtyPositions();
//             const hasDirtyPosition = Array.from(dirtyPositions).some((pos) => pos.row === mockPosition.row && pos.col === mockPosition.col);
//             expect(hasDirtyPosition).toBeTrue();
//         });

//         it('should do nothing if player is not found', () => {
//             const abandonmentEvent: PlayerAbandonmentEventDto = {
//                 channelId: 'session1',
//                 playerId: 'nonexistent',
//                 attributes: mockPlayer.attributes,
//                 hasAbandoned: true,
//             };

//             playerAbandonmentUpdatedSubject.next(abandonmentEvent);

//             expect(service.getPlayers()[0].hasAbandoned).toBeFalse();
//         });
//     });

//     describe('Attribute updates', () => {
//         beforeEach(() => {
//             service['players'].set([mockPlayer]);
//         });

//         it('should update player attribute when attribute event is received', () => {
//             const attributeEvent: PlayerAttributeUpdatedEventDto = {
//                 channelId: 'session1',
//                 playerId: 'player1',
//                 attributeType: Attribute.Health,
//                 newValue: healthValues.updated,
//             };

//             playerAttributeUpdatedSubject.next(attributeEvent);

//             expect(service.getPlayers()[0].attributes[Attribute.Health]).toBe(healthValues.updated);
//         });

//         it('should do nothing if player is not found', () => {
//             const attributeEvent: PlayerAttributeUpdatedEventDto = {
//                 channelId: 'session1',
//                 playerId: 'nonexistent',
//                 attributeType: Attribute.Health,
//                 newValue: healthValues.updated,
//             };

//             playerAttributeUpdatedSubject.next(attributeEvent);

//             expect(service.getPlayers()[0].attributes[Attribute.Health]).toBe(healthValues.default);
//         });
//     });

//     describe('Combat completion updates', () => {
//         beforeEach(() => {
//             service['players'].set([mockPlayer]);
//         });

//         it('should update winner stats when combat completion event is received', () => {
//             const combatEvent: CombatCompletedEventDto = {
//                 channelId: 'session1',
//                 winnerId: 'player1',
//                 loserId: 'player2',
//             };

//             combatCompletedSubject.next(combatEvent);

//             expect(service.getPlayers()[0].combatsWon).toBe(1);
//             expect(service.getPlayers()[0].actionsPerRound).toBe(1);
//         });

//         it('should not reduce actionsPerRound below 0', () => {
//             const updatedPlayer = { ...mockPlayer, actionsPerRound: 0 };
//             service['players'].set([updatedPlayer]);

//             const combatEvent: CombatCompletedEventDto = {
//                 channelId: 'session1',
//                 winnerId: 'player1',
//                 loserId: 'player2',
//             };

//             combatCompletedSubject.next(combatEvent);

//             expect(service.getPlayers()[0].actionsPerRound).toBe(0);
//         });

//         it('should do nothing if player is not found', () => {
//             const combatEvent: CombatCompletedEventDto = {
//                 channelId: 'session1',
//                 winnerId: 'nonexistent',
//                 loserId: 'player2',
//             };

//             combatCompletedSubject.next(combatEvent);

//             expect(service.getPlayers()[0].combatsWon).toBe(0);
//         });
//     });

//     describe('Player ID subscription', () => {
//         it('should update playerId when socket ID changes', () => {
//             socketIdSubject.next('player123');
//             expect(service['playerId']).toBe('player123');
//         });
//     });

//     describe('Channel ID subscription', () => {
//         it('should update channelId when game is initialized successfully', () => {
//             gameInitializedSubject.next({ success: true, sessionId: 'session123' });
//             expect(service['channelId']).toBe('session123');
//         });

//         it('should not update channelId when game initialization fails', () => {
//             gameInitializedSubject.next({ success: false, sessionId: 'session123' });
//             expect(service['channelId']).toBeUndefined();
//         });
//     });

//     describe('ngOnDestroy', () => {
//         it('should complete the destroy subject', () => {
//             // Mock the methods instead of replacing the destroy$ object
//             const nextSpy = spyOn(service['destroy$'], 'next');
//             const completeSpy = spyOn(service['destroy$'], 'complete');

//             service.ngOnDestroy();

//             expect(nextSpy).toHaveBeenCalled();
//             expect(completeSpy).toHaveBeenCalled();
//         });
//     });
// });

// import { TestBed } from '@angular/core/testing';
// import { MouseButton, PlayerMovementState } from '@app/enums/game.enum';
// import { Position } from '@app/interfaces/game.interface';
// import { Player } from '@app/interfaces/player.interface';
// import { CombatInitializeResponseDto, CombatResponseStatus } from '@common/dto/combat-event.dto';
// import { MovementCompletionDto } from '@common/dto/player-event.dto';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { of, Subject } from 'rxjs';
// import { DebugModeStateService } from '../debug-mode-state/debug-mode-state.service';
// import { GameInitializationSocketService } from '../game-initialization-socket/game-initialization-socket.service';
// import { GamePlayerService } from '../game-player.service';
// import { GameStateService } from '../game-state.service';
// import { PlayerSocketService } from '../player-socket.service';
// import { SelectedTileService } from '../selected-tile.service';
// import { CombatSocketService } from './combat/combat-socket.service';
// import { GameCanvasControllerService } from './game-canvas-controller.service';

// describe('GameCanvasControllerService', () => {
//     let service: GameCanvasControllerService;
//     let playerSocketMock: jasmine.SpyObj<PlayerSocketService>;
//     let gameInitSocketMock: jasmine.SpyObj<GameInitializationSocketService>;
//     let gameStateMock: jasmine.SpyObj<GameStateService>;
//     let gamePlayerServiceMock: jasmine.SpyObj<GamePlayerService>;
//     let combatSocketMock: jasmine.SpyObj<CombatSocketService>;
//     let selectedTileServiceMock: jasmine.SpyObj<SelectedTileService>;
//     let debugModeServiceMock: jasmine.SpyObj<DebugModeStateService>;

//     const mockMovementComplete$ = new Subject<MovementCompletionDto>();
//     const mockGameInitialized$ = new Subject<{ success: boolean; sessionId: string }>();
//     const mockPosition: Position = { row: 1, col: 1 };
//     const mockPlayerId = 'player1';
//     const mockChannelId = 'channel1';

//     const mockPlayer: Player = {
//         id: mockPlayerId,
//         name: 'Test Player',
//         avatar: Avatar.BlueWarrior,
//         spawnPoint: { row: 0, col: 0 },
//         attributeModifier: Attribute.Attack,
//         attributes: {
//             [Attribute.Health]: 10,
//             [Attribute.Attack]: 5,
//             [Attribute.Defense]: 3,
//             [Attribute.Speed]: 2,
//         },
//         maxAttributes: {
//             [Attribute.Health]: 10,
//             [Attribute.Attack]: 5,
//             [Attribute.Defense]: 3,
//             [Attribute.Speed]: 2,
//         },
//         combatsWon: 0,
//         hasAbandoned: false,
//         position: { row: 0, col: 0 },
//         actionsPerRound: 1,
//     };

//     beforeEach(() => {
//         playerSocketMock = jasmine.createSpyObj('PlayerSocketService', ['moveToPosition', 'onMovementComplete']);
//         gameInitSocketMock = jasmine.createSpyObj('GameInitializationSocketService', ['onGameInitialized']);
//         gameStateMock = jasmine.createSpyObj('GameStateService', ['myPlayerId', 'isMyTurn'], {
//             myPlayerId: jasmine.createSpy().and.returnValue(mockPlayerId),
//             isMyTurn: jasmine.createSpy().and.returnValue(true),
//         });
//         gamePlayerServiceMock = jasmine.createSpyObj('GamePlayerService', ['getPlayers']);
//         combatSocketMock = jasmine.createSpyObj('CombatSocketService', ['initiateCombat']);
//         selectedTileServiceMock = jasmine.createSpyObj('SelectedTileService', ['toggleSelectedPosition']);
//         debugModeServiceMock = jasmine.createSpyObj('DebugModeStateService', ['isDebugModeEnabled']);

//         playerSocketMock.onMovementComplete.and.returnValue(mockMovementComplete$);
//         gameInitSocketMock.onGameInitialized.and.returnValue(mockGameInitialized$);

//         TestBed.configureTestingModule({
//             providers: [
//                 GameCanvasControllerService,
//                 { provide: PlayerSocketService, useValue: playerSocketMock },
//                 { provide: GameInitializationSocketService, useValue: gameInitSocketMock },
//                 { provide: GameStateService, useValue: gameStateMock },
//                 { provide: GamePlayerService, useValue: gamePlayerServiceMock },
//                 { provide: CombatSocketService, useValue: combatSocketMock },
//                 { provide: SelectedTileService, useValue: selectedTileServiceMock },
//                 { provide: DebugModeStateService, useValue: debugModeServiceMock },
//             ],
//         });

//         service = TestBed.inject(GameCanvasControllerService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     it('should initialize with idle movement state', () => {
//         expect(service.movementState()).toBe(PlayerMovementState.Idle);
//     });

//     it('should set channelId when game is initialized successfully', () => {
//         mockGameInitialized$.next({ success: true, sessionId: mockChannelId });

//         // Test private property via a method that uses it
//         debugModeServiceMock.isDebugModeEnabled.and.returnValue(true);
//         playerSocketMock.moveToPosition.and.returnValue(of({ success: true }));
//         gamePlayerServiceMock.getPlayers.and.returnValue([]);

//         service.onMouseDown(new MouseEvent('mousedown', { button: MouseButton.Left }), mockPosition);

//         expect(playerSocketMock.moveToPosition).toHaveBeenCalledWith(mockChannelId, mockPosition);
//     });

//     it('should handle right click by toggling selected position', () => {
//         const mockEvent = new MouseEvent('mousedown', { button: MouseButton.Right });

//         service.onMouseDown(mockEvent, mockPosition);

//         expect(selectedTileServiceMock.toggleSelectedPosition).toHaveBeenCalledWith(mockPosition);
//     });

//     it('should not process left click if player cannot interact', () => {
//         gameStateMock.isMyTurn.and.returnValue(false);
//         const mockEvent = new MouseEvent('mousedown', { button: MouseButton.Left });

//         service.onMouseDown(mockEvent, mockPosition);

//         expect(playerSocketMock.moveToPosition).not.toHaveBeenCalled();
//     });

//     it('should request movement when position is valid and no player at position', () => {
//         mockGameInitialized$.next({ success: true, sessionId: mockChannelId });
//         gamePlayerServiceMock.getPlayers.and.returnValue([]);
//         playerSocketMock.moveToPosition.and.returnValue(of({ success: true }));

//         const mockEvent = new MouseEvent('mousedown', { button: MouseButton.Left });
//         service.onMouseDown(mockEvent, mockPosition);

//         expect(playerSocketMock.moveToPosition).toHaveBeenCalledWith(mockChannelId, mockPosition);
//         expect(service.movementState()).toBe(PlayerMovementState.Moving);
//     });

//     it('should not request movement when position is invalid', () => {
//         mockGameInitialized$.next({ success: true, sessionId: mockChannelId });
//         gamePlayerServiceMock.getPlayers.and.returnValue([]);
//         debugModeServiceMock.isDebugModeEnabled.and.returnValue(false);

//         service.validatePosition = () => false;

//         const mockEvent = new MouseEvent('mousedown', { button: MouseButton.Left });
//         service.onMouseDown(mockEvent, mockPosition);

//         expect(playerSocketMock.moveToPosition).not.toHaveBeenCalled();
//     });

//     it('should bypass position validation in debug mode', () => {
//         mockGameInitialized$.next({ success: true, sessionId: mockChannelId });
//         gamePlayerServiceMock.getPlayers.and.returnValue([]);
//         debugModeServiceMock.isDebugModeEnabled.and.returnValue(true);
//         playerSocketMock.moveToPosition.and.returnValue(of({ success: true }));

//         service.validatePosition = () => false;

//         const mockEvent = new MouseEvent('mousedown', { button: MouseButton.Left });
//         service.onMouseDown(mockEvent, mockPosition);

//         expect(playerSocketMock.moveToPosition).toHaveBeenCalledWith(mockChannelId, mockPosition);
//     });

//     it('should set movement state to idle when movement completes', () => {
//         service.movementState.set(PlayerMovementState.Moving);

//         mockMovementComplete$.next({
//             channelId: mockChannelId,
//             playerId: mockPlayerId,
//             finalPosition: { row: 0, col: 0 },
//             possiblePositions: [],
//         });

//         expect(service.movementState()).toBe(PlayerMovementState.Idle);
//     });

//     it('should set movement state to idle when movement request fails', () => {
//         mockGameInitialized$.next({ success: true, sessionId: mockChannelId });
//         gamePlayerServiceMock.getPlayers.and.returnValue([]);
//         playerSocketMock.moveToPosition.and.returnValue(of({ success: false }));

//         const mockEvent = new MouseEvent('mousedown', { button: MouseButton.Left });
//         service.onMouseDown(mockEvent, mockPosition);

//         expect(service.movementState()).toBe(PlayerMovementState.Idle);
//     });

//     it('should not initiate combat when clicking on own player', () => {
//         const myPlayer = { ...mockPlayer, position: mockPosition };
//         gamePlayerServiceMock.getPlayers.and.returnValue([myPlayer]);

//         const mockEvent = new MouseEvent('mousedown', { button: MouseButton.Left });
//         service.onMouseDown(mockEvent, mockPosition);

//         expect(combatSocketMock.initiateCombat).not.toHaveBeenCalled();
//     });

//     it('should initiate combat when clicking on adjacent player and has actions available', () => {
//         mockGameInitialized$.next({ success: true, sessionId: mockChannelId });

//         const myPlayer = { ...mockPlayer };
//         const enemyPlayer = {
//             ...mockPlayer,
//             id: 'enemy1',
//             position: { row: 0, col: 1 }, // Adjacent to myPlayer
//         };

//         gamePlayerServiceMock.getPlayers.and.returnValue([myPlayer, enemyPlayer]);

//         const mockCombatResponse: CombatInitializeResponseDto = {
//             status: CombatResponseStatus.Success,
//             defenderId: enemyPlayer.id,
//         };

//         combatSocketMock.initiateCombat.and.returnValue(of(mockCombatResponse));

//         const mockEvent = new MouseEvent('mousedown', { button: MouseButton.Left });
//         service.onMouseDown(mockEvent, enemyPlayer.position);

//         expect(combatSocketMock.initiateCombat).toHaveBeenCalledWith('enemy1', mockChannelId);
//     });

//     it('should not initiate combat when player has no actions available', () => {
//         mockGameInitialized$.next({ success: true, sessionId: mockChannelId });

//         const myPlayer = { ...mockPlayer, actionsPerRound: 0 };
//         const enemyPlayer = {
//             ...mockPlayer,
//             id: 'enemy1',
//             position: { row: 0, col: 1 }, // Adjacent to myPlayer
//         };

//         gamePlayerServiceMock.getPlayers.and.returnValue([myPlayer, enemyPlayer]);

//         const mockEvent = new MouseEvent('mousedown', { button: MouseButton.Left });
//         service.onMouseDown(mockEvent, enemyPlayer.position);

//         expect(combatSocketMock.initiateCombat).not.toHaveBeenCalled();
//     });

//     it('should not initiate combat when player is not adjacent', () => {
//         mockGameInitialized$.next({ success: true, sessionId: mockChannelId });

//         const myPlayer = { ...mockPlayer };
//         const enemyPlayer = {
//             ...mockPlayer,
//             id: 'enemy1',
//             position: { row: 2, col: 2 }, // Not adjacent to myPlayer
//         };

//         gamePlayerServiceMock.getPlayers.and.returnValue([myPlayer, enemyPlayer]);

//         const mockEvent = new MouseEvent('mousedown', { button: MouseButton.Left });
//         service.onMouseDown(mockEvent, enemyPlayer.position);

//         expect(combatSocketMock.initiateCombat).not.toHaveBeenCalled();
//     });

//     it('should handle initiate combat failures gracefully', (done) => {
//         mockGameInitialized$.next({ success: true, sessionId: mockChannelId });

//         const myPlayer = { ...mockPlayer };
//         const enemyPlayer = {
//             ...mockPlayer,
//             id: 'enemy1',
//             position: { row: 0, col: 1 }, // Adjacent to myPlayer
//         };

//         gamePlayerServiceMock.getPlayers.and.returnValue([myPlayer, enemyPlayer]);

//         const errorResponse: CombatInitializeResponseDto = {
//             status: CombatResponseStatus.ServerError,
//         };

//         combatSocketMock.initiateCombat.and.returnValue(of(errorResponse));

//         const mockEvent = new MouseEvent('mousedown', { button: MouseButton.Left });
//         service.onMouseDown(mockEvent, enemyPlayer.position);

//         // Use setTimeout to wait for async operations to complete
//         setTimeout(() => {
//             expect(service.movementState()).toBe(PlayerMovementState.Idle);
//             done();
//         }, 0);
//     });

//     it('should clean up subscriptions on destroy', () => {
//         const nextSpy = spyOn(service['destroy$'], 'next');
//         const completeSpy = spyOn(service['destroy$'], 'complete');

//         service.ngOnDestroy();

//         expect(nextSpy).toHaveBeenCalled();
//         expect(completeSpy).toHaveBeenCalled();
//     });
// });

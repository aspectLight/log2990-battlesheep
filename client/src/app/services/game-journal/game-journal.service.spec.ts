/* eslint-disable @typescript-eslint/ban-types */
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable max-lines */
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { UNKNOWN_PLAYER_NAME } from '@app/constants/chat.constants';
import { ITEM_LABELS } from '@app/constants/game-board-editor.constants';
import { COMBAT_COMPLETION_DELAY, GAME_END_DELAY, JOURNAL_MESSAGES } from '@app/constants/journal-messages.constants';
import { JournalEventType } from '@app/enums/journal.enum';
import { JournalEntry } from '@app/interfaces/communication/journal.interface';
import { DebugModeSocketService } from '@app/services/debug-mode-socket/debug-mode-socket.service';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { GameStateSocketService } from '@app/services/game-state-socket/game-state-socket.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { JournalMessageHandlersService } from '@app/services/journal-message-handler/journal-message-handlers.service';
import { PlayerSocketService } from '@app/services/player-socket/player-socket.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { BoardUpdatedEventDto, WorldGridEvent } from '@common/dtos/board-event.dto';
import { CombatAction, CombatEndReasonType, CombatSocketEvent } from '@common/dtos/combat-event.dto';
import { DebugModeChangedEventDto } from '@common/dtos/debug-event.dto';
import { CurrentPlayerChangedEventDto, GameSocketEvent } from '@common/dtos/game-event.dto';
import {
    PlayerAbandonmentEventDto,
    PlayerInventoryChoiceRequestDto,
    PlayerItemPickupEventDto,
    PlayerSocketEvent,
} from '@common/dtos/player-event.dto';
import { WaitingRoomEvent } from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { ItemType } from '@common/enums/item.enum';
import { DoorState } from '@common/enums/tile.enum';
import { BehaviorSubject } from 'rxjs';
import { GameJournalService } from './game-journal.service';

// Small buffer for timers in tests
const TIMER_BUFFER = 10;

fdescribe('GameJournalService', () => {
    let service: GameJournalService;
    let socketClientMock: jasmine.SpyObj<SocketClientService>;
    let debugModeSocketMock: jasmine.SpyObj<DebugModeSocketService>;
    let gamePlayerServiceMock: jasmine.SpyObj<GamePlayerService>;
    let gameStateServiceMock: jasmine.SpyObj<GameStateService>;
    let messageHandlersMock: jasmine.SpyObj<JournalMessageHandlersService>;
    let gameStateSocketMock: jasmine.SpyObj<GameStateSocketService>;
    let playerSocketServiceMock: jasmine.SpyObj<PlayerSocketService>;

    const currentPlayerIdSubject = new BehaviorSubject<string | null>('player1');
    const adminIdSubject = new BehaviorSubject<string | null>('admin1');
    const debugModeChangedSubject = new BehaviorSubject<DebugModeChangedEventDto>({
        channelId: 'channel1',
        debugModeEnabled: true,
    });
    const currentPlayerChangedSubject = new BehaviorSubject<CurrentPlayerChangedEventDto>({
        channelId: 'channel1',
        playerId: 'player2',
    });
    const playerItemPickupSubject = new BehaviorSubject<PlayerItemPickupEventDto>({
        channelId: 'channel1',
        playerId: 'player1',
        itemType: ItemType.Potion,
        position: { row: 0, col: 0 },
    });
    const playerAbandonmentSubject = new BehaviorSubject<PlayerAbandonmentEventDto>({
        channelId: 'channel1',
        playerId: 'player2',
        hasAbandoned: true,
    });

    beforeEach(() => {
        socketClientMock = jasmine.createSpyObj('SocketClientService', ['on']);
        debugModeSocketMock = jasmine.createSpyObj('DebugModeSocketService', ['onDebugModeChanged']);
        gamePlayerServiceMock = jasmine.createSpyObj('GamePlayerService', ['players']);
        gameStateServiceMock = jasmine.createSpyObj('GameStateService', ['myPlayerId', 'adminId']);
        messageHandlersMock = jasmine.createSpyObj('JournalMessageHandlersService', [
            'getTurnChangeMessage',
            'getCombatStartMessage',
            'getCombatTurnHandler',
            'getCombatActionMessage',
            'getCombatEndMessage',
            'getDoorStateChangeMessage',
            'getDebugModeChangeMessage',
            'getGameEndMessage',
        ]);
        gameStateSocketMock = jasmine.createSpyObj('GameStateSocketService', ['onCurrentPlayerChanged']);
        playerSocketServiceMock = jasmine.createSpyObj('PlayerSocketService', ['onItemPickup', 'onPlayerAbandonmentUpdated']);

        // Mock returns
        // Both myPlayerId and adminId are function calls that return values from signals
        gameStateServiceMock.myPlayerId.and.returnValue('player1');
        gameStateServiceMock.adminId.and.returnValue('admin1');

        // Create complete player objects that match the expected interface
        gamePlayerServiceMock.players.and.returnValue([
            {
                id: 'player1',
                name: 'Player One',
                avatar: Avatar.BlueWarrior,
                spawnPoint: { row: 0, col: 0 },
                attributeModifier: Attribute.Attack,
                attributes: {
                    [Attribute.Health]: 10,
                    [Attribute.Speed]: 5,
                    [Attribute.Attack]: 7,
                    [Attribute.Defense]: 6,
                },
                maxAttributes: {
                    [Attribute.Health]: 20,
                    [Attribute.Speed]: 10,
                    [Attribute.Attack]: 15,
                    [Attribute.Defense]: 12,
                },
                combatsWon: 0,
                hasAbandoned: false,
                actionsPerRound: 2,
                position: { row: 0, col: 0 },
            },
            {
                id: 'player2',
                name: 'Player Two',
                avatar: Avatar.RedWarrior,
                spawnPoint: { row: 1, col: 1 },
                attributeModifier: Attribute.Defense,
                attributes: {
                    [Attribute.Health]: 8,
                    [Attribute.Speed]: 6,
                    [Attribute.Attack]: 5,
                    [Attribute.Defense]: 4,
                },
                maxAttributes: {
                    [Attribute.Health]: 16,
                    [Attribute.Speed]: 12,
                    [Attribute.Attack]: 10,
                    [Attribute.Defense]: 8,
                },
                combatsWon: 0,
                hasAbandoned: false,
                actionsPerRound: 1,
                position: { row: 1, col: 1 },
            },
        ]);

        debugModeSocketMock.onDebugModeChanged.and.returnValue(debugModeChangedSubject.asObservable());
        gameStateSocketMock.onCurrentPlayerChanged.and.returnValue(currentPlayerChangedSubject.asObservable());
        playerSocketServiceMock.onItemPickup.and.returnValue(playerItemPickupSubject.asObservable());
        playerSocketServiceMock.onPlayerAbandonmentUpdated.and.returnValue(playerAbandonmentSubject.asObservable());

        // Mock message handlers
        messageHandlersMock.getTurnChangeMessage.and.returnValue('Turn changed to player2');
        messageHandlersMock.getCombatStartMessage.and.returnValue('Combat started');
        messageHandlersMock.getCombatTurnHandler.and.returnValue(() => 'Combat turn handler message');
        messageHandlersMock.getCombatActionMessage.and.returnValue('Combat action message');
        messageHandlersMock.getCombatEndMessage.and.returnValue('Combat ended');
        messageHandlersMock.getDoorStateChangeMessage.and.returnValue('Door state changed');
        messageHandlersMock.getDebugModeChangeMessage.and.returnValue('Debug mode changed');
        messageHandlersMock.getGameEndMessage.and.callFake((playerId, winnerId) => {
            return playerId === winnerId
                ? JOURNAL_MESSAGES.gameEnd.youWon
                : JOURNAL_MESSAGES.gameEnd.playerWon(gamePlayerServiceMock.players().find((p) => p.id === winnerId)?.name || 'Unknown');
        });

        // Mock socketClient.on for different events
        setupSocketMocks();

        TestBed.configureTestingModule({
            providers: [
                GameJournalService,
                { provide: SocketClientService, useValue: socketClientMock },
                { provide: DebugModeSocketService, useValue: debugModeSocketMock },
                { provide: GamePlayerService, useValue: gamePlayerServiceMock },
                { provide: GameStateService, useValue: gameStateServiceMock },
                { provide: JournalMessageHandlersService, useValue: messageHandlersMock },
                { provide: GameStateSocketService, useValue: gameStateSocketMock },
                { provide: PlayerSocketService, useValue: playerSocketServiceMock },
            ],
        });

        service = TestBed.inject(GameJournalService);
    });

    function setupSocketMocks() {
        socketClientMock.on.and.callFake((event: string, callback: Function) => {
            if (event === GameSocketEvent.GameEnded) {
                callback({ winnerId: 'player1', channelId: 'channel1' });
            } else if (event === CombatSocketEvent.Initialized) {
                callback({ attackerId: 'player1', defenderId: 'player2', channelId: 'channel1' });
            } else if (event === CombatSocketEvent.Turn) {
                callback({ attackerId: 'player1', defenderId: 'player2', currentAttackerId: 'player1', channelId: 'channel1' });
            } else if (event === CombatSocketEvent.ActionCompleted) {
                callback({
                    attackerId: 'player1',
                    defenderId: 'player2',
                    actionTaken: CombatAction.Attack,
                    isSuccessful: true,
                    channelId: 'channel1',
                });
            } else if (event === CombatSocketEvent.Completed) {
                callback({
                    attackerId: 'player1',
                    defenderId: 'player2',
                    winnerId: 'player1',
                    loserId: 'player2',
                    endReason: CombatEndReasonType.PlayerVictory,
                    channelId: 'channel1',
                });
            } else if (event === WorldGridEvent.GridUpdated) {
                callback({
                    targetElement: {
                        doorState: DoorState.Open,
                        position: { row: 0, col: 0 },
                    },
                    playerId: 'player1',
                    channelId: 'channel1',
                } as BoardUpdatedEventDto);
            } else if (event === WaitingRoomEvent.PlayerLeftNotification) {
                callback({ playerId: 'player2', roomId: 'room1' });
            } else if (event === WaitingRoomEvent.PlayerKickedNotification) {
                callback({ playerId: 'player2', roomId: 'room1' });
            } else if (event === PlayerSocketEvent.InventoryFull) {
                callback({
                    playerId: 'player1',
                    newItemType: ItemType.Potion,
                    channelId: 'channel1',
                    currentItems: [ItemType.Potion],
                    position: { row: 0, col: 0 },
                });
            } else if (event === PlayerSocketEvent.InventoryChoice) {
                callback({
                    playerId: 'player1',
                    itemToDiscard: ItemType.Potion,
                    position: { row: 0, col: 0 },
                    channelId: 'channel1',
                } as PlayerInventoryChoiceRequestDto);
            }
            return {} as any;
        });
    }

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('getEntries', () => {
        it('should return an observable of journal entries', () => {
            // Arrange
            let result: JournalEntry[] | undefined;
            service.clear(); // Clear all existing entries before test

            // Act
            service.getEntries().subscribe((entries) => {
                result = entries;
            });

            // Assert
            expect(result).toEqual([]);
        });
    });

    describe('addEntry', () => {
        it('should add a new entry to the journal', () => {
            // Arrange
            const type = JournalEventType.NewTurn;
            const message = 'Test message';
            let result: JournalEntry[] | undefined;
            service.clear(); // Clear all existing entries

            // Act
            service.addEntry(type, message);
            service.getEntries().subscribe((entries) => {
                result = entries;
            });

            // Assert
            expect(result?.length).toBe(1);
            expect(result?.[0].type).toBe(type);
            expect(result?.[0].message).toBe(message);
        });
    });

    describe('clear', () => {
        it('should clear all entries from the journal', () => {
            // Arrange
            service.addEntry(JournalEventType.NewTurn, 'Test message');
            let result: JournalEntry[] | undefined;

            // Act
            service.clear();
            service.getEntries().subscribe((entries) => {
                result = entries;
            });

            // Assert
            expect(result?.length).toBe(0);
        });
    });

    describe('getPlayerNameById', () => {
        it('should return player name when valid ID is provided', () => {
            // Arrange
            const playerId = 'player1';

            // Act
            const result = service.getPlayerNameById(playerId);

            // Assert
            expect(result).toBe('Player One');
        });

        it('should return UNKNOWN_PLAYER_NAME when invalid ID is provided', () => {
            // Arrange
            const playerId = 'invalidId';

            // Act
            const result = service.getPlayerNameById(playerId);

            // Assert
            expect(result).toBe(UNKNOWN_PLAYER_NAME);
        });

        it('should return UNKNOWN_PLAYER_NAME when undefined ID is provided', () => {
            // Arrange
            const playerId = undefined;

            // Act
            const result = service.getPlayerNameById(playerId as any);

            // Assert
            expect(result).toBe(UNKNOWN_PLAYER_NAME);
        });
    });

    describe('hasValidPlayerId', () => {
        it('should return true for valid player ID', () => {
            // Arrange
            const playerId = 'validId';

            // Act
            const result = (service as any).hasValidPlayerId(playerId);

            // Assert
            expect(result).toBe(true);
        });

        it('should return false for undefined player ID', () => {
            // Arrange
            const playerId = undefined;

            // Act
            const result = (service as any).hasValidPlayerId(playerId);

            // Assert
            expect(result).toBe(false);
        });

        it('should return false for null player ID', () => {
            // Arrange
            const playerId = null;

            // Act
            const result = (service as any).hasValidPlayerId(playerId);

            // Assert
            expect(result).toBe(false);
        });

        it('should return false for empty player ID', () => {
            // Arrange
            const playerId = '';

            // Act
            const result = (service as any).hasValidPlayerId(playerId);

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('getMyPlayerIdOrDefault', () => {
        it('should return current player ID', () => {
            // Act
            const result = (service as any).getMyPlayerIdOrDefault();

            // Assert
            expect(result).toBe('player1');
        });

        it('should return empty string when player ID is null', () => {
            // Arrange
            currentPlayerIdSubject.next(null);
            gameStateServiceMock.myPlayerId.and.returnValue(null);

            // Act
            const result = (service as any).getMyPlayerIdOrDefault();

            // Assert
            expect(result).toBe('');
        });
    });

    describe('getAdminIdOrDefault', () => {
        it('should return admin ID', () => {
            // Act
            const result = (service as any).getAdminIdOrDefault();

            // Assert
            expect(result).toBe('admin1');
        });

        it('should return empty string when admin ID is null', () => {
            // Arrange
            adminIdSubject.next(null);
            gameStateServiceMock.adminId.and.returnValue(undefined);

            // Act
            const result = (service as any).getAdminIdOrDefault();

            // Assert
            expect(result).toBe('');
        });
    });

    describe('getItemDisplayName', () => {
        it('should return correct display name for item', () => {
            // Arrange
            const itemType = ItemType.Potion;

            // Act
            const result = (service as any).getItemDisplayName(itemType);

            // Assert
            expect(result).toBe(ITEM_LABELS[ItemType.Potion].toLowerCase());
        });
    });

    describe('isPlayerInvolvedInCombat', () => {
        it('should return true when player is attacker', () => {
            // Arrange
            const attackerId = 'player1';
            const defenderId = 'player2';

            // Act
            const result = (service as any).isPlayerInvolvedInCombat(attackerId, defenderId);

            // Assert
            expect(result).toBe(true);
        });

        it('should return true when player is defender', () => {
            // Arrange
            const attackerId = 'player2';
            const defenderId = 'player1';

            // Act
            const result = (service as any).isPlayerInvolvedInCombat(attackerId, defenderId);

            // Assert
            expect(result).toBe(true);
        });

        it('should return false when player is not involved', () => {
            // Arrange
            const attackerId = 'player2';
            const defenderId = 'player3';

            // Act
            const result = (service as any).isPlayerInvolvedInCombat(attackerId, defenderId);

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('socket listeners', () => {
        describe('setupGameEndedListener', () => {
            it('should add game end entry when game ends with current player as winner', fakeAsync(() => {
                // Arrange
                let entries: JournalEntry[] = [];
                service.clear(); // Clear all existing entries
                service.getEntries().subscribe((e) => (entries = e));

                // Setup new mock to return the right data
                socketClientMock.on.and.callFake((event: string, callback: Function) => {
                    if (event === GameSocketEvent.GameEnded) {
                        callback({ winnerId: 'player1', channelId: 'channel1' });
                    }
                    return {} as any;
                });

                // Act - rerun the specific handler
                (service as any).setupGameEndedListener();
                tick(GAME_END_DELAY + TIMER_BUFFER);

                // Assert
                expect(entries.length).toBe(1);
                expect(entries[0].type).toBe(JournalEventType.GameEnd);
                expect(entries[0].message).toBe(JOURNAL_MESSAGES.gameEnd.youWon);
            }));

            it('should add game end entry when game ends with other player as winner', fakeAsync(() => {
                // Arrange
                let entries: JournalEntry[] = [];
                service.clear(); // Clear all existing entries
                service.getEntries().subscribe((e) => (entries = e));

                // Update mock to return a different winner
                socketClientMock.on.and.callFake((event: string, callback: Function) => {
                    if (event === GameSocketEvent.GameEnded) {
                        callback({ winnerId: 'player2', channelId: 'channel1' });
                    }
                    return {} as any;
                });

                // Act
                (service as any).setupGameEndedListener();
                tick(GAME_END_DELAY + TIMER_BUFFER);

                // Assert
                expect(entries.length).toBe(1);
                expect(entries[0].type).toBe(JournalEventType.GameEnd);
                expect(entries[0].message).toBe(JOURNAL_MESSAGES.gameEnd.playerWon('Player Two'));
            }));
        });

        describe('setupCurrentPlayerChangedListener', () => {
            it('should add new turn entry when current player changes', () => {
                // Arrange
                let entries: JournalEntry[] = [];
                service.clear(); // Clear all existing entries
                service.getEntries().subscribe((e) => (entries = e));

                // Act - force the event again
                currentPlayerChangedSubject.next({
                    channelId: 'channel1',
                    playerId: 'player2',
                });

                // Assert
                expect(entries.length).toBe(1);
                expect(entries[0].type).toBe(JournalEventType.NewTurn);
                expect(entries[0].message).toBe('Turn changed to player2');
            });
        });

        describe('setupCombatInitializedListener', () => {
            it('should add fight start entry when combat initializes', () => {
                // Arrange
                let entries: JournalEntry[] = [];
                service.getEntries().subscribe((e) => (entries = e));
                service.clear(); // Clear previous entries

                // Act
                (service as any).setupCombatInitializedListener();

                // Assert
                expect(entries.length).toBe(1);
                expect(entries[0].type).toBe(JournalEventType.FightStart);
                expect(entries[0].message).toBe('Combat started');
            });
        });

        describe('setupCombatTurnListener', () => {
            it('should add fight start entry when player is not involved in combat', () => {
                // Arrange
                let entries: JournalEntry[] = [];
                service.getEntries().subscribe((e) => (entries = e));
                service.clear(); // Clear previous entries

                // Override isPlayerInvolvedInCombat to return false
                spyOn<any>(service, 'isPlayerInvolvedInCombat').and.returnValue(false);

                // Act
                (service as any).setupCombatTurnListener();

                // Assert
                expect(entries.length).toBe(1);
                expect(entries[0].type).toBe(JournalEventType.FightStart);
                expect(entries[0].message).toBe('Combat turn handler message');
            });

            it('should add new turn entry when player is involved in combat', () => {
                // Arrange
                let entries: JournalEntry[] = [];
                service.getEntries().subscribe((e) => (entries = e));
                service.clear(); // Clear previous entries

                // Override isPlayerInvolvedInCombat to return true
                spyOn<any>(service, 'isPlayerInvolvedInCombat').and.returnValue(true);

                // Act
                (service as any).setupCombatTurnListener();

                // Assert
                expect(entries.length).toBe(1);
                expect(entries[0].type).toBe(JournalEventType.NewTurn);
                expect(entries[0].message).toBe('Combat turn handler message');
            });
        });

        describe('setupCombatActionCompletedListener', () => {
            it('should add attack result entry when player is involved and action is attack', () => {
                // Arrange
                let entries: JournalEntry[] = [];
                service.getEntries().subscribe((e) => (entries = e));
                service.clear(); // Clear previous entries

                // Act
                (service as any).setupCombatActionCompletedListener();

                // Assert
                expect(entries.length).toBe(1);
                expect(entries[0].type).toBe(JournalEventType.AttackResult);
                expect(entries[0].message).toBe('Combat action message');
            });

            it('should add evasion attempt entry when player is involved and action is evade', () => {
                // Arrange
                let entries: JournalEntry[] = [];
                service.getEntries().subscribe((e) => (entries = e));
                service.clear(); // Clear previous entries

                // Update mock to return Evade action
                socketClientMock.on.and.callFake((event: string, callback: Function) => {
                    if (event === CombatSocketEvent.ActionCompleted) {
                        callback({
                            attackerId: 'player1',
                            defenderId: 'player2',
                            actionTaken: CombatAction.Evade,
                            isSuccessful: true,
                            channelId: 'channel1',
                        });
                    }
                    return {} as any;
                });

                // Act
                (service as any).setupCombatActionCompletedListener();

                // Assert
                expect(entries.length).toBe(1);
                expect(entries[0].type).toBe(JournalEventType.EvasionAttempt);
                expect(entries[0].message).toBe('Combat action message');
            });

            it('should not add entry when player is not involved in combat', () => {
                // Arrange
                let entries: JournalEntry[] = [];
                service.getEntries().subscribe((e) => (entries = e));
                service.clear(); // Clear previous entries

                // Update mock to use different player IDs
                socketClientMock.on.and.callFake((event: string, callback: Function) => {
                    if (event === CombatSocketEvent.ActionCompleted) {
                        callback({
                            attackerId: 'player2',
                            defenderId: 'player3',
                            actionTaken: CombatAction.Attack,
                            isSuccessful: true,
                            channelId: 'channel1',
                        });
                    }
                    return {} as any;
                });

                // Act
                (service as any).setupCombatActionCompletedListener();

                // Assert
                expect(entries.length).toBe(0);
            });
        });

        describe('setupCombatCompletedListener', () => {
            it('should add fight end entry when combat completes', fakeAsync(() => {
                // Arrange
                let entries: JournalEntry[] = [];
                service.getEntries().subscribe((e) => (entries = e));
                service.clear(); // Clear previous entries

                // Act
                (service as any).setupCombatCompletedListener();
                tick(COMBAT_COMPLETION_DELAY + TIMER_BUFFER);

                // Assert
                expect(entries.length).toBe(1);
                expect(entries[0].type).toBe(JournalEventType.FightEnd);
                expect(entries[0].message).toBe('Combat ended');
            }));
        });

        describe('setupGridUpdatedListener', () => {
            it('should add door opened entry when door state changes to open', () => {
                // Arrange
                let entries: JournalEntry[] = [];
                service.getEntries().subscribe((e) => (entries = e));
                service.clear(); // Clear previous entries

                // Act
                (service as any).setupGridUpdatedListener();

                // Assert
                expect(entries.length).toBe(1);
                expect(entries[0].type).toBe(JournalEventType.DoorOpened);
                expect(entries[0].message).toBe('Door state changed');
            });

            it('should add door closed entry when door state changes to closed', () => {
                // Arrange
                let entries: JournalEntry[] = [];
                service.getEntries().subscribe((e) => (entries = e));
                service.clear(); // Clear previous entries

                // Update mock to return closed door state
                socketClientMock.on.and.callFake((event: string, callback: Function) => {
                    if (event === WorldGridEvent.GridUpdated) {
                        callback({
                            targetElement: {
                                doorState: DoorState.Closed,
                                position: { row: 0, col: 0 },
                            },
                            playerId: 'player1',
                            channelId: 'channel1',
                        } as BoardUpdatedEventDto);
                    }
                    return {} as any;
                });

                // Act
                (service as any).setupGridUpdatedListener();

                // Assert
                expect(entries.length).toBe(1);
                expect(entries[0].type).toBe(JournalEventType.DoorClosed);
                expect(entries[0].message).toBe('Door state changed');
            });

            it('should not add entry when door state is not provided', () => {
                // Arrange
                let entries: JournalEntry[] = [];
                service.getEntries().subscribe((e) => (entries = e));
                service.clear(); // Clear previous entries

                // Update mock to not include door state
                socketClientMock.on.and.callFake((event: string, callback: Function) => {
                    if (event === WorldGridEvent.GridUpdated) {
                        callback({
                            targetElement: {
                                position: { row: 0, col: 0 },
                            },
                            playerId: 'player1',
                            channelId: 'channel1',
                        } as BoardUpdatedEventDto);
                    }
                    return {} as any;
                });

                // Act
                (service as any).setupGridUpdatedListener();

                // Assert
                expect(entries.length).toBe(0);
            });

            it('should not add entry when message handler returns null', () => {
                // Arrange
                let entries: JournalEntry[] = [];
                service.getEntries().subscribe((e) => (entries = e));
                service.clear(); // Clear previous entries

                // Update mock to return empty string message
                messageHandlersMock.getDoorStateChangeMessage.and.returnValue('');

                // Act
                (service as any).setupGridUpdatedListener();

                // Assert
                expect(entries.length).toBe(0);
            });
        });

        describe('setupDebugModeChangedListener', () => {
            it('should add debug mode on entry when debug mode is enabled', () => {
                // Arrange
                let entries: JournalEntry[] = [];
                service.clear(); // Clear all existing entries
                service.getEntries().subscribe((e) => (entries = e));

                // Update subject to emit enabled debug mode
                debugModeChangedSubject.next({
                    channelId: 'channel1',
                    debugModeEnabled: true,
                });

                // Assert
                expect(entries.length).toBe(1);
                expect(entries[0].type).toBe(JournalEventType.DebugModeOn);
                expect(entries[0].message).toBe('Debug mode changed');
            });

            it('should add debug mode off entry when debug mode is disabled', () => {
                // Arrange
                let entries: JournalEntry[] = [];
                service.clear(); // Clear all existing entries
                service.getEntries().subscribe((e) => (entries = e));

                // Update subject to emit disabled debug mode
                debugModeChangedSubject.next({
                    channelId: 'channel1',
                    debugModeEnabled: false,
                });

                // Assert
                expect(entries.length).toBe(1);
                expect(entries[0].type).toBe(JournalEventType.DebugModeOff);
                expect(entries[0].message).toBe('Debug mode changed');
            });
        });

        describe('setupPlayerLeftListener', () => {
            it('should add player quit entry when player leaves', () => {
                // Arrange
                let entries: JournalEntry[] = [];
                service.getEntries().subscribe((e) => (entries = e));
                service.clear(); // Clear previous entries

                // Act
                (service as any).setupPlayerLeftListener();

                // Assert
                expect(entries.length).toBe(1);
                expect(entries[0].type).toBe(JournalEventType.PlayerQuit);
                expect(entries[0].message).toBe(JOURNAL_MESSAGES.player.left('Player Two'));
            });
        });

        describe('setupPlayerKickedListener', () => {
            it('should add player quit entry when player is kicked', () => {
                // Arrange
                let entries: JournalEntry[] = [];
                service.getEntries().subscribe((e) => (entries = e));
                service.clear(); // Clear previous entries

                // Act
                (service as any).setupPlayerKickedListener();

                // Assert
                expect(entries.length).toBe(1);
                expect(entries[0].type).toBe(JournalEventType.PlayerQuit);
                expect(entries[0].message).toBe(JOURNAL_MESSAGES.player.kicked('Player Two'));
            });
        });

        describe('setupItemPickupListener', () => {
            it('should add item pickup entry when current player picks up an item', () => {
                // Arrange
                let entries: JournalEntry[] = [];
                service.clear(); // Clear all existing entries
                service.getEntries().subscribe((e) => (entries = e));

                // Update subject to emit current player's pickup
                playerItemPickupSubject.next({
                    channelId: 'channel1',
                    playerId: 'player1',
                    itemType: ItemType.Potion,
                    position: { row: 0, col: 0 },
                });

                // Assert
                expect(entries.length).toBe(1);
                expect(entries[0].type).toBe(JournalEventType.ItemPickup);
                expect(entries[0].message).toBe(JOURNAL_MESSAGES.items.youPickedUp(ITEM_LABELS[ItemType.Potion].toLowerCase()));
            });

            it('should add item pickup entry when other player picks up an item', () => {
                // Arrange
                let entries: JournalEntry[] = [];
                service.clear(); // Clear all existing entries
                service.getEntries().subscribe((e) => (entries = e));

                // Update subject to emit other player's pickup
                playerItemPickupSubject.next({
                    channelId: 'channel1',
                    playerId: 'player2',
                    itemType: ItemType.Potion,
                    position: { row: 0, col: 0 },
                });

                // Assert
                expect(entries.length).toBe(1);
                expect(entries[0].type).toBe(JournalEventType.ItemPickup);
                expect(entries[0].message).toBe(JOURNAL_MESSAGES.items.playerPickedUp('Player Two', ITEM_LABELS[ItemType.Potion].toLowerCase()));
            });
        });

        describe('setupInventoryFullListener', () => {
            it('should add inventory full entry when player inventory is full', () => {
                // Arrange
                let entries: JournalEntry[] = [];
                service.clear(); // Clear all existing entries
                service.getEntries().subscribe((e) => (entries = e));

                // Reset the mock and call the handler directly
                socketClientMock.on.calls.reset();
                socketClientMock.on.and.callFake((event: string, callback: Function) => {
                    if (event === PlayerSocketEvent.InventoryFull) {
                        callback({
                            playerId: 'player1',
                            newItemType: ItemType.Potion,
                            channelId: 'channel1',
                            currentItems: [ItemType.Potion],
                            position: { row: 0, col: 0 },
                        });
                    }
                    return {} as any;
                });

                // Act
                (service as any).setupInventoryFullListener();

                // Assert
                expect(entries.length).toBe(1);
                expect(entries[0].type).toBe(JournalEventType.InventoryFull);
                expect(entries[0].message).toBe(JOURNAL_MESSAGES.items.inventoryFull(ITEM_LABELS[ItemType.Potion].toLowerCase()));
            });

            it('should add item swapped entry when player makes inventory choice', () => {
                // Arrange
                let entries: JournalEntry[] = [];
                service.getEntries().subscribe((e) => (entries = e));
                service.clear(); // Clear previous entries

                // Act
                service.clear(); // Clear previous entries

                // Call the second part of setupInventoryFullListener by directly invoking the callback
                const args = socketClientMock.on.calls.allArgs().find((arg) => arg[0] === PlayerSocketEvent.InventoryChoice);
                if (args && typeof args[1] === 'function') {
                    args[1]({
                        playerId: 'player1',
                        itemToDiscard: ItemType.Potion,
                        position: { row: 0, col: 0 },
                        channelId: 'channel1',
                    });
                }

                // Assert
                expect(entries.length).toBe(1);
                expect(entries[0].type).toBe(JournalEventType.ItemSwapped);
                expect(entries[0].message).toBe(JOURNAL_MESSAGES.items.itemSwapped);
            });

            it('should not add entry when inventory full is for other player', () => {
                // Arrange
                let entries: JournalEntry[] = [];
                service.getEntries().subscribe((e) => (entries = e));
                service.clear(); // Clear previous entries

                // Update mock to use a different player ID
                socketClientMock.on.and.callFake((event: string, callback: Function) => {
                    if (event === PlayerSocketEvent.InventoryFull) {
                        callback({
                            playerId: 'player2',
                            newItemType: ItemType.Potion,
                            channelId: 'channel1',
                            currentItems: [],
                            position: { row: 0, col: 0 },
                        });
                    }
                    return {} as any;
                });

                // Act
                (service as any).setupInventoryFullListener();

                // Assert
                expect(entries.length).toBe(0);
            });

            it('should not add entry when inventory choice is for other player', () => {
                // Arrange
                let entries: JournalEntry[] = [];
                service.getEntries().subscribe((e) => (entries = e));
                service.clear(); // Clear previous entries

                // Act
                // Call the second part of setupInventoryFullListener by directly invoking the callback
                const args = socketClientMock.on.calls.allArgs().find((arg) => arg[0] === PlayerSocketEvent.InventoryChoice);
                if (args && typeof args[1] === 'function') {
                    args[1]({
                        playerId: 'player2',
                        itemToDiscard: ItemType.Potion,
                        position: { row: 0, col: 0 },
                        channelId: 'channel1',
                    });
                }

                // Assert
                expect(entries.length).toBe(0);
            });
        });

        describe('setupPlayerAbandonmentListener', () => {
            it('should add player quit entry when player abandons', () => {
                // Arrange
                service.clear(); // Clear previous entries
                spyOn(service, 'addEntry').and.callThrough();

                // Act - first set up the listener
                (service as any).setupPlayerAbandonmentListener();

                // Then trigger the event with the default event data (player2 abandoned)
                playerAbandonmentSubject.next({
                    channelId: 'channel1',
                    playerId: 'player2',
                    hasAbandoned: true,
                });

                // Assert
                expect(service.addEntry).toHaveBeenCalledWith(JournalEventType.PlayerQuit, JOURNAL_MESSAGES.player.abandoned('Player Two'));
            });

            it('should not add entry when current player abandons', () => {
                // Arrange
                let entries: JournalEntry[] = [];
                service.getEntries().subscribe((e) => (entries = e));
                service.clear(); // Clear previous entries

                // Update subject to emit current player abandonment event
                playerAbandonmentSubject.next({
                    channelId: 'channel1',
                    playerId: 'player1', // Current player
                    hasAbandoned: true,
                });

                // Call the method directly to test it
                (service as any).setupPlayerAbandonmentListener();

                // Assert
                expect(entries.length).toBe(0);
            });

            it('should not add entry when hasAbandoned is false', () => {
                // Arrange
                let entries: JournalEntry[] = [];
                service.getEntries().subscribe((e) => (entries = e));
                service.clear(); // Clear previous entries

                // Update subject to emit abandonment=false event
                playerAbandonmentSubject.next({
                    channelId: 'channel1',
                    playerId: 'player2',
                    hasAbandoned: false,
                });

                // Call the method directly to test it
                (service as any).setupPlayerAbandonmentListener();

                // Assert
                expect(entries.length).toBe(0);
            });
        });
    });

    describe('ngOnDestroy', () => {
        it('should complete the entries subject', () => {
            // Arrange
            const entriesSubject = (service as any).entries;
            spyOn(entriesSubject, 'complete');

            // Act
            service.ngOnDestroy();

            // Assert
            expect(entriesSubject.complete).toHaveBeenCalled();
        });
    });
});

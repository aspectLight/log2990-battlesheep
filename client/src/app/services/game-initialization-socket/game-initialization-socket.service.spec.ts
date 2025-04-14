/* eslint-disable @typescript-eslint/no-explicit-any */
import { TestBed } from '@angular/core/testing';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { GameInitializationResponseDto, GameSocketEvent } from '@common/dtos/game-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { TileType } from '@common/enums/tile.enum';
import { GameInitializationSocketService } from './game-initialization-socket.service';

fdescribe('GameInitializationSocketService', () => {
    let service: GameInitializationSocketService;
    let mockSocketClientService: jasmine.SpyObj<SocketClientService>;

    beforeEach(() => {
        mockSocketClientService = jasmine.createSpyObj('SocketClientService', ['on']);

        TestBed.configureTestingModule({
            providers: [GameInitializationSocketService, { provide: SocketClientService, useValue: mockSocketClientService }],
        });

        service = TestBed.inject(GameInitializationSocketService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should set up listener in constructor', () => {
        expect(mockSocketClientService.on).toHaveBeenCalledWith(GameSocketEvent.InitializeResponse, jasmine.any(Function));
    });

    describe('onGameInitialized', () => {
        it('should filter out null values and emit valid GameInitializationResponseDto', (done) => {
            const response: GameInitializationResponseDto = {
                success: true,
                sessionId: 'session123',
                liveSession: {
                    channelId: 'channel123',
                    hostId: 'host123',
                    config: {
                        size: GameSize.Small,
                        numberOfPlayers: 2,
                    },
                    state: {
                        activePlayerId: 'player1',
                        currentTurnPlayerId: 'player1',
                        turnTimeRemaining: 30,
                        activeParticipantCount: 2,
                    },
                    participants: [
                        {
                            id: 'player1',
                            name: 'Player 1',
                            avatar: Avatar.BlueWarrior,
                            spawnPoint: { row: 0, col: 0 },
                            attributeModifier: Attribute.Attack,
                            attributes: {
                                [Attribute.Health]: 10,
                                [Attribute.Speed]: 8,
                                [Attribute.Attack]: 6,
                                [Attribute.Defense]: 4,
                            },
                            maxAttributes: {
                                [Attribute.Health]: 10,
                                [Attribute.Speed]: 8,
                                [Attribute.Attack]: 6,
                                [Attribute.Defense]: 4,
                            },
                            combatsWon: 0,
                            hasAbandoned: false,
                            actionsPerRound: 2,
                        },
                    ],
                    worldMap: {
                        size: GameSize.Small,
                        terrain: [[{ position: { row: 0, col: 0 }, type: TileType.Grass }]],
                        objects: [],
                    },
                },
            };

            let callCount = 0;
            service.onGameInitialized().subscribe((data) => {
                callCount++;
                expect(data).toEqual(response);
                expect(callCount).toBe(1);
                done();
            });

            const onHandler = mockSocketClientService.on.calls.mostRecent().args[1];
            onHandler(response);
        });

        it('should not emit when null is in the stream', () => {
            const spy = jasmine.createSpy('subscriber');
            service.onGameInitialized().subscribe(spy);

            expect(spy).not.toHaveBeenCalled();
        });
    });

    describe('reset', () => {
        it('should reset the BehaviorSubject to null', () => {
            // Arrange
            const response: GameInitializationResponseDto = {
                success: true,
                sessionId: 'session123',
                liveSession: {
                    channelId: 'channel123',
                    hostId: 'host123',
                    config: {
                        size: GameSize.Small,
                        numberOfPlayers: 2,
                    },
                    state: {
                        activePlayerId: 'player1',
                        currentTurnPlayerId: 'player1',
                        turnTimeRemaining: 30,
                        activeParticipantCount: 2,
                    },
                    participants: [],
                    worldMap: {
                        size: GameSize.Small,
                        terrain: [],
                        objects: [],
                    },
                },
            };

            const onHandler = mockSocketClientService.on.calls.mostRecent().args[1];
            onHandler(response);

            const spy = jasmine.createSpy('subscriber');
            service.onGameInitialized().subscribe(spy);
            expect(spy).toHaveBeenCalled();
            spy.calls.reset();

            // Act
            service.reset();

            // Assert
            service.onGameInitialized().subscribe(spy);
            expect(spy).not.toHaveBeenCalled();
        });
    });

    describe('private setupListener', () => {
        it('should update gameInitialization$ when receiving valid response', () => {
            const validResponse: GameInitializationResponseDto = {
                success: true,
                sessionId: 'session123',
                liveSession: {
                    channelId: 'channel123',
                    hostId: 'host123',
                    config: {
                        size: GameSize.Small,
                        numberOfPlayers: 2,
                    },
                    state: {
                        activePlayerId: 'player1',
                        currentTurnPlayerId: 'player1',
                        turnTimeRemaining: 30,
                        activeParticipantCount: 2,
                    },
                    participants: [],
                    worldMap: {
                        size: GameSize.Small,
                        terrain: [],
                        objects: [],
                    },
                },
            };

            const onHandler = mockSocketClientService.on.calls.mostRecent().args[1];

            onHandler(validResponse);

            const spy = jasmine.createSpy('subscriber');
            service.onGameInitialized().subscribe(spy);
            expect(spy).toHaveBeenCalledWith(validResponse);
        });

        it('should not update gameInitialization$ when receiving invalid response', () => {
            const invalidResponse: GameInitializationResponseDto = {
                success: false,
                sessionId: 'session123',
            };

            const onHandler = mockSocketClientService.on.calls.mostRecent().args[1];

            onHandler(invalidResponse);

            const spy = jasmine.createSpy('subscriber');
            service.onGameInitialized().subscribe(spy);
            expect(spy).not.toHaveBeenCalled();
        });

        it('should not update gameInitialization$ when response is missing liveSession', () => {
            const invalidResponse: GameInitializationResponseDto = {
                success: true,
                sessionId: 'session123',
            };

            const onHandler = mockSocketClientService.on.calls.mostRecent().args[1];

            onHandler(invalidResponse);

            const spy = jasmine.createSpy('subscriber');
            service.onGameInitialized().subscribe(spy);
            expect(spy).not.toHaveBeenCalled();
        });

        it('should handle null or undefined response', () => {
            const onHandler = mockSocketClientService.on.calls.mostRecent().args[1];

            onHandler(null as any);

            const spy1 = jasmine.createSpy('subscriber1');
            service.onGameInitialized().subscribe(spy1);
            expect(spy1).not.toHaveBeenCalled();

            onHandler(undefined as any);

            const spy2 = jasmine.createSpy('subscriber2');
            service.onGameInitialized().subscribe(spy2);
            expect(spy2).not.toHaveBeenCalled();
        });
    });

    describe('ngOnDestroy', () => {
        it('should complete the destroy$ subject', () => {
            spyOn((service as any).destroy$, 'next');
            spyOn((service as any).destroy$, 'complete');

            service.ngOnDestroy();

            expect((service as any).destroy$.next).toHaveBeenCalled();
            expect((service as any).destroy$.complete).toHaveBeenCalled();
        });
    });
});

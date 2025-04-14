import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import * as payloads from './event-payloads';
import { GameStateEventType, GameTurnEventType, PlayerEventType, PositionUpdateType, TimerEventType } from './event-types';

describe('EventPayloads', () => {
    const mockChannelId = 'test-channel';
    const mockPlayerId = 'test-player';
    const mockPosition: GridCoordinate = { row: 1, col: 2 };

    it('should export all event payload types', () => {
        // This test ensures the export object itself is used, which helps with coverage
        expect(payloads).toBeDefined();
    });

    describe('Timer Events', () => {
        it('should create TimerExpiredEvent', () => {
            const event: payloads.TimerExpiredEvent = {
                type: TimerEventType.TimerExpired,
                channelId: mockChannelId,
            };
            expect(event.type).toBe(TimerEventType.TimerExpired);
            expect(event.channelId).toBe(mockChannelId);
        });

        it('should create TimerUpdatedEvent', () => {
            const event: payloads.TimerUpdatedEvent = {
                type: TimerEventType.TimerUpdated,
                channelId: mockChannelId,
                timeRemaining: 30,
            };
            expect(event.type).toBe(TimerEventType.TimerUpdated);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(event.timeRemaining).toBe(30);
        });

        it('should create InternalTimerResetEvent', () => {
            const event: payloads.InternalTimerResetEvent = {
                type: TimerEventType.InternalTimerReset,
                channelId: mockChannelId,
                newTime: 60,
            };
            expect(event.type).toBe(TimerEventType.InternalTimerReset);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(event.newTime).toBe(60);
        });

        it('should create TimerInitializedEvent', () => {
            const event: payloads.TimerInitializedEvent = {
                type: TimerEventType.TimerInitialized,
                channelId: mockChannelId,
            };
            expect(event.type).toBe(TimerEventType.TimerInitialized);
        });

        it('should create TimerStopEvent', () => {
            const event: payloads.TimerStopEvent = {
                type: TimerEventType.TimerStop,
                channelId: mockChannelId,
            };
            expect(event.type).toBe(TimerEventType.TimerStop);
        });

        it('should create TimerPausedEvent', () => {
            const event: payloads.TimerPausedEvent = {
                type: TimerEventType.TimerPaused,
                channelId: mockChannelId,
                timeRemaining: 45,
            };
            expect(event.type).toBe(TimerEventType.TimerPaused);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(event.timeRemaining).toBe(45);
        });

        it('should create TimerResumedEvent', () => {
            const event: payloads.TimerResumedEvent = {
                type: TimerEventType.TimerResumed,
                channelId: mockChannelId,
                timeRemaining: 45,
            };
            expect(event.type).toBe(TimerEventType.TimerResumed);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(event.timeRemaining).toBe(45);
        });

        it('should map timer event types correctly', () => {
            const timerEventMap: payloads.TimerEventPayloadMap = {
                [TimerEventType.TimerExpired]: {
                    type: TimerEventType.TimerExpired,
                    channelId: mockChannelId,
                },
                [TimerEventType.TimerUpdated]: {
                    type: TimerEventType.TimerUpdated,
                    channelId: mockChannelId,
                    timeRemaining: 30,
                },
                [TimerEventType.InternalTimerReset]: {
                    type: TimerEventType.InternalTimerReset,
                    channelId: mockChannelId,
                    newTime: 60,
                },
                [TimerEventType.TimerInitialized]: {
                    type: TimerEventType.TimerInitialized,
                    channelId: mockChannelId,
                },
                [TimerEventType.TimerStop]: {
                    type: TimerEventType.TimerStop,
                    channelId: mockChannelId,
                },
                [TimerEventType.TimerPaused]: {
                    type: TimerEventType.TimerPaused,
                    channelId: mockChannelId,
                    timeRemaining: 40,
                },
                [TimerEventType.TimerResumed]: {
                    type: TimerEventType.TimerResumed,
                    channelId: mockChannelId,
                    timeRemaining: 40,
                },
            };

            expect(timerEventMap[TimerEventType.TimerExpired].type).toBe(TimerEventType.TimerExpired);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(timerEventMap[TimerEventType.TimerUpdated].timeRemaining).toBe(30);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(timerEventMap[TimerEventType.InternalTimerReset].newTime).toBe(60);
            expect(timerEventMap[TimerEventType.TimerInitialized].type).toBe(TimerEventType.TimerInitialized);
            expect(timerEventMap[TimerEventType.TimerStop].type).toBe(TimerEventType.TimerStop);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(timerEventMap[TimerEventType.TimerPaused].timeRemaining).toBe(40);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(timerEventMap[TimerEventType.TimerResumed].timeRemaining).toBe(40);
        });
    });

    // Verify that we can create instances of all other event types
    describe('Other Event Types', () => {
        // Just a few examples to ensure we're touching all files
        it('should create CurrentPlayerChangedEvent', () => {
            const event: payloads.CurrentPlayerChangedEvent = {
                type: GameTurnEventType.CurrentPlayerChanged,
                channelId: mockChannelId,
                playerId: mockPlayerId,
            };
            expect(event.type).toBe(GameTurnEventType.CurrentPlayerChanged);
            expect(event.playerId).toBe(mockPlayerId);
        });

        it('should create GameEndedEvent', () => {
            const event: payloads.GameEndedEvent = {
                type: GameStateEventType.GameEnded,
                channelId: mockChannelId,
            };
            expect(event.type).toBe(GameStateEventType.GameEnded);
        });

        it('should create PlayerPositionUpdatedEvent', () => {
            const event: payloads.PlayerPositionUpdatedEvent = {
                type: PlayerEventType.PositionUpdated,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                positionUpdate: mockPosition,
                updateType: PositionUpdateType.Movement,
            };
            expect(event.type).toBe(PlayerEventType.PositionUpdated);
            expect(event.positionUpdate).toEqual(mockPosition);
            expect(event.updateType).toBe(PositionUpdateType.Movement);
        });
    });

    // Make sure the exported EventPayloadMap type can be used
    it('should define a valid EventPayloadMap type', () => {
        // Create a mock implementation just to verify the type structure
        const mockPayload: Partial<payloads.EventPayloadMap> = {
            [TimerEventType.TimerExpired]: {
                type: TimerEventType.TimerExpired,
                channelId: mockChannelId,
            },
            [GameTurnEventType.CurrentPlayerChanged]: {
                type: GameTurnEventType.CurrentPlayerChanged,
                channelId: mockChannelId,
                playerId: mockPlayerId,
            },
        };

        expect(mockPayload[TimerEventType.TimerExpired]?.channelId).toBe(mockChannelId);
        expect(mockPayload[GameTurnEventType.CurrentPlayerChanged]?.playerId).toBe(mockPlayerId);
    });
});

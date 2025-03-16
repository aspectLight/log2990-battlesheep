import { GameEventType } from '@app/modules/live-session/events/types/game.event-type';
import { PlayerEventType, PositionUpdateType } from '@app/modules/live-session/events/types/player.event-type';
import { Position } from '@common/interfaces/position.interface';
import { Test, TestingModule } from '@nestjs/testing';
import { EventBusService } from './event-bus.service';

describe('EventBusService', () => {
    let service: EventBusService;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [EventBusService],
        }).compile();

        service = module.get<EventBusService>(EventBusService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    it('should emit and receive events', (done) => {
        const testEvent = { type: GameEventType.Started, data: 'test-data' };

        service.on(GameEventType.Started, (event) => {
            expect(event).toEqual(testEvent);
            done();
        });

        service.emit(GameEventType.Started, testEvent);
    });

    it('should emit and receive player position updated events', (done) => {
        const position: Position = { row: 1, col: 2 };
        const testEvent = {
            type: PlayerEventType.PositionUpdated,
            channelId: 'test-channel',
            playerId: 'player1',
            position,
            positionUpdate: PositionUpdateType.Movement,
            updateType: 'manual',
        };

        service.on(PlayerEventType.PositionUpdated, (event) => {
            expect(event).toEqual(testEvent);
            done();
        });

        service.emit(PlayerEventType.PositionUpdated, testEvent);
    });

    it('should emit and receive player attribute updated events', (done) => {
        const position: Position = { row: 1, col: 2 };
        const testEvent = {
            type: PlayerEventType.AttributeUpdated,
            channelId: 'test-channel',
            playerId: 'player1',
            attributeKey: 'health',
            value: 100,
            attributeType: 'increase',
            newValue: 110,
            position,
        };

        service.on(PlayerEventType.AttributeUpdated, (event) => {
            expect(event).toEqual(testEvent);
            done();
        });

        service.emit(PlayerEventType.AttributeUpdated, testEvent);
    });

    it('should emit and receive player combat events', (done) => {
        const position: Position = { row: 1, col: 2 };
        const testEvent = {
            type: PlayerEventType.CombatInitiated,
            channelId: 'test-channel',
            attackerId: 'player1',
            defenderId: 'player2',
            position,
        };

        service.on(PlayerEventType.CombatInitiated, (event) => {
            expect(event).toEqual(testEvent);
            done();
        });

        service.emit(PlayerEventType.CombatInitiated, testEvent);
    });

    it('should emit and receive player item collected events', (done) => {
        const position: Position = { row: 1, col: 2 };
        const testEvent = {
            type: PlayerEventType.ItemCollected,
            channelId: 'test-channel',
            playerId: 'player1',
            itemId: 'item1',
            itemType: 'health',
            position,
        };

        service.on(PlayerEventType.ItemCollected, (event) => {
            expect(event).toEqual(testEvent);
            done();
        });

        service.emit(PlayerEventType.ItemCollected, testEvent);
    });

    it('should emit and receive player teleported events', (done) => {
        const fromPosition: Position = { row: 1, col: 2 };
        const toPosition: Position = { row: 3, col: 4 };
        const testEvent = {
            type: PlayerEventType.Teleported,
            channelId: 'test-channel',
            playerId: 'player1',
            fromPosition,
            toPosition,
            position: toPosition,
        };

        service.on(PlayerEventType.Teleported, (event) => {
            expect(event).toEqual(testEvent);
            done();
        });

        service.emit(PlayerEventType.Teleported, testEvent);
    });

    it('should emit and receive game started events', (done) => {
        const testEvent = {
            type: GameEventType.Started,
            channelId: 'test-channel',
        };

        service.on(GameEventType.Started, (event) => {
            expect(event).toEqual(testEvent);
            done();
        });

        service.emit(GameEventType.Started, testEvent);
    });

    it('should emit and receive game ended events', (done) => {
        const testEvent = {
            type: GameEventType.Ended,
            channelId: 'test-channel',
            winnerId: 'player1',
        };

        service.on(GameEventType.Ended, (event) => {
            expect(event).toEqual(testEvent);
            done();
        });

        service.emit(GameEventType.Ended, testEvent);
    });
});

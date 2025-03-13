import { EventPayloadMap, GameEventType } from '@app/modules/live-session/events/event-payload-map.interface';
import { BaseEventPayload } from '@app/modules/live-session/events/models/base-event-payload.model';
import { Injectable, Logger } from '@nestjs/common';
import { Subject } from 'rxjs';
import { filter } from 'rxjs/operators';

/**
 * Event bus service for type-safe pub/sub pattern
 * The core service for all event communication in the application
 */
@Injectable()
export class EventBusService {
    private readonly logger = new Logger(EventBusService.name);
    // All events must have channelId
    private readonly eventSubject = new Subject<EventPayloadMap[GameEventType] & BaseEventPayload>();

    /**
     * Emit an event with type-safe payload
     *
     * @example
     * // Emit a player abandoned event
     * this.eventBus.emit(GameStateEventType.PlayerAbandoned, {
     *   channelId: 'room123',
     *   playerId: 'player1',
     *   isCurrentTurnPlayer: true
     * });
     *
     * @param eventType The event type
     * @param payload The event payload (must contain channelId)
     */
    emit<E extends GameEventType>(eventType: E, payload: Omit<EventPayloadMap[E], 'type'>): void {
        const event = {
            type: eventType,
            ...payload,
        } as EventPayloadMap[E] & BaseEventPayload;

        this.eventSubject.next(event);
        this.logger.debug(`Event emitted: ${eventType} for channel ${payload.channelId}`);
    }

    /**
     * Subscribe to events of a specific type with callback
     *
     * @example
     * // Subscribe to player abandoned events
     * this.eventBus.on(GameStateEventType.PlayerAbandoned, event => {
     *   console.log(`Player ${event.playerId} abandoned game`);
     * });
     *
     * @param eventType The event type to subscribe to
     * @param handler The event handler
     * @returns A subscription that can be unsubscribed
     */
    on<E extends GameEventType>(eventType: E, handler: (event: EventPayloadMap[E]) => void): { unsubscribe: () => void } {
        const subscription = this.eventSubject
            .pipe(filter((event): event is EventPayloadMap[E] & BaseEventPayload => event.type === eventType))
            .subscribe(handler);

        return subscription;
    }
}

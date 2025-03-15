import { EventPayloadMap, GameEventType } from '@app/modules/live-session/events/event-payload-map.interface';
import { BaseEventPayload } from '@app/modules/live-session/events/models/base-event-payload.model';
import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { EventEmitter } from 'events';
import { Subject, Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';

// Default max listeners for event emitters
const DEFAULT_MAX_LISTENERS = 30;

/**
 * Event bus service for type-safe pub/sub pattern
 * The core service for all event communication in the application
 */
@Injectable()
export class EventBusService implements OnModuleDestroy {
    private readonly logger = new Logger(EventBusService.name);

    private readonly eventSubject = new Subject<EventPayloadMap[GameEventType] & BaseEventPayload>();
    private readonly subscriptions = new Map<string, Subscription[]>();

    // Internal event emitter for Socket.IO related events
    private readonly socketEventEmitter = new EventEmitter();

    constructor() {
        this.socketEventEmitter.setMaxListeners(DEFAULT_MAX_LISTENERS);
        EventEmitter.defaultMaxListeners = DEFAULT_MAX_LISTENERS;
        this.logger.log(`Increased event emitter max listeners to ${DEFAULT_MAX_LISTENERS}`);
    }

    /**
     * Set the maximum number of listeners for the event emitter
     * @param maxListeners The maximum number of listeners
     */
    setMaxListeners(maxListeners: number): void {
        this.socketEventEmitter.setMaxListeners(maxListeners);
        EventEmitter.defaultMaxListeners = maxListeners;
        this.logger.log(`Event emitter max listeners set to ${maxListeners}`);
    }

    /**
     * Emit an event with type-safe payload
     *
     * @example
     *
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
     *
     * this.eventBus.on(GameStateEventType.PlayerAbandoned, event => {
     *   console.log(`Player ${event.playerId} abandoned game`);
     * });
     *
     * @param eventType The event type to subscribe to
     * @param handler The event handler
     * @param subscriptionKey Optional key to group subscriptions (e.g. channelId)
     * @returns A subscription that can be unsubscribed
     */
    on<E extends GameEventType>(eventType: E, handler: (event: EventPayloadMap[E]) => void, subscriptionKey?: string): { unsubscribe: () => void } {
        const subscription = this.eventSubject
            .pipe(filter((event): event is EventPayloadMap[E] & BaseEventPayload => event.type === eventType))
            .subscribe(handler);

        if (subscriptionKey) {
            if (!this.subscriptions.has(subscriptionKey)) {
                this.subscriptions.set(subscriptionKey, []);
            }
            this.subscriptions.get(subscriptionKey)?.push(subscription);
        }

        return {
            unsubscribe: () => {
                subscription.unsubscribe();
                if (subscriptionKey) {
                    const subs = this.subscriptions.get(subscriptionKey);
                    if (subs) {
                        const index = subs.indexOf(subscription);
                        if (index !== -1) {
                            subs.splice(index, 1);
                        }
                        if (subs.length === 0) {
                            this.subscriptions.delete(subscriptionKey);
                        }
                    }
                }
            },
        };
    }

    /**
     * Unsubscribe from all events associated with a key
     * Useful for cleaning up all subscriptions for a specific channel
     *
     * @param key The subscription key (e.g. channelId)
     */
    unsubscribeAll(key: string): void {
        const subscriptions = this.subscriptions.get(key);
        if (subscriptions) {
            subscriptions.forEach((sub) => sub.unsubscribe());
            this.subscriptions.delete(key);
            this.logger.debug(`Cleaned up all subscriptions for key: ${key}`);
        }
    }

    /**
     * Clean up all subscriptions when the module is destroyed
     */
    onModuleDestroy(): void {
        this.subscriptions.forEach((subs) => {
            subs.forEach((sub) => sub.unsubscribe());
        });
        this.subscriptions.clear();
        this.eventSubject.complete();
        this.logger.log('All event bus subscriptions cleaned up');
    }
}

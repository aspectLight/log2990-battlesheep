import { DEFAULT_MAX_LISTENERS } from '@app/modules/live-session/constants/event-bus.constants';
import { BaseEventPayload } from '@app/modules/live-session/events/event-models';
import { EventPayloadMap } from '@app/modules/live-session/events/event-payloads';
import { GameEventType } from '@app/modules/live-session/events/event-types';
import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { EventEmitter } from 'events';
import { Subject, Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';

@Injectable()
export class EventBusService implements OnModuleDestroy {
    private readonly logger = new Logger(EventBusService.name);

    private readonly eventSubject = new Subject<EventPayloadMap[GameEventType] & BaseEventPayload>();
    private readonly subscriptions = new Map<string, Subscription[]>();
    private readonly socketEventEmitter = new EventEmitter();

    constructor() {
        this.socketEventEmitter.setMaxListeners(DEFAULT_MAX_LISTENERS);
        EventEmitter.defaultMaxListeners = DEFAULT_MAX_LISTENERS;
        this.logger.log(`Increased event emitter max listeners to ${DEFAULT_MAX_LISTENERS}`);
    }

    setMaxListeners(maxListeners: number): void {
        this.socketEventEmitter.setMaxListeners(maxListeners);
        EventEmitter.defaultMaxListeners = maxListeners;
        this.logger.log(`Event emitter max listeners set to ${maxListeners}`);
    }

    emit<E extends GameEventType>(eventType: E, payload: Omit<EventPayloadMap[E], 'type'>): void {
        const event = {
            type: eventType,
            ...payload,
        } as EventPayloadMap[E] & BaseEventPayload;

        this.eventSubject.next(event);
        this.logger.debug(`Event emitted: ${eventType} for channel ${payload.channelId}`);
    }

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

    unsubscribeAll(key: string): void {
        const subscriptions = this.subscriptions.get(key);
        if (subscriptions) {
            subscriptions.forEach((sub) => sub.unsubscribe());
            this.subscriptions.delete(key);
            this.logger.debug(`Cleaned up all subscriptions for key: ${key}`);
        }
    }

    onModuleDestroy(): void {
        this.subscriptions.forEach((subs) => {
            subs.forEach((sub) => sub.unsubscribe());
        });
        this.subscriptions.clear();
        this.eventSubject.complete();
        this.logger.log('All event bus subscriptions cleaned up');
    }
}

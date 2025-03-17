/**
 * @interface EventSubscription
 * @description Interface for event bus subscriptions
 */
export interface EventSubscription {
    readonly unsubscribe: () => void;
}

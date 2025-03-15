import { TIMER_CONSTANTS } from '@app/modules/live-session/constants/timer.constants';
import { TimerUpdatedEvent } from '@app/modules/live-session/events/payloads/timer.event-payload';
import { TimerEventType } from '@app/modules/live-session/events/types/timer.event-type';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { GameStateManager } from './game-state-manager.service';
import { LiveSessionOrchestrator } from './live-session-orchestrator.service';

/**
 * Service responsible for managing game timers
 * - Maintaining timer state
 * - Emitting current time on each tick
 */
@Injectable()
export class TimerService implements OnModuleDestroy, OnModuleInit {
    private readonly logger = new Logger(TimerService.name);
    private readonly timers: Record<string, NodeJS.Timeout> = {};
    private readonly pausedTimers: Record<string, number> = {};

    constructor(
        private readonly gameStateManager: GameStateManager,
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
        private readonly eventBus: EventBusService,
    ) {}

    /**
     * Subscribe to timer events
     */
    onModuleInit(): void {
        this.eventBus.on<typeof TimerEventType.InternalTimerReset>(TimerEventType.InternalTimerReset, (event) => {
            this.logger.log(`Received timer value set event for channel: ${event.channelId}`);
            const newTime = event.newTime ?? TIMER_CONSTANTS.cycleSeconds;
            this.setTimeAndRestartIfRunning(event.channelId, newTime);
        });
    }

    /**
     * Clean up all timers when the module is destroyed
     */
    onModuleDestroy(): void {
        this.cleanupAllTimers();
    }

    /**
     * Starts a timer for a specific game session
     * @param channelId The channel ID of the session
     * @param initialTime Optional initial time in seconds
     * @returns True if the timer was started successfully, false otherwise
     */
    startTimer(channelId: string, initialTime?: number): boolean {
        if (this.timers[channelId]) {
            this.logger.warn(`Cannot start timer: timer already running for session ${channelId}`);
            return false;
        }

        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            this.logger.warn(`Cannot start timer: session ${channelId} not found`);
            return false;
        }

        const startTime = initialTime ?? session.state.turnTimeRemaining;
        this.gameStateManager.updateTurnTimeRemaining(channelId, startTime);

        this.timers[channelId] = setInterval(() => {
            this.tickTimer(channelId);
        }, TIMER_CONSTANTS.tickIntervalMs);

        this.logger.log(`Started timer for session ${channelId} with initial time ${startTime}s`);
        return true;
    }

    /**
     * Stops a timer for a specific game session
     * @param channelId The channel ID of the session
     * @returns True if the timer was stopped successfully, false otherwise
     */
    stopTimer(channelId: string): boolean {
        if (!this.timers[channelId]) {
            this.logger.warn(`Cannot stop timer: no active timer for session ${channelId}`);
            return false;
        }

        clearInterval(this.timers[channelId]);
        delete this.timers[channelId];

        if (this.pausedTimers[channelId]) {
            delete this.pausedTimers[channelId];
        }

        this.logger.log(`Stopped timer for session ${channelId}`);
        return true;
    }

    /**
     * Sets a new time for a specific game session and restarts if it was running
     * @param channelId The channel ID of the session
     * @param newTime Optional new time in seconds
     * @returns True if the time was set successfully, false otherwise
     */
    setTimeAndRestartIfRunning(channelId: string, newTime?: number): boolean {
        const wasRunning = !!this.timers[channelId];
        if (wasRunning) {
            this.stopTimer(channelId);
        }

        const success = this.internalSetTime(channelId, newTime ?? TIMER_CONSTANTS.cycleSeconds);
        if (!success) {
            return false;
        }

        if (wasRunning) {
            return this.startTimer(channelId);
        }
        return true;
    }

    /**
     * Gets the remaining time for a specific game session
     * @param channelId The channel ID of the session
     * @returns The remaining time in seconds, or null if not found
     */
    getRemainingTime(channelId: string): number | null {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            this.logger.warn(`Cannot get remaining time: session ${channelId} not found`);
            return null;
        }
        return session.state.turnTimeRemaining;
    }

    /**
     * Cleans up all active timers
     */
    cleanupAllTimers(): void {
        Object.keys(this.timers).forEach((channelId) => {
            clearInterval(this.timers[channelId]);
            this.logger.log(`Cleaned up timer for channel ${channelId}`);
        });

        Object.keys(this.timers).forEach((key) => delete this.timers[key]);
        Object.keys(this.pausedTimers).forEach((key) => delete this.pausedTimers[key]);
        this.logger.log('All timers cleaned up');
    }

    /**
     * Internal helper to set timer state
     */
    private internalSetTime(channelId: string, newTime: number): boolean {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            this.logger.warn(`Cannot set timer: session ${channelId} not found`);
            return false;
        }

        this.gameStateManager.updateTurnTimeRemaining(channelId, newTime);
        this.logger.log(`Set timer for session ${channelId} to ${newTime}s`);
        return true;
    }

    /**
     * Timer tick handler - decrements the timer and emits events
     */
    private tickTimer(channelId: string): void {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            this.logger.warn(`Cannot tick timer: session ${channelId} not found`);
            this.stopTimer(channelId);
            return;
        }

        const currentTime = session.state.turnTimeRemaining;
        const updatedTime = currentTime - 1;
        this.gameStateManager.updateTurnTimeRemaining(channelId, updatedTime);

        const timerUpdatedPayload: TimerUpdatedEvent = {
            type: TimerEventType.TimerUpdated,
            channelId,
            timeRemaining: updatedTime,
        };
        this.eventBus.emit(TimerEventType.TimerUpdated, timerUpdatedPayload);

        // this.logger.debug(`Timer tick for channel ${channelId}: ${updatedTime}s`);

        if (updatedTime <= 0) {
            this.eventBus.emit(TimerEventType.TimerExpired, {
                channelId,
            });
            this.setTimeAndRestartIfRunning(channelId, TIMER_CONSTANTS.cycleSeconds);
        }
    }
}

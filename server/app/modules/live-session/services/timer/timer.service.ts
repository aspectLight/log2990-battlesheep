import { TIMER_CONSTANTS } from '@app/modules/live-session/constants/timer.constants';
import { TimerUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { TimerEventType } from '@app/modules/live-session/events/event-types';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { GameStateManager } from '@app/modules/live-session/services/game-state-manager/game-state-manager.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';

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

    onModuleInit(): void {
        this.eventBus.on<typeof TimerEventType.InternalTimerReset>(TimerEventType.InternalTimerReset, (event) => {
            this.logger.log(`Received timer value set event for channel: ${event.channelId}`);
            const newTime = event.newTime ?? TIMER_CONSTANTS.cycleSeconds;
            this.setTimeAndRestartIfRunning(event.channelId, newTime);
        });
    }

    onModuleDestroy(): void {
        this.cleanupAllTimers();
    }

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
     * Pause the timer for a channel
     * Stores the current time remaining and clears the interval
     */
    pauseTimer(channelId: string): boolean {
        if (!this.timers[channelId]) {
            this.logger.warn(`Cannot pause timer: no active timer for session ${channelId}`);
            return false;
        }

        const remainingTime = this.getRemainingTime(channelId);
        if (remainingTime === null) {
            return false;
        }

        this.pausedTimers[channelId] = remainingTime;

        clearInterval(this.timers[channelId]);

        this.logger.log(`Paused timer for session ${channelId} with ${remainingTime}s remaining`);
        return true;
    }

    resumeTimer(channelId: string): boolean {
        if (!this.pausedTimers[channelId]) {
            this.logger.warn(`Cannot resume timer: no paused timer for session ${channelId}`);
            return false;
        }

        const remainingTime = this.pausedTimers[channelId];

        if (this.timers[channelId]) {
            clearInterval(this.timers[channelId]);
        }

        this.timers[channelId] = setInterval(() => {
            this.tickTimer(channelId);
        }, TIMER_CONSTANTS.tickIntervalMs);

        delete this.pausedTimers[channelId];

        this.logger.log(`Resumed timer for session ${channelId} with ${remainingTime}s remaining`);
        return true;
    }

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

    getRemainingTime(channelId: string): number | null {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            this.logger.warn(`Cannot get remaining time: session ${channelId} not found`);
            return null;
        }
        return session.state.turnTimeRemaining;
    }

    cleanupAllTimers(): void {
        Object.keys(this.timers).forEach((channelId) => {
            clearInterval(this.timers[channelId]);
            this.logger.log(`Cleaned up timer for channel ${channelId}`);
        });

        Object.keys(this.timers).forEach((key) => delete this.timers[key]);
        Object.keys(this.pausedTimers).forEach((key) => delete this.pausedTimers[key]);
        this.logger.log('All timers cleaned up');
    }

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
        if (updatedTime <= 0) {
            this.eventBus.emit(TimerEventType.TimerExpired, {
                channelId,
            });
            this.setTimeAndRestartIfRunning(channelId, TIMER_CONSTANTS.cycleSeconds);
        }
    }
}

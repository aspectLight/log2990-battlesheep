import { DestroyRef, Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CombatAction } from '@app/enums/combat.enum';
import { CombatNotificationService } from '@app/services/combat-notification/combat-notification.service';
import { CombatSocketService } from '@app/services/combat-socket/combat-socket.service';
import { CombatStateService } from '@app/services/combat-state/combat-state.service';
import {
    CombatActionCompletedEventDto,
    CombatCompletedEventDto,
    CombatEvasionAttemptsUpdatedDto,
    CombatInitializedEventDto,
    CombatTurnEventDto,
} from '@common/dtos/combat-event.dto';

@Injectable({
    providedIn: 'root',
})
export class CombatActionService {
    constructor(
        private readonly destroyRef: DestroyRef,
        private readonly combatSocket: CombatSocketService,
        private readonly combatState: CombatStateService,
        private readonly combatNotificationService: CombatNotificationService,
    ) {
        this.setupSocketListeners();
        this.setupPlayerIdSubscription();
        this.combatNotificationService.initialize();
    }

    performCombatAction(action: CombatAction): void {
        const state = this.combatState.combatState();
        const playerIdValue = this.combatState.playerId();

        if (!state || !playerIdValue || this.combatState.hasPerformedAction()) {
            return;
        }

        this.combatSocket.performCombatAction(action, playerIdValue, state.channelId);
        this.combatState.setHasPerformedAction(true);
    }

    private setupSocketListeners(): void {
        this.setupCombatInitializedListener();
        this.setupCombatTurnListener();
        this.setupCombatActionCompletedListener();
        this.setupCombatCompletedListener();
        this.setupCombatTimerUpdateListener();
        this.setupEvasionAttemptsListener();
    }

    private setupCombatInitializedListener(): void {
        this.combatSocket
            .onCombatInitialized()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((data: CombatInitializedEventDto) => {
                this.handleCombatInitialized(data);
            });
    }

    private setupCombatTurnListener(): void {
        this.combatSocket
            .onCombatTurn()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((data: CombatTurnEventDto) => {
                this.handleCombatTurn(data);
            });
    }

    private setupCombatActionCompletedListener(): void {
        this.combatSocket
            .onCombatActionCompleted()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((data: CombatActionCompletedEventDto) => {
                const playerIdValue = this.combatState.playerId();
                const isPlayerAction = data.attackerId === playerIdValue;

                this.combatState.setActionResult({
                    isSuccessful: data.isSuccessful,
                    actionTaken: data.actionTaken,
                    isPlayerAction,
                    actionType: data.actionType,
                });
            });
    }

    private setupCombatCompletedListener(): void {
        this.combatSocket
            .onCombatCompleted()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((data: CombatCompletedEventDto) => {
                this.combatState.setCombatEndReason(data.endReason);
                this.combatState.resetCombatState();
            });
    }

    private setupCombatTimerUpdateListener(): void {
        this.combatSocket
            .onCombatTimerUpdate()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((data: { turnTimeRemaining: number }) => {
                this.combatState.updateTurnTimeRemaining(data.turnTimeRemaining);
            });
    }

    private setupEvasionAttemptsListener(): void {
        this.combatSocket
            .onEvasionAttemptsUpdated()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((data: CombatEvasionAttemptsUpdatedDto) => {
                this.handleEvasionAttemptsUpdated(data);
            });
    }

    private handleCombatInitialized(data: CombatInitializedEventDto): void {
        this.combatState.updateCombatState({
            attackerId: data.attackerId,
            defenderId: data.defenderId,
            currentAttackerId: data.currentAttackerId,
            channelId: data.channelId,
            turnTimeRemaining: data.turnTimeRemaining,
            turnDuration: data.turnDuration,
            evasionAttemptsLeft: data.evasionAttemptsLeft,
        });

        this.combatState.setCombatEndReason(null);
    }

    private handleCombatTurn(data: CombatTurnEventDto): void {
        this.combatState.updateCombatState({
            attackerId: data.attackerId,
            defenderId: data.defenderId,
            currentAttackerId: data.currentAttackerId,
            channelId: data.channelId,
            turnTimeRemaining: data.turnTimeRemaining,
            turnDuration: data.turnDuration,
            evasionAttemptsLeft: data.evasionAttemptsLeft,
        });

        this.combatState.setHasPerformedAction(false);
    }

    private handleEvasionAttemptsUpdated(data: CombatEvasionAttemptsUpdatedDto): void {
        const currentState = this.combatState.combatState();
        if (currentState) {
            this.combatState.updateCombatState({
                ...currentState,
                evasionAttemptsLeft: data.evasionAttemptsLeft,
            });
        }
    }

    private setupPlayerIdSubscription(): void {
        this.combatSocket
            .getSocketId$()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((id: string | null) => {
                this.combatState.setPlayerId(id);
            });
    }
}

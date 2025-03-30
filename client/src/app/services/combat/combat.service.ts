import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CombatAction, CombatParticipant, CombatState } from '@app/interfaces/combat';
import { Player } from '@app/interfaces/player.interface';
import { CombatSocketService } from '@app/services/combat-socket.service/combat-socket.service';
import { GamePlayerService } from '@app/services/game-player.service';
import {
    CombatActionCompletedEventDto,
    CombatCompletedEventDto,
    CombatEndReasonType,
    CombatInitializedEventDto,
    CombatTurnEventDto,
} from '@common/dtos/combat-event.dto';
import { Attribute } from '@common/enums/attribute.enum';

@Injectable({
    providedIn: 'root',
})
export class CombatService {
    readonly combatState = signal<CombatState | null>(null);
    readonly lastActionSuccessful = signal<boolean | null>(null);
    readonly playerId = signal<string | null>(null);
    readonly combatEndReason = signal<CombatEndReasonType | null>(null);
    readonly inCombat = computed(() => {
        const state = this.combatState();
        const playerIdValue = this.playerId();

        if (!state || !playerIdValue) {
            return false;
        }

        return playerIdValue === state.attackerId || playerIdValue === state.defenderId;
    });

    readonly isPlayerTurn = computed(() => {
        const state = this.combatState();
        const playerIdValue = this.playerId();

        if (!state || !playerIdValue) {
            return false;
        }

        return playerIdValue === state.currentAttackerId;
    });

    readonly attacker = computed(() => {
        const state = this.combatState();
        if (!state) {
            return null;
        }

        const players = this.gamePlayerService.getPlayers();
        const player = players.find((p: Player) => p.id === state.attackerId);

        if (!player) {
            return null;
        }

        return this.mapPlayerToCombatParticipant(player);
    });

    readonly defender = computed(() => {
        const state = this.combatState();
        if (!state) {
            return null;
        }

        const players = this.gamePlayerService.getPlayers();
        const player = players.find((p: Player) => p.id === state.defenderId);

        if (!player) {
            return null;
        }

        return this.mapPlayerToCombatParticipant(player);
    });

    readonly canEvadeSignal = computed(() => {
        const state = this.combatState();
        const playerIdValue = this.playerId();

        if (!state || !playerIdValue) {
            return false;
        }

        return state.evasionAttemptsLeft[playerIdValue] > 0;
    });

    readonly evasionAttemptsLeft = computed(() => {
        const state = this.combatState();
        const playerIdValue = this.playerId();
        if (state && playerIdValue && state.evasionAttemptsLeft) {
            return state.evasionAttemptsLeft[playerIdValue] || 0;
        }
        return 0;
    });

    readonly turnTimeRemaining = computed(() => {
        const state = this.combatState();
        return state?.turnTimeRemaining ?? 0;
    });

    readonly combatEndMessage = computed(() => {
        const reason = this.combatEndReason();
        if (!reason) return '';

        switch (reason) {
            case CombatEndReasonType.PlayerVictory:
                return 'Combat ended with a victory';
            case CombatEndReasonType.PlayerEvasion:
                return 'Combat ended due to successful evasion';
            case CombatEndReasonType.PlayerAbandonment:
                return 'Combat ended because a player left';
            default:
                return 'Combat ended';
        }
    });

    private readonly destroyRef = inject(DestroyRef);

    constructor(
        private readonly combatSocket: CombatSocketService,
        private readonly gamePlayerService: GamePlayerService,
    ) {
        this.setupSocketListeners();
        this.setupPlayerIdSubscription();
    }

    performCombatAction(action: CombatAction): void {
        const state = this.combatState();
        const playerIdValue = this.playerId();

        if (!state || !playerIdValue) {
            return;
        }

        this.combatSocket.performCombatAction(action, playerIdValue, state.channelId);
    }

    canEvade(): boolean {
        return this.canEvadeSignal();
    }

    private setupSocketListeners(): void {
        this.combatSocket
            .onCombatInitialized()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((data: CombatInitializedEventDto) => {
                this.handleCombatInitialized(data);
            });

        this.combatSocket
            .onCombatTurn()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((data: CombatTurnEventDto) => {
                this.handleCombatTurn(data);
            });

        this.combatSocket
            .onCombatActionCompleted()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((data: CombatActionCompletedEventDto) => {
                this.lastActionSuccessful.set(data.isSuccessful);
            });

        this.combatSocket
            .onCombatCompleted()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((data: CombatCompletedEventDto) => {
                this.combatEndReason.set(data.endReason);
                this.resetCombatState();
            });

        this.combatSocket
            .onCombatTimerUpdate()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((data: { turnTimeRemaining: number }) => {
                const currentState = this.combatState();
                if (currentState) {
                    this.combatState.set({
                        ...currentState,
                        turnTimeRemaining: data.turnTimeRemaining,
                    });
                }
            });
    }

    private handleCombatInitialized(data: CombatInitializedEventDto): void {
        this.combatState.set({
            attackerId: data.attackerId,
            defenderId: data.defenderId,
            currentAttackerId: data.currentAttackerId,
            channelId: data.channelId,
            turnTimeRemaining: data.turnTimeRemaining,
            turnDuration: data.turnDuration,
            evasionAttemptsLeft: data.evasionAttemptsLeft,
        });

        this.combatEndReason.set(null);
        this.lastActionSuccessful.set(null);
    }

    private handleCombatTurn(data: CombatTurnEventDto): void {
        this.combatState.set({
            attackerId: data.attackerId,
            defenderId: data.defenderId,
            currentAttackerId: data.currentAttackerId,
            channelId: data.channelId,
            turnTimeRemaining: data.turnTimeRemaining,
            turnDuration: data.turnDuration,
            evasionAttemptsLeft: data.evasionAttemptsLeft,
        });
    }

    private mapPlayerToCombatParticipant(player: Player): CombatParticipant {
        return {
            id: player.id,
            name: player.name,
            avatar: player.avatar,
            health: player.attributes[Attribute.Health],
            maxHealth: player.maxAttributes[Attribute.Health],
        };
    }

    private setupPlayerIdSubscription(): void {
        this.combatSocket
            .getSocketId$()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((id: string | null) => {
                this.playerId.set(id);
            });
    }

    private resetCombatState(): void {
        this.combatState.set(null);
        this.lastActionSuccessful.set(null);
    }
}

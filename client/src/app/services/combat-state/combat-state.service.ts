import { Injectable, computed, signal } from '@angular/core';
import { ACTION_RESULT_DISPLAY_DURATION } from '@app/constants/combat.constants';
import { ActionResult } from '@app/interfaces/combat/action.interface';
import { CombatParticipant, CombatState } from '@app/interfaces/combat/combat-state.interface';
import { Player } from '@app/interfaces/player/player-state.interface';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { CombatEndReasonType } from '@common/dtos/combat-event.dto';
import { Attribute } from '@common/enums/attribute.enum';

@Injectable({
    providedIn: 'root',
})
export class CombatStateService {
    readonly combatState = signal<CombatState | null>(null);
    readonly playerId = signal<string | null>(null);
    readonly hasPerformedAction = signal<boolean>(false);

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
            return state.evasionAttemptsLeft[playerIdValue] ?? 0;
        }
        return 0;
    });

    readonly turnTimeRemaining = computed(() => {
        const state = this.combatState();
        return state?.turnTimeRemaining ?? 0;
    });

    readonly turnDuration = computed(() => {
        const state = this.combatState();
        return state?.turnDuration ?? 0;
    });

    private actionResultTimerId: number | null = null;
    private readonly lastActionResult = signal<ActionResult | null>(null);
    private readonly combatEndReason = signal<CombatEndReasonType | null>(null);

    constructor(private readonly gamePlayerService: GamePlayerService) {}

    updateCombatState(state: CombatState): void {
        this.combatState.set(state);
    }

    setPlayerId(id: string | null): void {
        this.playerId.set(id);
    }

    setActionResult(actionResult: ActionResult): void {
        if (this.actionResultTimerId !== null) {
            window.clearTimeout(this.actionResultTimerId);
            this.actionResultTimerId = null;
        }

        this.lastActionResult.set(actionResult);

        this.actionResultTimerId = window.setTimeout(() => {
            this.lastActionResult.set(null);
            this.actionResultTimerId = null;
        }, ACTION_RESULT_DISPLAY_DURATION);
    }

    clearLastActionResult(): void {
        if (this.actionResultTimerId !== null) {
            window.clearTimeout(this.actionResultTimerId);
            this.actionResultTimerId = null;
        }
        this.lastActionResult.set(null);
    }

    setCombatEndReason(reason: CombatEndReasonType | null): void {
        this.combatEndReason.set(reason);
    }

    setHasPerformedAction(value: boolean): void {
        this.hasPerformedAction.set(value);
    }

    updateTurnTimeRemaining(timeRemaining: number): void {
        const currentState = this.combatState();
        if (currentState) {
            this.combatState.set({
                ...currentState,
                turnTimeRemaining: timeRemaining,
            });
        }
    }

    resetCombatState(): void {
        if (this.actionResultTimerId !== null) {
            window.clearTimeout(this.actionResultTimerId);
            this.actionResultTimerId = null;
        }

        this.combatState.set(null);
        this.lastActionResult.set(null);
        this.hasPerformedAction.set(false);
    }

    mapPlayerToCombatParticipant(player: Player): CombatParticipant {
        return {
            id: player.id,
            name: player.name,
            avatar: player.avatar,
            health: player.attributes[Attribute.Health],
            maxHealth: player.maxAttributes[Attribute.Health],
        };
    }

    canEvade(): boolean {
        return this.canEvadeSignal();
    }
}

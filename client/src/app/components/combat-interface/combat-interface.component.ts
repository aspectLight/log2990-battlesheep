import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { ACTION_RESULT_MESSAGES, COMBAT_END_MESSAGES, PERCENTAGE_MULTIPLIER, RESULT_DISPLAY_DURATION } from '@app/constants/combat.constants';
import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
import { CombatAction } from '@app/enums/combat.enum';
import { CombatActionService } from '@app/services/combat-action/combat-action.service';
import { ActionResult, CombatStateService } from '@app/services/combat-state/combat-state.service';
import { CombatActionType } from '@common/dtos/combat-event.dto';
import { Avatar } from '@common/enums/avatar.enum';

@Component({
    selector: 'app-combat-interface',
    imports: [CommonModule],
    templateUrl: './combat-interface.component.html',
    styleUrls: ['./combat-interface.component.scss'],
})
export class CombatInterfaceComponent {
    readonly inCombat = inject(CombatStateService).inCombat;
    readonly isPlayerTurn = inject(CombatStateService).isPlayerTurn;
    readonly attacker = inject(CombatStateService).attacker;
    readonly defender = inject(CombatStateService).defender;
    readonly lastActionResult = inject(CombatStateService).lastActionResult;
    readonly evasionAttemptsLeft = inject(CombatStateService).evasionAttemptsLeft;
    readonly canEvadeSignal = inject(CombatStateService).canEvadeSignal;
    readonly turnTimeRemaining = inject(CombatStateService).turnTimeRemaining;
    readonly turnDuration = inject(CombatStateService).turnDuration;
    readonly combatEndReason = inject(CombatStateService).combatEndReason;
    readonly hasPerformedAction = inject(CombatStateService).hasPerformedAction;
    readonly playerId = inject(CombatStateService).playerId;
    readonly avatarPaths = AVATAR_IMAGES_PATHS;

    readonly combatEndMessages = COMBAT_END_MESSAGES;
    readonly actionResultMessages = ACTION_RESULT_MESSAGES;

    readonly combatEndMessage = computed(() => {
        const reason = this.combatEndReason();
        if (!reason) return '';
        return this.combatEndMessages[reason];
    });

    readonly showActionResult = computed(() => this.lastActionResult() !== null);

    readonly actionResultMessage = computed(() => {
        const result = this.lastActionResult();
        if (!result) return '';

        if (this.isAutomaticAttack()) {
            return this.getAutomaticAttackMessage(result);
        }

        if (result.isPlayerAction) {
            return this.getPlayerActionMessage(result.actionTaken, result.isSuccessful);
        } else {
            return this.getOpponentActionMessage(result.actionTaken, result.isSuccessful);
        }
    });

    readonly isActionSuccessful = computed(() => {
        const result = this.lastActionResult();
        return result ? result.isSuccessful : false;
    });

    readonly isAutomaticAttack = computed(() => {
        const result = this.lastActionResult();
        return result?.actionType === CombatActionType.Automatic;
    });

    readonly hasCombatParticipants = computed(() => this.inCombat() && this.attacker() !== null && this.defender() !== null);

    readonly currentPlayer = computed(() => {
        if (!this.hasCombatParticipants()) return null;

        const currentPlayerId = this.playerId();
        const attackerId = this.attacker()?.id;
        const defenderId = this.defender()?.id;

        if (attackerId === currentPlayerId) {
            return this.attacker();
        } else if (defenderId === currentPlayerId) {
            return this.defender();
        }

        return this.attacker();
    });

    readonly opponent = computed(() => {
        if (!this.hasCombatParticipants()) return null;

        const currentPlayerId = this.playerId();
        const attackerId = this.attacker()?.id;
        const defenderId = this.defender()?.id;

        if (attackerId !== currentPlayerId) {
            return this.attacker();
        } else if (defenderId !== currentPlayerId) {
            return this.defender();
        }

        return this.defender();
    });

    private readonly combatState = inject(CombatStateService);
    private readonly combatAction = inject(CombatActionService);
    private resultTimeout: ReturnType<typeof setTimeout> | null = null;

    onAttack(): void {
        this.combatAction.performCombatAction(CombatAction.Attack);
        this.setupResultAutoHide();
    }

    onEvade(): void {
        this.combatAction.performCombatAction(CombatAction.Evade);
        this.setupResultAutoHide();
    }

    getHealthPercentage(current: number, max: number): number {
        return (current / max) * PERCENTAGE_MULTIPLIER;
    }

    canEvade(): boolean {
        return this.combatState.canEvadeSignal();
    }

    canPerformAction(): boolean {
        return this.isPlayerTurn() && !this.hasPerformedAction();
    }

    isPlayerActive(playerId: string | undefined): boolean {
        if (!playerId) return false;

        const state = this.combatState.combatState();
        return state?.currentAttackerId === playerId;
    }

    getAvatarPath(avatar: Avatar): string {
        return this.avatarPaths[avatar];
    }

    getEvasionAttemptsLeft(): number {
        return this.evasionAttemptsLeft();
    }

    private setupResultAutoHide(): void {
        if (this.resultTimeout) {
            clearTimeout(this.resultTimeout);
        }

        this.resultTimeout = setTimeout(() => {
            this.combatState.clearLastActionResult();
        }, RESULT_DISPLAY_DURATION);
    }

    private getPlayerActionMessage(action: CombatAction, isSuccessful: boolean): string {
        if (action === CombatAction.Attack) {
            return isSuccessful ? this.actionResultMessages.playerAttackSuccess : this.actionResultMessages.playerAttackFailure;
        } else {
            return isSuccessful ? this.actionResultMessages.playerEvasionSuccess : this.actionResultMessages.playerEvasionFailure;
        }
    }

    private getOpponentActionMessage(action: CombatAction, isSuccessful: boolean): string {
        if (action === CombatAction.Attack) {
            return isSuccessful ? this.actionResultMessages.opponentAttackSuccess : this.actionResultMessages.opponentAttackFailure;
        } else {
            return isSuccessful ? this.actionResultMessages.opponentEvasionSuccess : this.actionResultMessages.opponentEvasionFailure;
        }
    }

    private getAutomaticAttackMessage(result: ActionResult): string {
        if (result.isPlayerAction) {
            return result.isSuccessful ? this.actionResultMessages.automaticAttackSuccess : this.actionResultMessages.automaticAttackFailure;
        } else {
            return result.isSuccessful ? this.actionResultMessages.opponentAttackSuccess : this.actionResultMessages.opponentAttackFailure;
        }
    }
}

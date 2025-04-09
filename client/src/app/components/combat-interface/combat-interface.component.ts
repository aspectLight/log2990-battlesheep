import { Component, DestroyRef, computed, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DAMAGE_FLASH_DURATION, HIGH_HEALTH_THRESHOLD, LOW_HEALTH_THRESHOLD, MAX_VIGNETTE_OPACITY } from '@app/constants/combat-interface.constants';
import { PERCENTAGE_MULTIPLIER } from '@app/constants/combat.constants';
import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
import { CombatAction } from '@app/enums/combat.enum';
import { CombatActionService } from '@app/services/combat-action/combat-action.service';
import { CombatSocketService } from '@app/services/combat-socket/combat-socket.service';
import { CombatStateService } from '@app/services/combat-state/combat-state.service';
import { CombatActionCompletedEventDto } from '@common/dtos/combat-event.dto';
import { Avatar } from '@common/enums/avatar.enum';

@Component({
    selector: 'app-combat-interface',
    templateUrl: './combat-interface.component.html',
    styleUrls: ['./combat-interface.component.scss'],
    imports: [],
})
export class CombatInterfaceComponent {
    readonly avatarPaths = AVATAR_IMAGES_PATHS;

    readonly showDamageFlash = signal(false);
    readonly inCombat = computed(() => this.combatState.inCombat());
    readonly isPlayerTurn = computed(() => this.combatState.isPlayerTurn());
    readonly attacker = computed(() => this.combatState.attacker());
    readonly defender = computed(() => this.combatState.defender());
    readonly evasionAttemptsLeft = computed(() => this.combatState.evasionAttemptsLeft());
    readonly canEvadeSignal = computed(() => this.combatState.canEvadeSignal());
    readonly turnTimeRemaining = computed(() => this.combatState.turnTimeRemaining());
    readonly turnDuration = computed(() => this.combatState.turnDuration());
    readonly hasPerformedAction = computed(() => this.combatState.hasPerformedAction());
    readonly playerId = computed(() => this.combatState.playerId());
    readonly hasCombatParticipants = computed(() => this.inCombat() && this.hasValidParticipants());
    readonly currentPlayer = computed(() => this.determineCurrentPlayer());
    readonly opponent = computed(() => this.determineOpponent());
    readonly vignetteOpacity = computed(() => this.calculateVignetteOpacity());
    private readonly hasValidParticipants = computed(() => this.checkHasValidParticipants());

    constructor(
        private readonly combatState: CombatStateService,
        private readonly combatAction: CombatActionService,
        private readonly combatSocket: CombatSocketService,
        private readonly destroyRef: DestroyRef,
    ) {
        this.setupDamageListener();
    }

    onAttack(): void {
        this.combatAction.performCombatAction(CombatAction.Attack);
    }

    onEvade(): void {
        this.combatAction.performCombatAction(CombatAction.Evade);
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
        const state = this.combatState.combatState();
        const playerId = this.playerId();
        if (!state || !playerId) return 0;

        return state.evasionAttemptsLeft[playerId];
    }

    private checkHasValidParticipants(): boolean {
        return this.attacker() !== null && this.defender() !== null;
    }

    private determineCurrentPlayer() {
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
    }

    private determineOpponent() {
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
    }

    private calculateVignetteOpacity(): number {
        const player = this.currentPlayer();
        if (!player) return 0;

        const healthPercentage = player.health / player.maxHealth;

        if (healthPercentage > HIGH_HEALTH_THRESHOLD) return 0;

        if (healthPercentage <= LOW_HEALTH_THRESHOLD) return MAX_VIGNETTE_OPACITY;

        const normalizedHealth = (HIGH_HEALTH_THRESHOLD - healthPercentage) / (HIGH_HEALTH_THRESHOLD - LOW_HEALTH_THRESHOLD);
        return normalizedHealth * MAX_VIGNETTE_OPACITY;
    }

    private setupDamageListener(): void {
        this.combatSocket
            .onCombatActionCompleted()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((data: CombatActionCompletedEventDto) => this.handleCombatActionCompleted(data));
    }

    private handleCombatActionCompleted(data: CombatActionCompletedEventDto): void {
        const currentPlayerId = this.playerId();
        const isPlayerDefender = data.defenderId === currentPlayerId;
        const isSuccessfulAttack = data.actionTaken === CombatAction.Attack && data.isSuccessful;

        if (isSuccessfulAttack && isPlayerDefender) {
            this.triggerDamageFlash();
        }
    }

    private triggerDamageFlash(): void {
        if (this.showDamageFlash()) return;

        this.showDamageFlash.set(true);
        setTimeout(() => {
            this.showDamageFlash.set(false);
        }, DAMAGE_FLASH_DURATION);
    }
}

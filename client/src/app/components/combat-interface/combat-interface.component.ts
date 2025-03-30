import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
import { CombatAction } from '@app/interfaces/combat';
import { CombatService } from '@app/services/combat/combat.service';
import { Avatar } from '@common/enums/avatar.enum';

const PERCENTAGE_MULTIPLIER = 100;

@Component({
    selector: 'app-combat-interface',
    imports: [CommonModule],
    templateUrl: './combat-interface.component.html',
    styleUrls: ['./combat-interface.component.scss'],
})
export class CombatInterfaceComponent {
    readonly inCombat = inject(CombatService).inCombat;
    readonly isPlayerTurn = inject(CombatService).isPlayerTurn;
    readonly attacker = inject(CombatService).attacker;
    readonly defender = inject(CombatService).defender;
    readonly lastActionSuccessful = inject(CombatService).lastActionSuccessful;
    readonly evasionAttemptsLeft = inject(CombatService).evasionAttemptsLeft;
    readonly canEvadeSignal = inject(CombatService).canEvadeSignal;
    readonly turnTimeRemaining = inject(CombatService).turnTimeRemaining;
    readonly combatEndMessage = inject(CombatService).combatEndMessage;

    readonly showActionResult = computed(() => this.lastActionSuccessful() !== null);
    readonly hasCombatParticipants = computed(() => this.inCombat() && this.attacker() !== null && this.defender() !== null);

    readonly avatarPaths = AVATAR_IMAGES_PATHS;

    private readonly combatService = inject(CombatService);

    onAttack(): void {
        this.combatService.performCombatAction(CombatAction.Attack);
    }

    onEvade(): void {
        this.combatService.performCombatAction(CombatAction.Evade);
    }

    getHealthPercentage(current: number, max: number): number {
        return (current / max) * PERCENTAGE_MULTIPLIER;
    }

    canEvade(): boolean {
        return this.combatService.canEvade();
    }

    getAvatarPath(avatar: Avatar): string {
        return this.avatarPaths[avatar];
    }

    getEvasionAttemptsLeft(): number {
        return this.evasionAttemptsLeft();
    }
}

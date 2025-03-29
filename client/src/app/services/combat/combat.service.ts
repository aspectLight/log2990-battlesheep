import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AttackResult, CombatAction, CombatParticipant, CombatState } from '@app/interfaces/combat';
import { Player } from '@app/interfaces/player.interface';
import { CombatSocketService } from '@app/services/combat-socket.service/combat-socket.service';
import { GamePlayerService } from '@app/services/game-player.service';
import { CombatActionResponseDto, CombatInitializedEventDto, CombatTurnEventDto } from '@common/dtos/combat-event.dto';
import { Attribute } from '@common/enums/attribute.enum';

/**
 * Service responsible for managing the combat state and interactions
 * between players during combat encounters.
 */
@Injectable({
    providedIn: 'root',
})
export class CombatService {
    /** Signal indicating if the player is currently in combat */
    readonly inCombat = signal<boolean>(false);

    /** Signal containing the current combat state */
    readonly combatState = signal<CombatState | null>(null);

    /** Signal indicating if it's the current player's turn */
    readonly isPlayerTurn = signal<boolean>(false);

    /** Signal containing the result of the latest attack */
    readonly attackResult = signal<AttackResult | null>(null);

    /** Signal containing the attacker's combat information */
    readonly attacker = signal<CombatParticipant | null>(null);

    /** Signal containing the defender's combat information */
    readonly defender = signal<CombatParticipant | null>(null);

    /** Signal containing the current player's ID */
    readonly playerId = signal<string | null>(null);

    /**
     * Computed signal that determines if the player can evade based on
     * the current combat state and available evasion attempts.
     */
    readonly canEvadeSignal = computed(() => {
        const state = this.combatState();
        const playerIdValue = this.playerId();

        if (!state || !playerIdValue) {
            return false;
        }

        return state.evasionAttemptsLeft[playerIdValue] > 0;
    });

    /**
     * Computed signal that returns the number of evasion attempts left
     * for the current player.
     */
    readonly evasionAttemptsLeft = computed(() => {
        const state = this.combatState();
        const playerIdValue = this.playerId();
        if (state && playerIdValue && state.evasionAttemptsLeft) {
            return state.evasionAttemptsLeft[playerIdValue] || 0;
        }
        return 0;
    });

    private readonly destroyRef = inject(DestroyRef);

    constructor(
        private readonly combatSocket: CombatSocketService,
        private readonly gamePlayerService: GamePlayerService,
    ) {
        this.setupSocketListeners();
        this.setupPlayerIdSubscription();
    }

    /**
     * Performs a combat action (attack or evade).
     * @param action The combat action to perform
     */
    performCombatAction(action: CombatAction): void {
        const state = this.combatState();
        const playerIdValue = this.playerId();

        if (!state || !playerIdValue) {
            return;
        }

        this.combatSocket.performCombatAction(action, playerIdValue, state.channelId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    }

    /**
     * Checks if the player can evade combat.
     * @returns True if the player can evade, false otherwise
     */
    canEvade(): boolean {
        return this.canEvadeSignal();
    }

    /**
     * Sets up the socket listeners for combat events.
     */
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
            .onCombatActionResult()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((result: CombatActionResponseDto) => {
                const attackResult: AttackResult = {
                    isSuccessful: result.isSuccessful ?? false,
                    damage: result.damage ?? 0,
                    attackerRoll: {
                        value: result.attackerRoll ?? 0,
                        sides: 6,
                    },
                    defenderRoll: {
                        value: result.defenderRoll ?? 0,
                        sides: 6,
                    },
                    attackerTotal: result.attackerTotal ?? 0,
                    defenderTotal: result.defenderTotal ?? 0,
                };

                this.attackResult.set(attackResult);
            });

        this.combatSocket
            .onCombatCompleted()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                this.resetCombatState();
            });
    }

    /**
     * Handles the combat initialization event data.
     * @param data The combat initialization event data
     */
    private handleCombatInitialized(data: CombatInitializedEventDto): void {
        const playerIdValue = this.playerId();

        this.combatState.set({
            attackerId: data.attackerId,
            defenderId: data.defenderId,
            currentAttackerId: data.currentAttackerId,
            channelId: data.channelId,
            turnTimeRemaining: data.turnTimeRemaining,
            turnDuration: data.turnDuration,
            evasionAttemptsLeft: data.evasionAttemptsLeft,
        });

        const isInvolved = playerIdValue === data.attackerId || playerIdValue === data.defenderId;
        this.inCombat.set(isInvolved);
        this.isPlayerTurn.set(playerIdValue === data.currentAttackerId);

        this.updateCombatParticipants(data.attackerId, data.defenderId);
    }

    /**
     * Handles the combat turn event data.
     * @param data The combat turn event data
     */
    private handleCombatTurn(data: CombatTurnEventDto): void {
        const playerIdValue = this.playerId();

        this.combatState.set({
            attackerId: data.attackerId,
            defenderId: data.defenderId,
            currentAttackerId: data.currentAttackerId,
            channelId: data.channelId,
            turnTimeRemaining: data.turnTimeRemaining,
            turnDuration: data.turnDuration,
            evasionAttemptsLeft: data.evasionAttemptsLeft,
        });

        const isInvolved = playerIdValue === data.attackerId || playerIdValue === data.defenderId;
        this.inCombat.set(isInvolved);

        this.isPlayerTurn.set(playerIdValue === data.currentAttackerId);

        this.updateCombatParticipants(data.attackerId, data.defenderId);
    }

    /**
     * Updates the combat participants based on the current game player state.
     * @param attackerId The ID of the attacker
     * @param defenderId The ID of the defender
     */
    private updateCombatParticipants(attackerId: string, defenderId: string): void {
        const players = this.gamePlayerService.getPlayers();

        const attackerPlayer = players.find((p: Player) => p.id === attackerId);
        const defenderPlayer = players.find((p: Player) => p.id === defenderId);

        if (attackerPlayer) {
            const attackerParticipant = this.mapPlayerToCombatParticipant(attackerPlayer);
            this.attacker.set(attackerParticipant);
        } else {
            this.attacker.set(null);
        }

        if (defenderPlayer) {
            const defenderParticipant = this.mapPlayerToCombatParticipant(defenderPlayer);
            this.defender.set(defenderParticipant);
        } else {
            this.defender.set(null);
        }
    }

    /**
     * Maps a Player object to a CombatParticipant object.
     * @param player The player to map
     * @returns A CombatParticipant object
     */
    private mapPlayerToCombatParticipant(player: Player): CombatParticipant {
        return {
            id: player.id,
            name: player.name,
            avatar: player.avatar,
            health: player.attributes[Attribute.Health],
            maxHealth: player.maxAttributes[Attribute.Health],
        };
    }

    /**
     * Sets up the player ID subscription to track the current player's socket ID.
     */
    private setupPlayerIdSubscription(): void {
        this.combatSocket
            .getSocketId$()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((id: string | null) => {
                this.playerId.set(id);
            });
    }

    /**
     * Resets the combat state when combat is completed.
     */
    private resetCombatState(): void {
        this.inCombat.set(false);
        this.combatState.set(null);
        this.isPlayerTurn.set(false);
        this.attackResult.set(null);
        this.attacker.set(null);
        this.defender.set(null);
    }
}

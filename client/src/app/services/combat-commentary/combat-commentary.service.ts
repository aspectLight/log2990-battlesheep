import { Injectable, OnDestroy, computed, signal } from '@angular/core';
import {
    ACTION_MESSAGE_MAP,
    CLOSE_HEALTH_DIFFERENCE,
    COMBAT_END_MESSAGE_MAP,
    COMMENTARY_CATEGORIES,
    COMMENTARY_MESSAGES,
    CombatActor,
    HEALTH_CHECK_INTERVAL,
    HEALTH_WARNING_CHANCE,
    LOW_HEALTH_THRESHOLD,
    MAX_COMMENTARY_MESSAGES,
    MEDIUM_HEALTH_THRESHOLD,
    STRATEGIC_ADVICE_CHANCE,
    TURN_THRESHOLD,
} from '@app/constants/combat-commentary.constants';
import { CommentaryMessageType } from '@app/enums/combat-commentary.enum';
import { CommentaryMessage } from '@app/interfaces/combat';
import { CombatSocketService } from '@app/services/combat-socket/combat-socket.service';
import { CombatStateService } from '@app/services/combat-state/combat-state.service';
import { CombatActionCompletedEventDto, CombatCompletedEventDto } from '@common/dtos/combat-event.dto';
import { Subject, takeUntil } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class CombatCommentaryService implements OnDestroy {
    readonly messages = signal<CommentaryMessage[]>([]);

    readonly playerHealth = computed(() => {
        const player = this.combatStateService.attacker();
        const playerId = this.combatStateService.playerId();

        if (!player || !playerId) return 1;

        if (player.id === playerId) {
            return player.health / player.maxHealth;
        } else {
            const defender = this.combatStateService.defender();
            return defender ? defender.health / defender.maxHealth : 1;
        }
    });

    readonly opponentHealth = computed(() => {
        const player = this.combatStateService.attacker();
        const playerId = this.combatStateService.playerId();

        if (!player || !playerId) return 1;

        if (player.id !== playerId) {
            return player.health / player.maxHealth;
        } else {
            const defender = this.combatStateService.defender();
            return defender ? defender.health / defender.maxHealth : 1;
        }
    });

    private messageIdCounter = 0;
    private readonly destroy$ = new Subject<void>();
    private healthCheckInterval: number | null = null;
    private turnChangeCount = 0;

    constructor(
        private readonly combatSocketService: CombatSocketService,
        private readonly combatStateService: CombatStateService,
    ) {
        this.initializeSubscriptions();
    }

    clearMessages(): void {
        this.messages.set([]);
        this.messageIdCounter = 0;
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();

        if (this.healthCheckInterval) {
            window.clearInterval(this.healthCheckInterval);
            this.healthCheckInterval = null;
        }
    }

    private addMessage(type: CommentaryMessageType): void {
        const category = COMMENTARY_CATEGORIES[type];
        const text = COMMENTARY_MESSAGES[type];

        const newMessage: CommentaryMessage = {
            id: this.messageIdCounter++,
            type,
            category,
            text,
            timestamp: new Date(),
        };

        this.messages.update((messages) => {
            const updatedMessages = [...messages, newMessage];

            if (updatedMessages.length > MAX_COMMENTARY_MESSAGES) {
                return updatedMessages.slice(updatedMessages.length - MAX_COMMENTARY_MESSAGES);
            }

            return updatedMessages;
        });
    }

    private initializeSubscriptions(): void {
        this.subscribeToInitialization();
        this.subscribeToTurnChanges();
        this.subscribeToActionCompletions();
        this.subscribeToCompletion();
    }

    private subscribeToInitialization(): void {
        this.combatSocketService
            .onCombatInitialized()
            .pipe(takeUntil(this.destroy$))
            .subscribe(() => {
                this.turnChangeCount = 0;
                this.clearMessages();
                this.addMessage(CommentaryMessageType.CombatStart);
                this.startHealthCheck();
            });
    }

    private subscribeToTurnChanges(): void {
        this.combatSocketService
            .onCombatTurn()
            .pipe(takeUntil(this.destroy$))
            .subscribe(() => {
                this.turnChangeCount++;
                const isPlayerTurn = this.combatStateService.isPlayerTurn();

                if (isPlayerTurn) {
                    this.determinePlayerTurnMessage();
                } else {
                    this.determineOpponentTurnMessage();
                }
            });
    }

    private determinePlayerTurnMessage(): void {
        if (this.playerHealth() < LOW_HEALTH_THRESHOLD) {
            this.addMessage(CommentaryMessageType.PlayerLowHealth);
        } else if (this.opponentHealth() < LOW_HEALTH_THRESHOLD) {
            this.addMessage(CommentaryMessageType.OpponentLowHealth);
        } else if (this.turnChangeCount > TURN_THRESHOLD && Math.random() < STRATEGIC_ADVICE_CHANCE) {
            this.provideStrategicAdvice(true);
        } else {
            this.addMessage(CommentaryMessageType.PlayerTurnStart);
        }
    }

    private determineOpponentTurnMessage(): void {
        this.addMessage(CommentaryMessageType.OpponentTurnStart);
    }

    private subscribeToActionCompletions(): void {
        this.combatSocketService
            .onCombatActionCompleted()
            .pipe(takeUntil(this.destroy$))
            .subscribe((data) => {
                const messageType = this.getActionCompletedMessageType(data as CombatActionCompletedEventDto);

                if (messageType) {
                    this.addMessage(messageType);
                }
            });
    }

    private subscribeToCompletion(): void {
        this.combatSocketService
            .onCombatCompleted()
            .pipe(takeUntil(this.destroy$))
            .subscribe((data) => {
                const messageType = this.getCombatCompletedMessageType(data as CombatCompletedEventDto);

                this.addMessage(messageType);

                if (this.healthCheckInterval) {
                    window.clearInterval(this.healthCheckInterval);
                    this.healthCheckInterval = null;
                }
            });
    }

    private startHealthCheck(): void {
        if (this.healthCheckInterval) {
            window.clearInterval(this.healthCheckInterval);
        }

        this.healthCheckInterval = window.setInterval(() => {
            this.checkHealthStatus();
        }, HEALTH_CHECK_INTERVAL);
    }

    private checkHealthStatus(): void {
        if (!this.combatStateService.inCombat()) {
            if (this.healthCheckInterval) {
                window.clearInterval(this.healthCheckInterval);
                this.healthCheckInterval = null;
            }
            return;
        }

        const isPlayerTurn = this.combatStateService.isPlayerTurn();

        if (isPlayerTurn && Math.random() < HEALTH_WARNING_CHANCE) {
            if (this.playerHealth() < LOW_HEALTH_THRESHOLD) {
                this.addMessage(CommentaryMessageType.PlayerLowHealth);
            } else if (this.opponentHealth() < LOW_HEALTH_THRESHOLD) {
                this.addMessage(CommentaryMessageType.OpponentLowHealth);
            }
        }
    }

    private provideStrategicAdvice(isPlayerTurn: boolean): void {
        if (!isPlayerTurn) return;

        const playerHealth = this.playerHealth();
        const opponentHealth = this.opponentHealth();

        if (playerHealth < MEDIUM_HEALTH_THRESHOLD && this.combatStateService.canEvadeSignal()) {
            this.addMessage(CommentaryMessageType.StrategicEvade);
        } else if (opponentHealth < MEDIUM_HEALTH_THRESHOLD) {
            this.addMessage(CommentaryMessageType.StrategicAttack);
        } else if (Math.abs(playerHealth - opponentHealth) < CLOSE_HEALTH_DIFFERENCE) {
            this.addMessage(CommentaryMessageType.CriticalMoment);
        } else {
            this.addMessage(CommentaryMessageType.PlayerTurnStart);
        }
    }

    private getActionCompletedMessageType(data: CombatActionCompletedEventDto): CommentaryMessageType | null {
        const isPlayerAction = data.actionType && this.combatStateService.playerId() === data.attackerId;

        const action = data.actionTaken;
        const actor = isPlayerAction ? CombatActor.Player : CombatActor.Opponent;
        const result = String(data.isSuccessful);

        return ACTION_MESSAGE_MAP[action][actor][result] || null;
    }

    private getCombatCompletedMessageType(data: CombatCompletedEventDto): CommentaryMessageType {
        const playerId = this.combatStateService.playerId();
        const isWinner = playerId === data.winnerId;

        const messageTypeFunction = COMBAT_END_MESSAGE_MAP[data.endReason];
        if (messageTypeFunction) {
            return messageTypeFunction(isWinner);
        }

        return CommentaryMessageType.CombatTimeout;
    }
}

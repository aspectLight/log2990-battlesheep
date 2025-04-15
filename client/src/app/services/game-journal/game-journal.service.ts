import { inject, Injectable, OnDestroy } from '@angular/core';
import { UNKNOWN_PLAYER_NAME } from '@app/constants/chat.constants';
import { ITEM_LABELS } from '@app/constants/game-board-editor.constants';
import { COMBAT_COMPLETION_DELAY, GAME_END_DELAY, JOURNAL_MESSAGES } from '@app/constants/journal-messages.constants';
import { JournalEventType } from '@app/enums/journal.enum';
import { JournalEntry } from '@app/interfaces/communication/journal.interface';
import { DebugModeSocketService } from '@app/services/debug-mode-socket/debug-mode-socket.service';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { GameStateSocketService } from '@app/services/game-state-socket/game-state-socket.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { JournalMessageHandlersService } from '@app/services/journal-message-handler/journal-message-handlers.service';
import { PlayerSocketService } from '@app/services/player-socket/player-socket.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { EventPayloadMap } from '@common/dtos';
import { WorldGridEvent } from '@common/dtos/board-event.dto';
import { CombatAction, CombatSocketEvent } from '@common/dtos/combat-event.dto';
import { GameSocketEvent } from '@common/dtos/game-event.dto';
import { PlayerInventoryChoiceRequestDto, PlayerSocketEvent } from '@common/dtos/player-event.dto';
import { WaitingRoomEvent } from '@common/dtos/room-event.dto';
import { ItemType } from '@common/enums/item.enum';
import { DoorState } from '@common/enums/tile.enum';
import { BehaviorSubject, Observable } from 'rxjs';
import { v4 as uuidv4 } from 'uuid';

@Injectable({
    providedIn: 'root',
})
export class GameJournalService implements OnDestroy {
    private readonly entries = new BehaviorSubject<JournalEntry[]>([]);

    private readonly socketClient = inject(SocketClientService);
    private readonly debugModeSocket = inject(DebugModeSocketService);
    private readonly gamePlayerService = inject(GamePlayerService);
    private readonly gameState = inject(GameStateService);
    private readonly messageHandlers = inject(JournalMessageHandlersService);
    private readonly gameStateSocket = inject(GameStateSocketService);
    private readonly playerSocketService = inject(PlayerSocketService);

    constructor() {
        this.setupSocketListeners();
    }

    ngOnDestroy(): void {
        this.entries.complete();
    }

    getEntries(): Observable<JournalEntry[]> {
        return this.entries.asObservable();
    }

    addEntry(type: JournalEventType, message: string): void {
        const currentEntries = this.entries.value;
        const newEntry: JournalEntry = {
            id: uuidv4(),
            timestamp: new Date(),
            type,
            message,
        };
        this.entries.next([...currentEntries, newEntry]);
    }

    clear(): void {
        this.entries.next([]);
    }

    getPlayerNameById(playerId: string): string {
        if (!this.hasValidPlayerId(playerId)) {
            return UNKNOWN_PLAYER_NAME;
        }

        const players = this.gamePlayerService.players();
        const player = players.find((p) => p.id === playerId);
        return player?.name ?? UNKNOWN_PLAYER_NAME;
    }

    private hasValidPlayerId(playerId: string | undefined): playerId is string {
        return playerId !== undefined && playerId !== null && playerId !== '';
    }

    private getMyPlayerIdOrDefault(): string {
        const playerId = this.gameState.myPlayerId();
        return playerId ?? '';
    }

    private getAdminIdOrDefault(): string {
        const adminId = this.gameState.adminId();
        return adminId ?? '';
    }

    private setupSocketListeners(): void {
        this.setupGameEndedListener();
        this.setupCurrentPlayerChangedListener();
        this.setupCombatInitializedListener();
        this.setupCombatTurnListener();
        this.setupCombatActionCompletedListener();
        this.setupCombatCompletedListener();
        this.setupGridUpdatedListener();
        this.setupDebugModeChangedListener();
        this.setupPlayerLeftListener();
        this.setupPlayerKickedListener();
        this.setupItemPickupListener();
        this.setupInventoryFullListener();
        this.setupPlayerAbandonmentListener();
    }

    private setupGameEndedListener(): void {
        this.socketClient.on(GameSocketEvent.GameEnded, (data: EventPayloadMap[typeof GameSocketEvent.GameEnded]) => {
            setTimeout(() => {
                const message = this.messageHandlers.getGameEndMessage(
                    this.getMyPlayerIdOrDefault(),
                    data.winnerId,
                    this.gamePlayerService.players(),
                    this.getPlayerNameById.bind(this),
                );
                this.addEntry(JournalEventType.GameEnd, message);
            }, GAME_END_DELAY);
        });
    }

    private setupCurrentPlayerChangedListener(): void {
        this.gameStateSocket.onCurrentPlayerChanged().subscribe((data) => {
            const message = this.messageHandlers.getTurnChangeMessage(
                this.getMyPlayerIdOrDefault(),
                data.playerId,
                this.getPlayerNameById.bind(this),
            );
            this.addEntry(JournalEventType.NewTurn, message);
        });
    }

    private setupCombatInitializedListener(): void {
        this.socketClient.on(CombatSocketEvent.Initialized, (data: EventPayloadMap[typeof CombatSocketEvent.Initialized]) => {
            const message = this.messageHandlers.getCombatStartMessage(this.getMyPlayerIdOrDefault(), data, this.getPlayerNameById.bind(this));
            this.addEntry(JournalEventType.FightStart, message);
        });
    }

    private setupCombatTurnListener(): void {
        this.socketClient.on(CombatSocketEvent.Turn, (data: EventPayloadMap[typeof CombatSocketEvent.Turn]) => {
            const messageHandler = this.messageHandlers.getCombatTurnHandler(this.getMyPlayerIdOrDefault(), data, this.getPlayerNameById.bind(this));
            const turnType = this.isPlayerInvolvedInCombat(data.attackerId, data.defenderId) ? JournalEventType.NewTurn : JournalEventType.FightStart;
            const message = messageHandler();
            this.addEntry(turnType, message);
        });
    }

    private setupCombatActionCompletedListener(): void {
        this.socketClient.on(CombatSocketEvent.ActionCompleted, (data: EventPayloadMap[typeof CombatSocketEvent.ActionCompleted]) => {
            if (this.isPlayerInvolvedInCombat(data.attackerId, data.defenderId)) {
                const message = this.messageHandlers.getCombatActionMessage(this.getMyPlayerIdOrDefault(), data, this.getPlayerNameById.bind(this));
                const eventType = data.actionTaken === CombatAction.Attack ? JournalEventType.AttackResult : JournalEventType.EvasionAttempt;
                this.addEntry(eventType, message);
            }
        });
    }

    private setupCombatCompletedListener(): void {
        this.socketClient.on(CombatSocketEvent.Completed, (data: EventPayloadMap[typeof CombatSocketEvent.Completed]) => {
            setTimeout(() => {
                const message = this.messageHandlers.getCombatEndMessage(this.getMyPlayerIdOrDefault(), data, this.getPlayerNameById.bind(this));
                this.addEntry(JournalEventType.FightEnd, message);
            }, COMBAT_COMPLETION_DELAY);
        });
    }

    private setupGridUpdatedListener(): void {
        this.socketClient.on(WorldGridEvent.GridUpdated, (data: EventPayloadMap[typeof WorldGridEvent.GridUpdated]) => {
            if (data.targetElement.doorState) {
                const message = this.messageHandlers.getDoorStateChangeMessage(
                    this.getMyPlayerIdOrDefault(),
                    data,
                    this.getPlayerNameById.bind(this),
                );
                if (message) {
                    const eventType = data.targetElement.doorState === DoorState.Open ? JournalEventType.DoorOpened : JournalEventType.DoorClosed;
                    this.addEntry(eventType, message);
                }
            }
        });
    }

    private setupDebugModeChangedListener(): void {
        this.debugModeSocket.onDebugModeChanged().subscribe((event) => {
            const message = this.messageHandlers.getDebugModeChangeMessage(
                this.getMyPlayerIdOrDefault(),
                this.getAdminIdOrDefault(),
                event.debugModeEnabled,
            );
            const eventType = event.debugModeEnabled ? JournalEventType.DebugModeOn : JournalEventType.DebugModeOff;
            this.addEntry(eventType, message);
        });
    }

    private setupPlayerLeftListener(): void {
        this.socketClient.on(WaitingRoomEvent.PlayerLeftNotification, (data: EventPayloadMap[typeof WaitingRoomEvent.PlayerLeftNotification]) => {
            this.addEntry(JournalEventType.PlayerQuit, JOURNAL_MESSAGES.player.left(this.getPlayerNameById(data.playerId)));
        });
    }

    private setupPlayerKickedListener(): void {
        this.socketClient.on(WaitingRoomEvent.PlayerKickedNotification, (data: EventPayloadMap[typeof WaitingRoomEvent.PlayerKickedNotification]) => {
            this.addEntry(JournalEventType.PlayerQuit, JOURNAL_MESSAGES.player.kicked(this.getPlayerNameById(data.playerId)));
        });
    }

    private setupItemPickupListener(): void {
        this.playerSocketService.onItemPickup().subscribe((event) => {
            const isCurrentPlayer = event.playerId === this.getMyPlayerIdOrDefault();
            const itemName = this.getItemDisplayName(event.itemType);

            if (isCurrentPlayer) {
                this.addEntry(JournalEventType.ItemPickup, JOURNAL_MESSAGES.items.youPickedUp(itemName));
            } else {
                const playerName = this.getPlayerNameById(event.playerId);
                this.addEntry(JournalEventType.ItemPickup, JOURNAL_MESSAGES.items.playerPickedUp(playerName, itemName));
            }
        });
    }

    private setupInventoryFullListener(): void {
        this.socketClient.on(PlayerSocketEvent.InventoryFull, (data: EventPayloadMap[typeof PlayerSocketEvent.InventoryFull]) => {
            if (data.playerId === this.getMyPlayerIdOrDefault()) {
                const itemName = this.getItemDisplayName(data.newItemType);
                this.addEntry(JournalEventType.InventoryFull, JOURNAL_MESSAGES.items.inventoryFull(itemName));
            }
        });

        this.socketClient.on(PlayerSocketEvent.InventoryChoice, (data: PlayerInventoryChoiceRequestDto) => {
            if (data.playerId === this.getMyPlayerIdOrDefault()) {
                this.addEntry(JournalEventType.ItemSwapped, JOURNAL_MESSAGES.items.itemSwapped);
            }
        });
    }

    private setupPlayerAbandonmentListener(): void {
        this.playerSocketService.onPlayerAbandonmentUpdated().subscribe((event) => {
            if (event.playerId !== this.getMyPlayerIdOrDefault() && event.hasAbandoned) {
                this.addEntry(JournalEventType.PlayerQuit, JOURNAL_MESSAGES.player.abandoned(this.getPlayerNameById(event.playerId)));
            }
        });
    }

    private getItemDisplayName(itemType: ItemType): string {
        return ITEM_LABELS[itemType].toLowerCase();
    }

    private isPlayerInvolvedInCombat(attackerId: string, defenderId: string): boolean {
        const currentPlayerId = this.getMyPlayerIdOrDefault();
        return currentPlayerId === attackerId || currentPlayerId === defenderId;
    }
}

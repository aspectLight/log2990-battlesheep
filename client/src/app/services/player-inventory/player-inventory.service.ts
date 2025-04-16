import { DestroyRef, Injectable, OnDestroy, WritableSignal, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AUTO_SELECTION_NOTIFICATION_TIMEOUT } from '@app/constants/inventory.constants';
import { InventoryItem } from '@app/interfaces/game/item.interface';
import { CombatSocketService } from '@app/services/combat-socket/combat-socket.service';
import { GameStateSocketService } from '@app/services/game-state-socket/game-state-socket.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { PlayerSocketService } from '@app/services/player-socket/player-socket.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { GridCoordinateDto } from '@common/dtos/board-event.dto';
import { ItemType } from '@common/enums/item.enum';
import { Subject, takeUntil } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class PlayerInventoryService implements OnDestroy {
    readonly items: WritableSignal<InventoryItem[]> = signal<InventoryItem[]>([]);
    readonly isChoiceModalVisible = signal<boolean>(false);
    readonly newItem = signal<ItemType | null>(null);
    readonly itemPosition = signal<GridCoordinateDto | null>(null);
    readonly autoSelectionMade = signal<ItemType | null>(null);

    private socketId: string | null = null;
    private readonly destroy$ = new Subject<void>();
    private readonly destroyRef = inject(DestroyRef);
    private readonly playerSocketService = inject(PlayerSocketService);
    private readonly gameStateService = inject(GameStateService);
    private readonly socketClientService = inject(SocketClientService);
    private readonly gameStateSocketService = inject(GameStateSocketService);
    private readonly combatSocketService = inject(CombatSocketService);

    constructor() {
        this.setupSocketListeners();
        this.setupSocketConnection();
        this.setupTurnChangeListener();
    }

    makeInventoryChoice(itemToDiscard: ItemType, position: GridCoordinateDto): void {
        const channelId = this.gameStateService.sessionId();
        if (this.socketId && channelId) {
            this.playerSocketService
                .makeInventoryChoice(channelId, this.socketId, itemToDiscard, position)
                .pipe(takeUntilDestroyed(this.destroyRef))
                .subscribe((response) => {
                    if (response.success) {
                        this.items.set(response.updatedItems.map((type) => ({ type })));
                        this.closeChoiceModal();
                    }
                });
        }
    }

    rejectNewItem(position: GridCoordinateDto): void {
        const itemToReject = this.newItem();
        const channelId = this.gameStateService.sessionId();

        if (this.socketId && itemToReject && channelId) {
            this.playerSocketService
                .makeInventoryChoice(channelId, this.socketId, itemToReject, position)
                .pipe(takeUntilDestroyed(this.destroyRef))
                .subscribe({
                    next: () => this.closeChoiceModal(),
                });
        }
    }

    clear(): void {
        this.items.set([]);
    }

    showChoiceModal(itemType: ItemType, position: GridCoordinateDto): void {
        this.newItem.set(itemType);
        this.itemPosition.set(position);
        this.isChoiceModalVisible.set(true);
        this.autoSelectionMade.set(null);
    }

    closeChoiceModal(): void {
        this.isChoiceModalVisible.set(false);
        this.newItem.set(null);
        this.itemPosition.set(null);
        this.autoSelectionMade.set(null);
    }

    getInventoryItemTypes(): ItemType[] {
        return this.items().map((item) => item.type);
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    private makeAutomaticChoice(): void {
        if (!this.validateAutomaticChoiceData()) return;

        const newItemType = this.newItem();
        const position = this.itemPosition();

        if (newItemType && position) {
            this.markItemAsAutoSelected(newItemType);
            this.sendAutomaticInventoryChoice(newItemType, position);
        }
    }

    private validateAutomaticChoiceData(): boolean {
        const position = this.itemPosition();
        const newItemType = this.newItem();
        return !!position && !!newItemType;
    }

    private markItemAsAutoSelected(itemType: ItemType): void {
        this.autoSelectionMade.set(itemType);
    }

    private sendAutomaticInventoryChoice(itemToDiscard: ItemType, position: GridCoordinateDto): void {
        const channelId = this.gameStateService.sessionId();
        if (!this.socketId || !channelId) return;

        this.playerSocketService
            .makeInventoryChoice(channelId, this.socketId, itemToDiscard, position)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((response) => {
                if (response.success) {
                    this.handleSuccessfulAutomaticChoice(response.updatedItems);
                }
            });
    }

    private handleSuccessfulAutomaticChoice(updatedItems: ItemType[]): void {
        this.items.set(updatedItems.map((type) => ({ type })));
        setTimeout(() => this.closeChoiceModal(), AUTO_SELECTION_NOTIFICATION_TIMEOUT);
    }

    private addItems(itemTypes: ItemType[]): void {
        this.items.update((items) => [...items, ...itemTypes.map((type) => ({ type }))]);
    }

    private setupSocketListeners(): void {
        this.setupPlayerIdSubscription();
        this.setupItemPickupSubscription();
        this.setupInventoryFullSubscription();
        this.setupCombatCompletedListener();
    }

    private setupTurnChangeListener(): void {
        this.gameStateSocketService
            .onCurrentPlayerChanged()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((event) => {
                if (this.isChoiceModalVisible() && this.gameStateService.myPlayerId() !== event.playerId) {
                    this.makeAutomaticChoice();
                }
            });
    }

    private setupSocketConnection(): void {
        this.socketClientService
            .getSocketId$(this.destroy$)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((socketId) => {
                this.socketId = socketId;
            });
    }

    private setupPlayerIdSubscription(): void {
        this.socketClientService
            .getSocketId$()
            .pipe(takeUntil(this.destroy$))
            .subscribe((id) => {
                this.socketId = id;
            });
    }

    private setupItemPickupSubscription(): void {
        this.playerSocketService
            .onItemPickup()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((event) => {
                if (event && event.playerId === this.gameStateService.myPlayerId()) {
                    this.addItems([event.itemType]);
                }
            });
    }

    private setupInventoryFullSubscription(): void {
        this.playerSocketService
            .onInventoryFull()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((event) => {
                if (event && event.playerId === this.gameStateService.myPlayerId()) {
                    this.showChoiceModal(event.newItemType, event.position);
                }
            });
    }

    private setupCombatCompletedListener(): void {
        this.combatSocketService
            .onCombatCompleted()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((event) => {
                if (!event) return;

                const myPlayerId = this.gameStateService.myPlayerId();
                if (event.loserId === myPlayerId) {
                    this.clear();
                }
            });
    }
}

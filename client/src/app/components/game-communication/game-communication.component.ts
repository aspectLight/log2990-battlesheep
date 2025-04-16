import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, OnDestroy, OnInit, ViewChild, computed, effect, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ChatRoomComponent } from '@app/components/chat-room/chat-room.component';
import { GameJournalComponent } from '@app/components/game-journal/game-journal.component';
import { CommunicationTab } from '@app/enums/journal.enum';
import { JournalEntry } from '@app/interfaces/communication/journal.interface';
import { ChatPlayerContextService } from '@app/services/chat-player-context/chat-player-context.service';
import { ChatRoomService } from '@app/services/chat-room/chat-room.service';
import { GameJournalService } from '@app/services/game-journal/game-journal.service';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-game-communication',
    templateUrl: './game-communication.component.html',
    styleUrls: ['./game-communication.component.scss'],
    imports: [CommonModule, ChatRoomComponent, GameJournalComponent, MatIconModule],
})
export class GameCommunicationComponent implements OnInit, OnDestroy, AfterViewInit {
    @ViewChild(ChatRoomComponent) private readonly chatComponent!: ChatRoomComponent;
    @ViewChild(GameJournalComponent) private readonly journalComponent!: GameJournalComponent;

    readonly tabs = CommunicationTab;
    readonly currentPlayerName = computed(() => {
        const playerId = this.chatPlayerContext.getCurrentPlayerId();
        return playerId ? this.chatPlayerContext.getPlayerName(playerId) : '';
    });

    unreadChatMessages = signal<number>(0);
    unreadJournalEntries = signal<number>(0);

    private readonly activeTab = signal<CommunicationTab>(CommunicationTab.Chat);
    private lastSeenChatCount = 0;
    private lastSeenJournalCount = 0;
    private readonly destroy$ = new Subject<void>();

    private readonly chatService = inject(ChatRoomService);
    private readonly journalService = inject(GameJournalService);
    private readonly chatPlayerContext = inject(ChatPlayerContextService);

    constructor() {
        effect(() => {
            this.updateChatUnreadCount(this.chatService.messages().length);
        });
    }

    ngOnInit(): void {
        this.setupJournalEntriesListener();
    }

    ngAfterViewInit(): void {
        this.journalService.clear();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    setActiveTab(tab: CommunicationTab): void {
        this.activeTab.set(tab);

        if (tab === CommunicationTab.Chat) {
            this.resetUnreadChatMessages();
            setTimeout(() => {
                if (this.chatComponent) {
                    this.chatComponent.scrollToBottom();
                }
            });
        } else {
            this.resetUnreadJournalEntries();
            setTimeout(() => {
                if (this.journalComponent) {
                    this.journalComponent.scrollToBottom();
                }
            });
        }
    }

    isActiveTab(tab: CommunicationTab): boolean {
        return this.activeTab() === tab;
    }

    private updateChatUnreadCount(currentCount: number): void {
        if (currentCount === 0) {
            this.resetUnreadChatMessages();
            this.lastSeenChatCount = 0;
            return;
        }

        if (this.activeTab() !== CommunicationTab.Chat && currentCount > this.lastSeenChatCount) {
            const newCount = currentCount - this.lastSeenChatCount;
            this.unreadChatMessages.update((count) => count + newCount);
        }

        if (this.activeTab() === CommunicationTab.Chat) {
            this.resetUnreadChatMessages();
        }

        this.lastSeenChatCount = currentCount;
    }

    private setupJournalEntriesListener(): void {
        this.journalService
            .getEntries()
            .pipe(takeUntil(this.destroy$))
            .subscribe((entries: JournalEntry[]) => {
                this.processJournalEntries(entries);
            });
    }

    private processJournalEntries(entries: JournalEntry[]): void {
        if (entries.length === 0) {
            this.resetUnreadJournalEntries();
            this.lastSeenJournalCount = 0;
            return;
        }

        if (this.activeTab() !== CommunicationTab.Journal && entries.length > this.lastSeenJournalCount) {
            const newCount = entries.length - this.lastSeenJournalCount;
            this.unreadJournalEntries.update((count) => count + newCount);
        } else if (this.activeTab() === CommunicationTab.Journal) {
            this.resetUnreadJournalEntries();
        }

        this.lastSeenJournalCount = entries.length;
    }

    private resetUnreadChatMessages(): void {
        this.unreadChatMessages.set(0);
    }

    private resetUnreadJournalEntries(): void {
        this.unreadJournalEntries.set(0);
    }
}

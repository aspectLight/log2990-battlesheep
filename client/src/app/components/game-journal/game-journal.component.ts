import { CommonModule } from '@angular/common';
import { AfterViewChecked, AfterViewInit, Component, computed, ElementRef, OnDestroy, OnInit, signal, ViewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { JOURNAL_ENTRY_CLASS_MAP, JOURNAL_ENTRY_ICON_MAP } from '@app/constants/journal-ui.constants';
import { JournalEventType } from '@app/enums/journal.enum';
import { JournalEntry } from '@app/interfaces/communication/journal.interface';
import { GameJournalService } from '@app/services/game-journal/game-journal.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

const GLOBAL_NOTIFICATION_TYPES: JournalEventType[] = [
    JournalEventType.GameEnd,
    JournalEventType.DebugModeOn,
    JournalEventType.DebugModeOff,
    JournalEventType.ItemPickup,
    JournalEventType.InventoryFull,
    JournalEventType.ItemSwapped,
];

@Component({
    selector: 'app-game-journal',
    templateUrl: './game-journal.component.html',
    styleUrls: ['./game-journal.component.scss'],
    imports: [CommonModule, MatIconModule],
})
export class GameJournalComponent implements OnInit, OnDestroy, AfterViewInit, AfterViewChecked {
    @ViewChild('journalEntries') private readonly entriesContainer: ElementRef;

    readonly showOnlyMyMessages = signal(false);
    readonly filteredEntries = computed(() => {
        if (!this.showOnlyMyMessages()) {
            return this.entries();
        }
        return this.entries().filter(this.isRelevantToCurrentPlayer);
    });

    readonly entryIconMap = JOURNAL_ENTRY_ICON_MAP;
    readonly entryClassMap = JOURNAL_ENTRY_CLASS_MAP;

    private readonly entries = signal<JournalEntry[]>([]);

    private readonly destroy$ = new Subject<void>();
    private shouldAutoScroll = true;
    private userHasScrolledUp = false;
    private mutationObserver: MutationObserver;
    private isInitialLoad = true;

    constructor(
        private readonly gameJournalService: GameJournalService,
        private readonly socketClient: SocketClientService,
    ) {}

    ngOnInit(): void {
        this.setupEntriesSubscription();
    }

    ngAfterViewInit(): void {
        this.scrollToBottom();
        this.setupScrollListener();
        this.observeContentChanges();
        this.checkForOverflow();
        this.isInitialLoad = false;
    }

    ngAfterViewChecked(): void {
        if ((this.shouldAutoScroll && !this.userHasScrolledUp) || this.isInitialLoad) {
            this.scrollToBottom();
        }
        this.checkForOverflow();
        if (this.mutationObserver) {
            this.mutationObserver.disconnect();
        }
        this.destroy$.next();
        this.destroy$.complete();
    }

    ngOnDestroy(): void {
        if (this.mutationObserver) {
            this.mutationObserver.disconnect();
        }
        this.destroy$.next();
        this.destroy$.complete();
    }

    toggleMyMessages(): void {
        this.showOnlyMyMessages.update((value) => !value);
        setTimeout(() => {
            if (!this.userHasScrolledUp) {
                this.scrollToBottom();
            }
        });
    }

    getEntryClass(type: JournalEventType): string {
        return this.entryClassMap[type];
    }

    getEntryIcon(type: JournalEventType): string {
        return this.entryIconMap[type];
    }

    formatTimestamp(date: Date): string {
        return new Date(date).toLocaleTimeString();
    }

    scrollToBottom(): void {
        if (this.entriesContainer) {
            const element = this.entriesContainer.nativeElement;
            element.scrollTop = element.scrollHeight;
        }
    }

    private readonly isRelevantToCurrentPlayer = (entry: JournalEntry): boolean => {
        if (GLOBAL_NOTIFICATION_TYPES.includes(entry.type)) {
            return true;
        }
        const currentPlayerName = this.gameJournalService.getPlayerNameById(this.socketClient.getSocketId() ?? '');
        return !!currentPlayerName && entry.message.includes(currentPlayerName);
    };

    private setupScrollListener(): void {
        if (this.entriesContainer) {
            const element = this.entriesContainer.nativeElement;
            element.addEventListener('scroll', () => {
                const distanceFromBottom = element.scrollHeight - element.scrollTop - element.clientHeight;
                const isAtBottom = distanceFromBottom <= 1;
                this.shouldAutoScroll = isAtBottom;
                this.userHasScrolledUp = !isAtBottom;
            });
        }
    }

    private observeContentChanges(): void {
        if (this.entriesContainer) {
            const element = this.entriesContainer.nativeElement;
            this.mutationObserver = new MutationObserver(() => {
                if (this.shouldAutoScroll && !this.userHasScrolledUp) {
                    this.scrollToBottom();
                }
            });
            this.mutationObserver.observe(element, {
                childList: true,
                subtree: true,
            });
        }
    }

    private checkForOverflow(): void {
        if (this.entriesContainer) {
            const element = this.entriesContainer.nativeElement;
            const isOverflowing = element.scrollHeight > element.clientHeight;
            element.classList.toggle('overflowing', isOverflowing);
        }
    }

    private setupEntriesSubscription(): void {
        this.gameJournalService
            .getEntries()
            .pipe(takeUntil(this.destroy$))
            .subscribe((entries) => this.handleNewEntries(entries));
    }

    private handleNewEntries(entries: JournalEntry[]): void {
        const hadEntries = this.entries().length > 0;
        this.entries.set(entries);
        if (!hadEntries || (!this.userHasScrolledUp && this.shouldAutoScroll)) {
            setTimeout(() => this.scrollToBottom(), 0);
        }
    }
}

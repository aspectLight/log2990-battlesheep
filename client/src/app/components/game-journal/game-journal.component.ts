import { CommonModule } from '@angular/common';
import { AfterViewChecked, AfterViewInit, Component, computed, ElementRef, inject, OnDestroy, OnInit, signal, ViewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { JOURNAL_ENTRY_CLASS_MAP, JOURNAL_ENTRY_ICON_MAP } from '@app/constants/journal-ui.constants';
import { JournalEventType } from '@app/enums/journal.enum';
import { JournalEntry } from '@app/interfaces/journal.interface';
import { GameJournalService } from '@app/services/game-journal/game-journal.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
    selector: 'app-game-journal',
    templateUrl: './game-journal.component.html',
    styleUrls: ['./game-journal.component.scss'],
    imports: [CommonModule, MatIconModule],
})
export class GameJournalComponent implements OnInit, OnDestroy, AfterViewInit, AfterViewChecked {
    @ViewChild('journalEntries') private readonly entriesContainer: ElementRef;

    entries = signal<JournalEntry[]>([]);
    showOnlyMyMessages = signal(false);

    filteredEntries = computed(() => {
        if (!this.showOnlyMyMessages()) {
            return this.entries();
        }

        return this.entries().filter(this.isRelevantToCurrentPlayer);
    });

    readonly entryIconMap = JOURNAL_ENTRY_ICON_MAP;
    readonly entryClassMap = JOURNAL_ENTRY_CLASS_MAP;

    private readonly destroy$ = new Subject<void>();
    private readonly gameJournalService = inject(GameJournalService);
    private readonly socketClient = inject(SocketClientService);
    private shouldAutoScroll = true;
    private userHasScrolledUp = false;
    private mutationObserver: MutationObserver;
    private isInitialLoad = true;

    ngOnInit(): void {
        this.gameJournalService
            .getEntries()
            .pipe(takeUntil(this.destroy$))
            .subscribe((entries) => {
                const hadEntries = this.entries().length > 0;
                this.entries.set(entries);

                if (!hadEntries || (!this.userHasScrolledUp && this.shouldAutoScroll)) {
                    setTimeout(() => this.scrollToBottom(), 0);
                }
            });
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
    }

    ngOnDestroy(): void {
        if (this.mutationObserver) {
            this.mutationObserver.disconnect();
        }
        this.gameJournalService.clear();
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

    private setupScrollListener(): void {
        if (this.entriesContainer) {
            this.entriesContainer.nativeElement.addEventListener('scroll', () => {
                const element = this.entriesContainer.nativeElement;
                const distanceFromBottom = element.scrollHeight - element.scrollTop - element.clientHeight;

                const isAtBottom = distanceFromBottom <= 1;

                this.shouldAutoScroll = isAtBottom;

                if (!isAtBottom) {
                    this.userHasScrolledUp = true;
                } else {
                    this.userHasScrolledUp = false;
                }
            });
        }
    }

    private observeContentChanges(): void {
        if (this.entriesContainer) {
            this.mutationObserver = new MutationObserver(() => {
                if (this.shouldAutoScroll && !this.userHasScrolledUp) {
                    this.scrollToBottom();
                }
            });

            this.mutationObserver.observe(this.entriesContainer.nativeElement, {
                childList: true,
                subtree: true,
            });
        }
    }

    private isRelevantToCurrentPlayer(entry: JournalEntry): boolean {
        const globalNotificationTypes = [
            JournalEventType.GameEnd,
            JournalEventType.DebugModeOn,
            JournalEventType.DebugModeOff,
            JournalEventType.ItemPickup,
            JournalEventType.InventoryFull,
            JournalEventType.ItemSwapped,
        ];

        if (globalNotificationTypes.includes(entry.type)) {
            return true;
        }

        const currentPlayerName = this.gameJournalService.getPlayerNameById(this.socketClient.getSocketId() ?? '');

        return entry.message.includes(currentPlayerName);
    }

    private checkForOverflow(): void {
        if (this.entriesContainer) {
            const element = this.entriesContainer.nativeElement;
            const isOverflowing = element.scrollHeight > element.clientHeight;

            if (isOverflowing) {
                element.classList.add('overflowing');
            } else {
                element.classList.remove('overflowing');
            }
        }
    }
}

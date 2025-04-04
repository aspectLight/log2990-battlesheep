import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { JOURNAL_ENTRY_CLASS_MAP, JOURNAL_ENTRY_ICON_MAP } from '@app/constants/journal-ui.constants';
import { JournalEventType } from '@app/enums/journal.enum';
import { JournalEntry } from '@app/interfaces/journal.interface';
import { GameJournalService } from '@app/services/game-journal/game-journal.service';
import { SocketClientService } from '@app/services/socket-client.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
    selector: 'app-game-journal',
    templateUrl: './game-journal.component.html',
    styleUrls: ['./game-journal.component.scss'],
    imports: [CommonModule],
})
export class GameJournalComponent implements OnInit, OnDestroy {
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

    ngOnInit(): void {
        this.gameJournalService
            .getEntries()
            .pipe(takeUntil(this.destroy$))
            .subscribe((entries) => {
                this.entries.set(entries);
            });
    }

    ngOnDestroy(): void {
        this.gameJournalService.clear();
        this.destroy$.next();
        this.destroy$.complete();
    }

    toggleMyMessages(): void {
        this.showOnlyMyMessages.update((value) => !value);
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

    private isRelevantToCurrentPlayer(entry: JournalEntry): boolean {
        const isGlobalNotification = [JournalEventType.GameEnd, JournalEventType.DebugModeOn, JournalEventType.DebugModeOff].includes(entry.type);

        if (isGlobalNotification) {
            return true;
        }

        const currentPlayerName = this.gameJournalService.getPlayerNameById(this.socketClient.getSocketId() ?? '');

        return entry.message.includes(currentPlayerName);
    }
}

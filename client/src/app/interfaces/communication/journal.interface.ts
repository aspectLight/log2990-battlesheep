import { JournalEventType } from '@app/enums/journal.enum';
import { BaseMessageInfo } from '@app/interfaces/core/base.interface';

export interface JournalEntry extends BaseMessageInfo {
    type: JournalEventType;
    message: string;
}

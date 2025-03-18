import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { CHAT_ROOM_TIME_FORMAT_OPTIONS, CHAT_ROOM_TIME_LOCALE } from '@app/constants/chat-room.constants';
import { MOCK_CHAT_MESSAGES } from '@app/constants/chat.constants';
import { ChatMessage } from '@app/interfaces/chat.interface';

@Component({
    selector: 'app-chat-room',
    imports: [CommonModule],
    templateUrl: './chat-room.component.html',
    styleUrls: ['./chat-room.component.scss'],
})
export class ChatRoomComponent {
    readonly messages: readonly ChatMessage[] = MOCK_CHAT_MESSAGES;

    readonly formattedTime = (date: Date): string => {
        return date.toLocaleTimeString(CHAT_ROOM_TIME_LOCALE, CHAT_ROOM_TIME_FORMAT_OPTIONS);
    };
}

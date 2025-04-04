import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChatMessageComponent } from '@app/components/chat-message/chat-message.component';
import { ChatRoomService } from '@app/services/chat-room-service/chat-room.service';

@Component({
    selector: 'app-chat-room',
    imports: [CommonModule, FormsModule, ChatMessageComponent],
    templateUrl: './chat-room.component.html',
    styleUrls: ['./chat-room.component.scss'],
})
export class ChatRoomComponent {
    message: string = '';
    readonly chatService = inject(ChatRoomService);

    readonly messages = this.chatService.messages;

    sendMessage(): void {
        if (this.chatService.sendMessage(this.message)) {
            this.message = '';
        }
    }
}

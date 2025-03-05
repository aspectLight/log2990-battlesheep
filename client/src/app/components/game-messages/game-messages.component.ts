import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';

interface GameMessage {
    id: string;
    content: string;
    timestamp: Date;
    type: string;
}

@Component({
    selector: 'app-game-messages',
    imports: [CommonModule],
    templateUrl: './game-messages.component.html',
    styleUrls: ['./game-messages.component.scss'],
})
export class GameMessagesComponent implements OnChanges {
    @Input() messages: GameMessage[] = [];
    displayMessages: GameMessage[] = [];

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['messages']) {
            this.displayMessages = [...this.messages].reverse();
        }
    }

    getMessageClass(type: string): string {
        return type;
    }

    getFormattedTime(date: Date): string {
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
}

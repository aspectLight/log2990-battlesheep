import { CommonModule } from '@angular/common';
import { AfterViewChecked, AfterViewInit, Component, ElementRef, inject, OnDestroy, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ChatMessageComponent } from '@app/components/chat-message/chat-message.component';
import { ChatRoomService } from '@app/services/chat-room/chat-room.service';

@Component({
    selector: 'app-chat-room',
    imports: [CommonModule, FormsModule, ChatMessageComponent, MatIconModule],
    templateUrl: './chat-room.component.html',
    styleUrls: ['./chat-room.component.scss'],
    standalone: true,
})
export class ChatRoomComponent implements AfterViewChecked, AfterViewInit, OnDestroy {
    @ViewChild('chatMessages') private readonly messagesContainer: ElementRef;

    message: string = '';
    readonly chatService = inject(ChatRoomService);
    readonly messages = this.chatService.messages;

    private shouldAutoScroll = true;
    private mutationObserver: MutationObserver;

    ngAfterViewInit(): void {
        this.scrollToBottom();
        this.setupScrollListener();
        this.observeContentChanges();
        this.checkForOverflow();
    }

    ngAfterViewChecked(): void {
        if (this.shouldAutoScroll) {
            this.scrollToBottom();
        }
        this.checkForOverflow();
    }

    ngOnDestroy(): void {
        if (this.mutationObserver) {
            this.mutationObserver.disconnect();
        }
    }

    sendMessage(): void {
        if (this.chatService.sendMessage(this.message)) {
            this.message = '';
            this.shouldAutoScroll = true;
        }
    }

    scrollToBottom(): void {
        if (this.messagesContainer) {
            const element = this.messagesContainer.nativeElement;
            element.scrollTop = element.scrollHeight;
        }
    }

    private setupScrollListener(): void {
        if (this.messagesContainer) {
            this.messagesContainer.nativeElement.addEventListener('scroll', () => {
                const element = this.messagesContainer.nativeElement;
                const isAtBottom = element.scrollHeight - element.scrollTop - element.clientHeight <= 1;
                this.shouldAutoScroll = isAtBottom;
            });
        }
    }

    private observeContentChanges(): void {
        if (this.messagesContainer) {
            this.mutationObserver = new MutationObserver(() => {
                if (this.shouldAutoScroll) {
                    this.scrollToBottom();
                }
            });

            this.mutationObserver.observe(this.messagesContainer.nativeElement, {
                childList: true,
                subtree: true,
            });
        }
    }

    private checkForOverflow(): void {
        if (this.messagesContainer) {
            const element = this.messagesContainer.nativeElement;
            const isOverflowing = element.scrollHeight > element.clientHeight;

            if (isOverflowing) {
                element.classList.add('overflowing');
            } else {
                element.classList.remove('overflowing');
            }
        }
    }
}

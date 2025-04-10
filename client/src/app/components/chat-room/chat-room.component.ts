import { CommonModule } from '@angular/common';
import { AfterViewChecked, AfterViewInit, Component, computed, ElementRef, inject, OnDestroy, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ChatMessageComponent } from '@app/components/chat-message/chat-message.component';
import { MAX_MESSAGE_LENGTH, MESSAGE_NEAR_LIMIT_THRESHOLD } from '@app/constants/chat.constants';
import { ChatRoomService } from '@app/services/chat-room/chat-room.service';

@Component({
    selector: 'app-chat-room',
    imports: [CommonModule, FormsModule, ChatMessageComponent, MatIconModule],
    templateUrl: './chat-room.component.html',
    styleUrls: ['./chat-room.component.scss'],
})
export class ChatRoomComponent implements AfterViewChecked, AfterViewInit, OnDestroy {
    @ViewChild('chatMessages') private readonly messagesContainer: ElementRef;

    message: string = '';
    readonly messages = computed(() => this.chatService.messages());
    readonly maxMessageLength = MAX_MESSAGE_LENGTH;
    readonly messageNearLimitThreshold = MESSAGE_NEAR_LIMIT_THRESHOLD;

    private readonly chatService = inject(ChatRoomService);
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
        const hasContent = this.message.trim().length > 0;
        if (hasContent && this.chatService.sendMessage(this.message)) {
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
            const element = this.messagesContainer.nativeElement;
            element.addEventListener('scroll', () => {
                const isAtBottom = element.scrollHeight - element.scrollTop - element.clientHeight <= 1;
                this.shouldAutoScroll = isAtBottom;
            });
        }
    }

    private observeContentChanges(): void {
        if (this.messagesContainer) {
            const element = this.messagesContainer.nativeElement;
            this.mutationObserver = new MutationObserver(() => {
                if (this.shouldAutoScroll) {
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

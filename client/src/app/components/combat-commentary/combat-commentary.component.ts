import { NgClass } from '@angular/common';
import { AfterViewChecked, AfterViewInit, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import {
    CATEGORY_CLASS_MAP,
    CATEGORY_DISPLAY_NAMES,
    COMMENTARY_CATEGORY_ICON_MAP,
    COMMENTARY_ICON_MAP,
    DANGER_MESSAGE_CLASS,
    DANGER_MESSAGE_TYPES,
    SCROLL_THRESHOLD,
    SUCCESS_MESSAGE_CLASS,
    SUCCESS_MESSAGE_TYPES,
} from '@app/constants/combat-commentary.constants';
import { CommentaryCategory } from '@app/enums/combat.enum';
import { CommentaryMessage } from '@app/interfaces/combat/commentary.interface';
import { CombatCommentaryService } from '@app/services/combat-commentary/combat-commentary.service';

@Component({
    selector: 'app-combat-commentary',
    templateUrl: './combat-commentary.component.html',
    styleUrls: ['./combat-commentary.component.scss'],
    imports: [NgClass],
})
export class CombatCommentaryComponent implements AfterViewInit, AfterViewChecked, OnDestroy {
    @ViewChild('messagesContainer') private readonly messagesContainer: ElementRef;

    readonly messages = this.commentaryService.messages;
    readonly commentaryCategory = CommentaryCategory;
    readonly commentaryIcons = COMMENTARY_ICON_MAP;
    readonly categoryIcons = COMMENTARY_CATEGORY_ICON_MAP;

    private shouldAutoScroll = true;
    private mutationObserver: MutationObserver;
    private isContainerScrolled = false;

    constructor(private readonly commentaryService: CombatCommentaryService) {}

    ngAfterViewInit(): void {
        this.scrollToBottom();
        this.setupScrollListener();
        this.observeContentChanges();
    }

    ngAfterViewChecked(): void {
        if (this.shouldAutoScroll) {
            this.scrollToBottom();
        }
    }

    ngOnDestroy(): void {
        if (this.mutationObserver) {
            this.mutationObserver.disconnect();
        }
    }

    getCategoryDisplayName(category: CommentaryCategory): string {
        return CATEGORY_DISPLAY_NAMES[category];
    }

    getMessageClass(category: CommentaryCategory, message: CommentaryMessage): string {
        if (!message.text) return '';

        const baseClass = CATEGORY_CLASS_MAP[category];

        if (SUCCESS_MESSAGE_TYPES.includes(message.type)) {
            return `${baseClass} ${SUCCESS_MESSAGE_CLASS}`;
        } else if (DANGER_MESSAGE_TYPES.includes(message.type)) {
            return `${baseClass} ${DANGER_MESSAGE_CLASS}`;
        }

        return baseClass;
    }

    getMessageIcon(message: CommentaryMessage): string {
        return this.commentaryIcons[message.type];
    }

    getCategoryIcon(category: CommentaryCategory): string {
        return this.categoryIcons[category];
    }

    formatTimestamp(date: Date): string {
        return new Date(date).toLocaleTimeString();
    }

    trackById(_index: number, message: CommentaryMessage): number {
        return message.id;
    }

    private scrollToBottom(): void {
        if (this.messagesContainer) {
            const element = this.messagesContainer.nativeElement;
            element.scrollTop = element.scrollHeight;
        }
    }

    private setupScrollListener(): void {
        if (!this.messagesContainer) return;

        const element = this.messagesContainer.nativeElement;
        element.addEventListener('scroll', () => this.handleScroll(element));
    }

    private handleScroll(element: HTMLElement): void {
        this.updateAutoScrollStatus(element);
        this.updateScrolledClass(element);
    }

    private updateAutoScrollStatus(element: HTMLElement): void {
        const isAtBottom = element.scrollHeight - element.scrollTop - element.clientHeight <= 1;
        this.shouldAutoScroll = isAtBottom;
    }

    private updateScrolledClass(element: HTMLElement): void {
        const isScrolled = element.scrollTop > SCROLL_THRESHOLD;
        if (this.isContainerScrolled !== isScrolled) {
            this.isContainerScrolled = isScrolled;
            if (isScrolled) {
                element.classList.add('scrolled');
            } else {
                element.classList.remove('scrolled');
            }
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
}

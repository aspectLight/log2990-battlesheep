/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable max-lines */
/* import { provideZoneChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import {
    CATEGORY_CLASS_MAP,
    CATEGORY_DISPLAY_NAMES,
    COMMENTARY_CATEGORY_ICON_MAP,
    COMMENTARY_ICON_MAP,
    DANGER_MESSAGE_CLASS,
    DANGER_MESSAGE_TYPES,
    SUCCESS_MESSAGE_CLASS,
    SUCCESS_MESSAGE_TYPES,
} from '@app/constants/combat-commentary.constants';
import { CommentaryCategory, CommentaryMessageType } from '@app/enums/combat-commentary.enum';
import { CombatCommentaryService } from '@app/services/combat-commentary/combat-commentary.service';
import { CombatCommentaryComponent } from './combat-commentary.component';

// Define constant to avoid magic number
const TEST_MESSAGE_ID = 123;

fdescribe('CombatCommentaryComponent', () => {
    let component: CombatCommentaryComponent;
    let fixture: ComponentFixture<CombatCommentaryComponent>;
    let mockCommentaryService: jasmine.SpyObj<CombatCommentaryService>;
    let mockMessages: any[];

    beforeEach(async () => {
        // Create sample messages with proper typing
        mockMessages = [
            {
                id: 1,
                category: CommentaryCategory.Action,
                type: 'attack' as unknown as CommentaryMessageType,
                text: 'Player attacked monster for 10 damage',
                timestamp: new Date('2023-01-01T12:00:00'),
            },
            {
                id: 2,
                category: CommentaryCategory.CombatStatus,
                type: 'info' as unknown as CommentaryMessageType,
                text: 'New round started',
                timestamp: new Date('2023-01-01T12:01:00'),
            },
            {
                id: 3,
                category: CommentaryCategory.Action,
                type: 'critical' as unknown as CommentaryMessageType,
                text: 'Critical hit! 20 damage',
                timestamp: new Date('2023-01-01T12:02:00'),
            },
        ];

        // Create mock service
        mockCommentaryService = jasmine.createSpyObj('CombatCommentaryService', [], {
            messages: signal(mockMessages),
        });

        await TestBed.configureTestingModule({
            imports: [CombatCommentaryComponent],
            providers: [
                { provide: CombatCommentaryService, useValue: mockCommentaryService },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(CombatCommentaryComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should display messages from the service', () => {
        const messageElements = fixture.debugElement.queryAll(By.css('.commentary-message'));
        expect(messageElements.length).toBe(mockMessages.length);
    });

    it('should format timestamps correctly', () => {
        const timestamp = new Date('2023-01-01T12:00:00');
        const formatted = component.formatTimestamp(timestamp);

        // This depends on user's locale settings, but we can check for basic format
        expect(formatted).toContain(':00:00');
    });

    it('should return the correct category display name', () => {
        const actionName = component.getCategoryDisplayName(CommentaryCategory.Action);
        const combatStatusName = component.getCategoryDisplayName(CommentaryCategory.CombatStatus);

        expect(actionName).toBe(CATEGORY_DISPLAY_NAMES[CommentaryCategory.Action]);
        expect(combatStatusName).toBe(CATEGORY_DISPLAY_NAMES[CommentaryCategory.CombatStatus]);
    });

    it('should return the correct message class for success message types', () => {
        const successMessageType = SUCCESS_MESSAGE_TYPES[0];
        const message = {
            id: 1,
            category: CommentaryCategory.Action,
            type: successMessageType,
            text: 'Test message',
            timestamp: new Date(),
        };

        const className = component.getMessageClass(CommentaryCategory.Action, message as any);

        expect(className).toContain(CATEGORY_CLASS_MAP[CommentaryCategory.Action]);
        expect(className).toContain(SUCCESS_MESSAGE_CLASS);
    });

    it('should return the correct message class for danger message types', () => {
        const dangerMessageType = DANGER_MESSAGE_TYPES[0];
        const message = {
            id: 1,
            category: CommentaryCategory.Action,
            type: dangerMessageType,
            text: 'Test message',
            timestamp: new Date(),
        };

        const className = component.getMessageClass(CommentaryCategory.Action, message as any);

        expect(className).toContain(CATEGORY_CLASS_MAP[CommentaryCategory.Action]);
        expect(className).toContain(DANGER_MESSAGE_CLASS);
    });

    it('should return the base class for neutral message types', () => {
        const neutralMessageType = 'neutral' as unknown as CommentaryMessageType;
        const message = {
            id: 1,
            category: CommentaryCategory.CombatStatus,
            type: neutralMessageType,
            text: 'Test message',
            timestamp: new Date(),
        };

        const className = component.getMessageClass(CommentaryCategory.CombatStatus, message as any);

        expect(className).toBe(CATEGORY_CLASS_MAP[CommentaryCategory.CombatStatus]);
    });

    it('should return empty string for message class when text is empty', () => {
        const message = {
            id: 1,
            category: CommentaryCategory.Action,
            type: 'attack' as unknown as CommentaryMessageType,
            text: '',
            timestamp: new Date(),
        };

        const className = component.getMessageClass(CommentaryCategory.Action, message as any);

        expect(className).toBe('');
    });

    it('should return the correct message icon', () => {
        const message = {
            id: 1,
            category: CommentaryCategory.Action,
            type: 'attack' as unknown as CommentaryMessageType,
            text: 'Test message',
            timestamp: new Date(),
        };

        const icon = component.getMessageIcon(message as any);

        expect(icon).toBe(COMMENTARY_ICON_MAP[message.type]);
    });

    it('should return the correct category icon', () => {
        const icon = component.getCategoryIcon(CommentaryCategory.Action);

        expect(icon).toBe(COMMENTARY_CATEGORY_ICON_MAP[CommentaryCategory.Action]);
    });

    it('should track messages by id', () => {
        const message = {
            id: TEST_MESSAGE_ID,
            category: CommentaryCategory.Action,
            type: 'attack' as unknown as CommentaryMessageType,
            text: 'Test message',
            timestamp: new Date(),
        };

        const trackId = component.trackById(0, message as any);

        expect(trackId).toBe(TEST_MESSAGE_ID);
    });

    it('should initialize scroll behavior in afterViewInit', () => {
        spyOn<any>(component, 'scrollToBottom');
        spyOn<any>(component, 'setupScrollListener');
        spyOn<any>(component, 'observeContentChanges');

        component.ngAfterViewInit();

        expect(component['scrollToBottom']).toHaveBeenCalled();
        expect(component['setupScrollListener']).toHaveBeenCalled();
        expect(component['observeContentChanges']).toHaveBeenCalled();
    });

    it('should auto-scroll when shouldAutoScroll is true', () => {
        spyOn<any>(component, 'scrollToBottom');

        // Set the private property
        component['shouldAutoScroll'] = true;

        component.ngAfterViewChecked();

        expect(component['scrollToBottom']).toHaveBeenCalled();
    });

    it('should not auto-scroll when shouldAutoScroll is false', () => {
        spyOn<any>(component, 'scrollToBottom');

        // Set the private property
        component['shouldAutoScroll'] = false;

        component.ngAfterViewChecked();

        expect(component['scrollToBottom']).not.toHaveBeenCalled();
    });

    it('should disconnect mutation observer on destroy', () => {
        const mockDisconnect = jasmine.createSpy('disconnect');

        // Set the private property
        component['mutationObserver'] = { disconnect: mockDisconnect } as any;

        component.ngOnDestroy();

        expect(mockDisconnect).toHaveBeenCalled();
    });

    it('should render message content correctly', () => {
        const messageElements = fixture.debugElement.queryAll(By.css('.commentary-message'));
        const firstMessage = messageElements[0];

        const categoryLabel = firstMessage.query(By.css('.category-label')).nativeElement.textContent;
        const messageText = firstMessage.query(By.css('.message-text')).nativeElement.textContent;

        expect(categoryLabel).toBe(CATEGORY_DISPLAY_NAMES[mockMessages[0].category as CommentaryCategory]);
        expect(messageText).toBe(mockMessages[0].text);
    });

    it('should render category and message icons correctly', () => {
        const messageElements = fixture.debugElement.queryAll(By.css('.commentary-message'));
        const firstMessage = messageElements[0];

        const categoryIcon = firstMessage.query(By.css('.category-icon-wrapper i'));
        const messageIcon = firstMessage.query(By.css('.message-icon-wrapper i'));

        expect(categoryIcon.nativeElement.className).toBe(COMMENTARY_CATEGORY_ICON_MAP[mockMessages[0].category as CommentaryCategory]);
        expect(messageIcon.nativeElement.className).toBe(COMMENTARY_ICON_MAP[mockMessages[0].type as CommentaryMessageType]);
    });

    it('should show empty state when no messages are available', () => {
        // Update the messages signal to be empty
        (mockCommentaryService.messages as any).set([]);
        fixture.detectChanges();

        const messageElements = fixture.debugElement.queryAll(By.css('.commentary-message'));
        expect(messageElements.length).toBe(0);

        // Check that the message list is not rendered
        const messageList = fixture.debugElement.query(By.css('.combat-messages-list'));
        expect(messageList).toBeNull();
    });
});
*/

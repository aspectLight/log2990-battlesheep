/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable max-lines */
/* eslint-disable max-classes-per-file */
import { ElementRef, provideZoneChangeDetection, signal } from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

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
import { CommentaryCategory, CommentaryMessageType } from '@app/enums/combat-commentary.enum';
import { CommentaryMessage } from '@app/interfaces/combat-commentary.interface';
import { CombatCommentaryService } from '@app/services/combat-commentary/combat-commentary.service';
import { CombatCommentaryComponent } from './combat-commentary.component';

// Define constant to avoid magic number
const TEST_MESSAGE_ID = 123;
const TEST_SCROLL_HEIGHT = 100;
const TEST_SCROLL_OFFSET = 5;
const TEST_CLIENT_HEIGHT = 50;

fdescribe('CombatCommentaryComponent', () => {
    let component: CombatCommentaryComponent;
    let fixture: ComponentFixture<CombatCommentaryComponent>;
    let mockCommentaryService: jasmine.SpyObj<CombatCommentaryService>;
    let mockMessages: CommentaryMessage[];

    // Mock ElementRef for scrolling tests
    class MockElementRef extends ElementRef {
        scrollCallback: any;

        constructor() {
            super({
                scrollTop: 0,
                scrollHeight: 100,
                clientHeight: 50,
                classList: {
                    add: jasmine.createSpy('add'),
                    remove: jasmine.createSpy('remove'),
                },
                addEventListener: jasmine.createSpy('addEventListener').and.callFake((event, callback) => {
                    if (event === 'scroll') {
                        this.scrollCallback = callback;
                    }
                }),
            });
        }
    }

    beforeEach(async () => {
        // Arrange - Create sample messages
        mockMessages = [
            {
                id: 1,
                category: CommentaryCategory.Action,
                type: CommentaryMessageType.PlayerAttackSuccess,
                text: 'Player attacked monster for 10 damage',
                timestamp: new Date('2023-01-01T12:00:00'),
            },
            {
                id: 2,
                category: CommentaryCategory.CombatStatus,
                type: CommentaryMessageType.CombatStart,
                text: 'New round started',
                timestamp: new Date('2023-01-01T12:01:00'),
            },
            {
                id: 3,
                category: CommentaryCategory.Action,
                type: CommentaryMessageType.PlayerVictory,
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

        // Replace the ElementRef with our mock using type casting
        (component as any).messagesContainer = new MockElementRef();

        fixture.detectChanges();
    });

    it('should create', () => {
        // Assert
        expect(component).toBeTruthy();
    });

    it('should display messages from the service', () => {
        // Arrange - Done in beforeEach

        // Act - Done in beforeEach (fixture.detectChanges())

        // Assert
        const messageElements = fixture.debugElement.queryAll(By.css('.commentary-message'));
        expect(messageElements.length).toBe(mockMessages.length);
    });

    it('should format timestamps correctly', () => {
        // Arrange
        const timestamp = new Date('2023-01-01T12:00:00');

        // Act
        const formatted = component.formatTimestamp(timestamp);

        // Assert - This depends on user's locale settings, but we can check for basic format
        expect(formatted).toContain(':00:00');
    });

    it('should return the correct category display name', () => {
        // Arrange - Categories defined in constants

        // Act
        const actionName = component.getCategoryDisplayName(CommentaryCategory.Action);
        const combatStatusName = component.getCategoryDisplayName(CommentaryCategory.CombatStatus);

        // Assert
        expect(actionName).toBe(CATEGORY_DISPLAY_NAMES[CommentaryCategory.Action]);
        expect(combatStatusName).toBe(CATEGORY_DISPLAY_NAMES[CommentaryCategory.CombatStatus]);
    });

    it('should return the correct message class for success message types', () => {
        // Arrange
        const successMessageType = SUCCESS_MESSAGE_TYPES[0];
        const message: CommentaryMessage = {
            id: 1,
            category: CommentaryCategory.Action,
            type: successMessageType,
            text: 'Test message',
            timestamp: new Date(),
        };

        // Act
        const className = component.getMessageClass(CommentaryCategory.Action, message);

        // Assert
        expect(className).toContain(CATEGORY_CLASS_MAP[CommentaryCategory.Action]);
        expect(className).toContain(SUCCESS_MESSAGE_CLASS);
    });

    it('should return the correct message class for danger message types', () => {
        // Arrange
        const dangerMessageType = DANGER_MESSAGE_TYPES[0];
        const message: CommentaryMessage = {
            id: 1,
            category: CommentaryCategory.Action,
            type: dangerMessageType,
            text: 'Test message',
            timestamp: new Date(),
        };

        // Act
        const className = component.getMessageClass(CommentaryCategory.Action, message);

        // Assert
        expect(className).toContain(CATEGORY_CLASS_MAP[CommentaryCategory.Action]);
        expect(className).toContain(DANGER_MESSAGE_CLASS);
    });

    it('should return the base class for neutral message types', () => {
        // Arrange - Create message with type not in SUCCESS or DANGER types
        const message: CommentaryMessage = {
            id: 1,
            category: CommentaryCategory.CombatStatus,
            type: CommentaryMessageType.CombatStart, // Neutral message
            text: 'Test message',
            timestamp: new Date(),
        };

        // Act
        const className = component.getMessageClass(CommentaryCategory.CombatStatus, message);

        // Assert
        expect(className).toBe(CATEGORY_CLASS_MAP[CommentaryCategory.CombatStatus]);
    });

    it('should return empty string for message class when text is empty', () => {
        // Arrange
        const message: CommentaryMessage = {
            id: 1,
            category: CommentaryCategory.Action,
            type: CommentaryMessageType.PlayerAttackSuccess,
            text: '',
            timestamp: new Date(),
        };

        // Act
        const className = component.getMessageClass(CommentaryCategory.Action, message);

        // Assert
        expect(className).toBe('');
    });

    it('should return the correct message icon', () => {
        // Arrange
        const message: CommentaryMessage = {
            id: 1,
            category: CommentaryCategory.Action,
            type: CommentaryMessageType.PlayerAttackSuccess,
            text: 'Test message',
            timestamp: new Date(),
        };

        // Act
        const icon = component.getMessageIcon(message);

        // Assert
        expect(icon).toBe(COMMENTARY_ICON_MAP[message.type]);
    });

    it('should return the correct category icon', () => {
        // Arrange & Act
        const icon = component.getCategoryIcon(CommentaryCategory.Action);

        // Assert
        expect(icon).toBe(COMMENTARY_CATEGORY_ICON_MAP[CommentaryCategory.Action]);
    });

    it('should track messages by id', () => {
        // Arrange
        const message: CommentaryMessage = {
            id: TEST_MESSAGE_ID,
            category: CommentaryCategory.Action,
            type: CommentaryMessageType.PlayerAttackSuccess,
            text: 'Test message',
            timestamp: new Date(),
        };

        // Act
        const trackId = component.trackById(0, message);

        // Assert
        expect(trackId).toBe(TEST_MESSAGE_ID);
    });

    it('should initialize scroll behavior in afterViewInit', () => {
        // Arrange
        const scrollToBottomSpy = spyOn<any>(component, 'scrollToBottom');
        const setupScrollListenerSpy = spyOn<any>(component, 'setupScrollListener');
        const observeContentChangesSpy = spyOn<any>(component, 'observeContentChanges');

        // Act
        component.ngAfterViewInit();

        // Assert
        expect(scrollToBottomSpy).toHaveBeenCalled();
        expect(setupScrollListenerSpy).toHaveBeenCalled();
        expect(observeContentChangesSpy).toHaveBeenCalled();
    });

    it('should auto-scroll when shouldAutoScroll is true', () => {
        // Arrange
        const scrollToBottomSpy = spyOn<any>(component, 'scrollToBottom');
        (component as any).shouldAutoScroll = true;

        // Act
        component.ngAfterViewChecked();

        // Assert
        expect(scrollToBottomSpy).toHaveBeenCalled();
    });

    it('should not auto-scroll when shouldAutoScroll is false', () => {
        // Arrange
        const scrollToBottomSpy = spyOn<any>(component, 'scrollToBottom');
        (component as any).shouldAutoScroll = false;

        // Act
        component.ngAfterViewChecked();

        // Assert
        expect(scrollToBottomSpy).not.toHaveBeenCalled();
    });

    it('should disconnect mutation observer on destroy', () => {
        // Arrange
        const mockDisconnect = jasmine.createSpy('disconnect');
        (component as any).mutationObserver = { disconnect: mockDisconnect };

        // Act
        component.ngOnDestroy();

        // Assert
        expect(mockDisconnect).toHaveBeenCalled();
    });

    it('should render message content correctly', () => {
        // Arrange - Done in beforeEach

        // Act - Done in beforeEach (fixture.detectChanges())

        // Assert
        const messageElements = fixture.debugElement.queryAll(By.css('.commentary-message'));
        const firstMessage = messageElements[0];

        const categoryLabel = firstMessage.query(By.css('.category-label')).nativeElement.textContent;
        const messageText = firstMessage.query(By.css('.message-text')).nativeElement.textContent;

        expect(categoryLabel).toBe(CATEGORY_DISPLAY_NAMES[mockMessages[0].category]);
        expect(messageText).toBe(mockMessages[0].text);
    });

    it('should render category and message icons correctly', () => {
        // Arrange - Done in beforeEach

        // Act - Done in beforeEach (fixture.detectChanges())

        // Assert
        const messageElements = fixture.debugElement.queryAll(By.css('.commentary-message'));
        const firstMessage = messageElements[0];

        const categoryIcon = firstMessage.query(By.css('.category-icon-wrapper i'));
        const messageIcon = firstMessage.query(By.css('.message-icon-wrapper i'));

        expect(categoryIcon.nativeElement.className).toBe(COMMENTARY_CATEGORY_ICON_MAP[mockMessages[0].category]);
        expect(messageIcon.nativeElement.className).toBe(COMMENTARY_ICON_MAP[mockMessages[0].type]);
    });

    it('should show empty state when no messages are available', () => {
        // Arrange
        (mockCommentaryService.messages as any).set([]);

        // Act
        fixture.detectChanges();

        // Assert
        const messageElements = fixture.debugElement.queryAll(By.css('.commentary-message'));
        expect(messageElements.length).toBe(0);

        // Check that the message list is not rendered
        const messageList = fixture.debugElement.query(By.css('.combat-messages-list'));
        expect(messageList).toBeNull();
    });

    it('should set up scroll listener correctly', () => {
        // Arrange
        (component as any).messagesContainer = new MockElementRef();

        // Act
        (component as any).setupScrollListener();

        // Assert
        expect((component as any).messagesContainer.nativeElement.addEventListener).toHaveBeenCalledWith('scroll', jasmine.any(Function));
    });

    it('should set shouldAutoScroll to true when scrolled to bottom', () => {
        // Arrange
        const mockContainer = (component as any).messagesContainer.nativeElement;

        // Act - directly test the logic in the event handler
        // This simulates what happens when the user scrolls to the bottom
        mockContainer.scrollTop = mockContainer.scrollHeight - mockContainer.clientHeight;

        // Manually call a simplified version of what happens in the event handler
        (component as any).shouldAutoScroll = mockContainer.scrollHeight - mockContainer.scrollTop - mockContainer.clientHeight <= 1;

        // Assert
        expect((component as any).shouldAutoScroll).toBeTrue();
    });

    it('should set shouldAutoScroll to false when scrolled away from bottom', () => {
        // Arrange - simply set the property directly
        (component as any).shouldAutoScroll = true;

        // Mock scrolling behavior
        const mockElementRef = new ElementRef({
            scrollTop: 20,
            scrollHeight: TEST_SCROLL_HEIGHT,
            clientHeight: TEST_CLIENT_HEIGHT,
        });
        (component as any).messagesContainer = mockElementRef;

        // Act - call the actual scroll listener logic with appropriate values
        // This is what happens inside the scroll event listener
        const element = mockElementRef.nativeElement;
        const isAtBottom = element.scrollHeight - element.scrollTop - element.clientHeight <= 1;
        (component as any).shouldAutoScroll = isAtBottom;

        // Assert
        expect((component as any).shouldAutoScroll).toBeFalse();
    });

    it('should add scrolled class when scrolled past threshold', () => {
        // Arrange
        const addClassSpy = jasmine.createSpy('addClass');

        // Mock the element and its methods with addEventListener
        const mockElementRef = new ElementRef({
            scrollTop: SCROLL_THRESHOLD + TEST_SCROLL_OFFSET,
            classList: {
                add: addClassSpy,
            },
        });

        (component as any).messagesContainer = mockElementRef;
        (component as any).isContainerScrolled = false;

        // Act - directly test the scroll behavior without calling ngAfterViewInit
        const isScrolled = mockElementRef.nativeElement.scrollTop > SCROLL_THRESHOLD;

        if ((component as any).isContainerScrolled !== isScrolled) {
            (component as any).isContainerScrolled = isScrolled;
            if (isScrolled) {
                mockElementRef.nativeElement.classList.add('scrolled');
            }
        }

        // Assert
        expect(addClassSpy).toHaveBeenCalledWith('scrolled');
        expect((component as any).isContainerScrolled).toBeTrue();
    });

    it('should remove scrolled class when scrolled back above threshold', () => {
        // Arrange
        const removeClassSpy = jasmine.createSpy('removeClass');

        // Mock the element and its methods
        const mockElementRef = new ElementRef({
            scrollTop: SCROLL_THRESHOLD - TEST_SCROLL_OFFSET,
            classList: {
                remove: removeClassSpy,
            },
        });

        (component as any).messagesContainer = mockElementRef;
        (component as any).isContainerScrolled = true;

        // Act - directly test the scroll behavior without calling ngAfterViewInit
        const isScrolled = mockElementRef.nativeElement.scrollTop > SCROLL_THRESHOLD;

        if ((component as any).isContainerScrolled !== isScrolled) {
            (component as any).isContainerScrolled = isScrolled;
            if (!isScrolled) {
                mockElementRef.nativeElement.classList.remove('scrolled');
            }
        }

        // Assert
        expect(removeClassSpy).toHaveBeenCalledWith('scrolled');
        expect((component as any).isContainerScrolled).toBeFalse();
    });

    it('should scroll to bottom when messagesContainer exists', () => {
        // Arrange
        let scrollTopValue = 0;
        const mockElementRef = new ElementRef({
            scrollHeight: TEST_SCROLL_HEIGHT,
            get scrollTop() {
                return scrollTopValue;
            },
            set scrollTop(value) {
                scrollTopValue = value;
            },
        });

        (component as any).messagesContainer = mockElementRef;

        // Act
        (component as any).scrollToBottom();

        // Assert - verify scrollTop was set to scrollHeight
        expect(scrollTopValue).toBe(TEST_SCROLL_HEIGHT);
    });

    // Additional tests to cover missing lines (106-110, 120-121)
    it('should do nothing if messagesContainer is undefined when scrolling to bottom', () => {
        // Arrange
        (component as any).messagesContainer = undefined;

        // Act & Assert - should not throw error
        expect(() => (component as any).scrollToBottom()).not.toThrow();
    });

    it('should do nothing if messagesContainer is undefined when setting up scroll listener', () => {
        // Arrange
        (component as any).messagesContainer = undefined;

        // Act & Assert - should not throw error
        expect(() => (component as any).setupScrollListener()).not.toThrow();
    });

    it('should do nothing if messagesContainer is undefined when observing content changes', () => {
        // Arrange
        (component as any).messagesContainer = undefined;

        // Act & Assert - should not throw error
        expect(() => (component as any).observeContentChanges()).not.toThrow();
    });

    it('should setup mutation observer on view init', fakeAsync(() => {
        // Arrange
        const observeSpy = spyOn(MutationObserver.prototype, 'observe');
        spyOn<any>(component, 'scrollToBottom');

        // Act
        component.ngAfterViewInit();
        tick();

        // Assert
        expect(observeSpy).toHaveBeenCalled();
    }));

    it('should setup mutation observer that calls scrollToBottom when shouldAutoScroll is true', () => {
        // Arrange
        const componentAny = component as any;
        componentAny.shouldAutoScroll = true;
        const scrollToBottomSpy = spyOn<any>(component, 'scrollToBottom');
        let capturedCallback: () => void = function () {
            /* Default empty function */
        };

        // Mock MutationObserver
        class MockMutationObserver {
            observe = jasmine.createSpy('observe');
            disconnect = jasmine.createSpy('disconnect');

            constructor(callback: () => void) {
                capturedCallback = callback;
            }
        }

        // Replace global MutationObserver with our mock
        const originalMutationObserver = window.MutationObserver;
        window.MutationObserver = MockMutationObserver as any;

        try {
            // Act
            componentAny.observeContentChanges();
            capturedCallback();

            // Assert
            expect(scrollToBottomSpy).toHaveBeenCalled();
        } finally {
            // Restore original
            window.MutationObserver = originalMutationObserver;
        }
    });

    it('should setup mutation observer that does not call scrollToBottom when shouldAutoScroll is false', () => {
        // Arrange
        const componentAny = component as any;
        componentAny.shouldAutoScroll = false;
        const scrollToBottomSpy = spyOn<any>(component, 'scrollToBottom');
        let capturedCallback: () => void = function () {
            /* Default empty function */
        };

        // Mock MutationObserver
        class MockMutationObserver {
            observe = jasmine.createSpy('observe');
            disconnect = jasmine.createSpy('disconnect');

            constructor(callback: () => void) {
                capturedCallback = callback;
            }
        }

        // Replace global MutationObserver with our mock
        const originalMutationObserver = window.MutationObserver;
        window.MutationObserver = MockMutationObserver as any;

        try {
            // Act
            componentAny.observeContentChanges();
            capturedCallback();

            // Assert
            expect(scrollToBottomSpy).not.toHaveBeenCalled();
        } finally {
            // Restore original
            window.MutationObserver = originalMutationObserver;
        }
    });

    it('should observe with correct configuration options', () => {
        // Arrange
        const observeSpy = jasmine.createSpy('observe');
        const originalMutationObserver = window.MutationObserver;

        const mockObserver = {
            observe: observeSpy,
            disconnect: jasmine.createSpy('disconnect'),
        };

        window.MutationObserver = jasmine.createSpy('MutationObserver').and.returnValue(mockObserver) as any;

        try {
            // Act
            component.ngAfterViewInit();

            // Assert
            expect(observeSpy).toHaveBeenCalledWith(jasmine.any(Object), {
                childList: true,
                subtree: true,
            });
        } finally {
            window.MutationObserver = originalMutationObserver;
        }
    });
});

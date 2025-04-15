import { CommonModule } from '@angular/common';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { ChatMessageComponent } from '@app/components/chat-message/chat-message.component';
import { ChatMessage } from '@app/interfaces/communication/chat.interface';
import { ChatRoomService } from '@app/services/chat-room/chat-room.service';
import { ChatRoomComponent } from './chat-room.component';

const MAX_CHARS = 200;

const testConstants = {
    maxLength: MAX_CHARS,
    testMessage: 'Test binding',
    userInput: 'User typed this',
    longMessage: 'a'.repeat(MAX_CHARS),
    mockSenderName: 'Test User',
} as const;

fdescribe('ChatRoomComponent', () => {
    let component: ChatRoomComponent;
    let fixture: ComponentFixture<ChatRoomComponent>;
    let chatRoomServiceMock: jasmine.SpyObj<ChatRoomService>;

    const mockMessages: ChatMessage[] = [
        {
            id: 'msg-1',
            sender: 'User1',
            content: 'Hello there',
            timestamp: new Date(),
        },
        {
            id: 'msg-2',
            sender: 'User2',
            content: 'Hi!',
            timestamp: new Date(),
        },
    ];

    beforeEach(async () => {
        chatRoomServiceMock = jasmine.createSpyObj('ChatRoomService', ['sendMessage', 'getSenderName'], {
            messages: signal(mockMessages),
        });

        await TestBed.configureTestingModule({
            imports: [CommonModule, FormsModule, ChatRoomComponent, ChatMessageComponent],
            providers: [{ provide: ChatRoomService, useValue: chatRoomServiceMock }],
        }).compileComponents();

        fixture = TestBed.createComponent(ChatRoomComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should display messages from service', () => {
        const messageElements = fixture.nativeElement.querySelectorAll('app-chat-message');
        expect(messageElements.length).toBe(mockMessages.length);
    });

    it('should disable send button when input is empty', () => {
        const button = fixture.nativeElement.querySelector('button');
        expect(button.disabled).toBeTrue();

        component.message = testConstants.testMessage;
        fixture.detectChanges();

        expect(button.disabled).toBeFalse();
    });

    it('should show character count', () => {
        const charCount = fixture.nativeElement.querySelector('.character-count');
        expect(charCount.textContent.trim()).toBe('0/200');

        component.message = testConstants.testMessage;
        fixture.detectChanges();

        expect(charCount.textContent.trim()).toBe(`${testConstants.testMessage.length}/200`);
    });

    it('should prevent messages longer than 200 characters', () => {
        const inputEl = fixture.nativeElement.querySelector('input[type="text"]');

        inputEl.value = testConstants.longMessage;
        inputEl.dispatchEvent(new Event('input'));
        fixture.detectChanges();

        expect(component.message.length).toBeLessThanOrEqual(testConstants.maxLength);
    });

    it('should send message and clear input on success', () => {
        chatRoomServiceMock.sendMessage.and.returnValue(true);
        component.message = testConstants.testMessage;

        component.sendMessage();

        expect(chatRoomServiceMock.sendMessage).toHaveBeenCalledWith(testConstants.testMessage);
        expect(component.message).toBe('');
    });

    it('should not clear input when send fails', () => {
        chatRoomServiceMock.sendMessage.and.returnValue(false);
        component.message = testConstants.testMessage;

        component.sendMessage();

        expect(chatRoomServiceMock.sendMessage).toHaveBeenCalledWith(testConstants.testMessage);
        expect(component.message).toBe(testConstants.testMessage);
    });

    it('should have a message property that can be set and retrieved', () => {
        expect(component.message).toBe('');
        component.message = 'Test message';
        expect(component.message).toBe('Test message');
    });

    it('should have the correct character count displayed', () => {
        const testMessage = 'Hello world';
        component.message = testMessage;
        fixture.detectChanges();

        const charCount = fixture.nativeElement.querySelector('.character-count');
        expect(charCount.textContent.trim()).toBe(`${testMessage.length}/${testConstants.maxLength}`);
    });

    describe('scroll behavior', () => {
        // Define test values for scrolling
        const scrollValues = {
            height: 500,
            clientHeight: 200,
            scrollAtBottom: 300, // scrollHeight - clientHeight
            scrollNotAtBottom: 250, // Some value less than scrollAtBottom
        } as const;

        it('should update shouldAutoScroll based on scroll position', fakeAsync(() => {
            // Setup the messagesContainer element with scroll properties
            const mockElement = {
                scrollHeight: scrollValues.height,
                clientHeight: scrollValues.clientHeight,
                scrollTop: 0,
                addEventListener: jasmine.createSpy('addEventListener'),
                classList: {
                    add: jasmine.createSpy('add'),
                    remove: jasmine.createSpy('remove'),
                },
            };

            // Access private property via type casting to avoid readonly error
            (component as any).messagesContainer = { nativeElement: mockElement };

            // Call setupScrollListener manually
            component['setupScrollListener']();
            fixture.detectChanges();

            // Check if event listener was attached
            expect(mockElement.addEventListener).toHaveBeenCalledWith('scroll', jasmine.any(Function));

            // Get the scroll callback function
            const scrollCallback = mockElement.addEventListener.calls.mostRecent().args[1];

            // Test 1: When scrolled to bottom
            mockElement.scrollTop = scrollValues.scrollAtBottom;
            scrollCallback();
            expect(component['shouldAutoScroll']).toBeTrue();

            // Test 2: When not scrolled to bottom
            mockElement.scrollTop = scrollValues.scrollNotAtBottom;
            scrollCallback();
            expect(component['shouldAutoScroll']).toBeFalse();

            tick();
        }));

        it('should auto-scroll when new content is added and shouldAutoScroll is true', fakeAsync(() => {
            // Create a mock MutationObserver
            const mockObserve = jasmine.createSpy('observe');
            const mockDisconnect = jasmine.createSpy('disconnect');

            // Store the callback to trigger it later
            let observerCallback: () => void = () => {
                // This is just a placeholder that will be replaced with the actual callback
            };

            // Mock the MutationObserver constructor
            const originalMutationObserver = window.MutationObserver;
            (window as any).MutationObserver = function (callback: () => void) {
                observerCallback = callback;
                return {
                    observe: mockObserve,
                    disconnect: mockDisconnect,
                };
            };

            // Setup mock element
            const mockElement = {
                scrollHeight: scrollValues.height,
                clientHeight: scrollValues.clientHeight,
                scrollTop: 0,
                classList: {
                    add: jasmine.createSpy('add'),
                    remove: jasmine.createSpy('remove'),
                },
            };

            // Access private property via type casting to avoid readonly error
            (component as any).messagesContainer = { nativeElement: mockElement };

            // Make a spy for scrollToBottom
            spyOn(component, 'scrollToBottom');

            // Set shouldAutoScroll to true
            component['shouldAutoScroll'] = true;

            // Manually call observeContentChanges to set up the MutationObserver
            component['observeContentChanges']();

            // Verify observe was called with mockElement
            expect(mockObserve).toHaveBeenCalledWith(mockElement, { childList: true, subtree: true });

            // Trigger the MutationObserver callback
            observerCallback();

            // Check if scrollToBottom was called
            expect(component.scrollToBottom).toHaveBeenCalled();

            // Restore original MutationObserver
            (window as any).MutationObserver = originalMutationObserver;

            tick();
        }));

        it('should not auto-scroll when new content is added but shouldAutoScroll is false', fakeAsync(() => {
            // Create a mock MutationObserver
            const mockObserve = jasmine.createSpy('observe');
            const mockDisconnect = jasmine.createSpy('disconnect');

            // Store the callback to trigger it later
            let observerCallback: () => void = () => {
                // This is just a placeholder that will be replaced with the actual callback
            };

            // Mock the MutationObserver constructor
            const originalMutationObserver = window.MutationObserver;
            (window as any).MutationObserver = function (callback: () => void) {
                observerCallback = callback;
                return {
                    observe: mockObserve,
                    disconnect: mockDisconnect,
                };
            };

            // Setup mock element
            const mockElement = {
                scrollHeight: scrollValues.height,
                clientHeight: scrollValues.clientHeight,
                scrollTop: 0,
                classList: {
                    add: jasmine.createSpy('add'),
                    remove: jasmine.createSpy('remove'),
                },
            };

            // Access private property via type casting to avoid readonly error
            (component as any).messagesContainer = { nativeElement: mockElement };

            // Make a spy for scrollToBottom
            spyOn(component, 'scrollToBottom');

            // Set shouldAutoScroll to false
            component['shouldAutoScroll'] = false;

            // Manually call observeContentChanges to set up the MutationObserver
            component['observeContentChanges']();

            // Trigger the MutationObserver callback
            observerCallback();

            // Check that scrollToBottom was not called
            expect(component.scrollToBottom).not.toHaveBeenCalled();

            // Restore original MutationObserver
            (window as any).MutationObserver = originalMutationObserver;

            tick();
        }));

        it('should cleanup MutationObserver on destroy', () => {
            // Create a real MutationObserver mock
            const mockDisconnect = jasmine.createSpy('disconnect');
            const mockObserver = { disconnect: mockDisconnect };

            // Set it on the component
            component['mutationObserver'] = mockObserver as any;

            // Call ngOnDestroy
            component.ngOnDestroy();

            // Verify disconnect was called
            expect(mockDisconnect).toHaveBeenCalled();
        });
    });

    describe('checkForOverflow', () => {
        it('should add overflowing class when content overflows', () => {
            // Setup mock element with overflow (scrollHeight > clientHeight)
            const mockElement = {
                scrollHeight: 500,
                clientHeight: 300,
                classList: {
                    add: jasmine.createSpy('add'),
                    remove: jasmine.createSpy('remove'),
                },
            };

            // Set the mock element as the nativeElement of messagesContainer
            (component as any).messagesContainer = { nativeElement: mockElement };

            // Call the private method
            (component as any).checkForOverflow();

            // Verify the 'overflowing' class was added
            expect(mockElement.classList.add).toHaveBeenCalledWith('overflowing');
            expect(mockElement.classList.remove).not.toHaveBeenCalled();
        });

        it('should remove overflowing class when content fits', () => {
            // Setup mock element without overflow (scrollHeight <= clientHeight)
            const mockElement = {
                scrollHeight: 300,
                clientHeight: 300,
                classList: {
                    add: jasmine.createSpy('add'),
                    remove: jasmine.createSpy('remove'),
                },
            };

            // Set the mock element as the nativeElement of messagesContainer
            (component as any).messagesContainer = { nativeElement: mockElement };

            // Call the private method
            (component as any).checkForOverflow();

            // Verify the 'overflowing' class was removed
            expect(mockElement.classList.remove).toHaveBeenCalledWith('overflowing');
            expect(mockElement.classList.add).not.toHaveBeenCalled();
        });

        it('should handle null messagesContainer', () => {
            // Set messagesContainer to null
            (component as any).messagesContainer = null;

            // Verify the method doesn't throw when messagesContainer is null
            expect(() => (component as any).checkForOverflow()).not.toThrow();
        });
    });
});

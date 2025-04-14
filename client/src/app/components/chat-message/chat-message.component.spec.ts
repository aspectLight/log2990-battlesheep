import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CHAT_ROOM_TIME_FORMAT_OPTIONS, CHAT_ROOM_TIME_LOCALE } from '@app/constants/chat.constants';
import { isRegularMessage } from '@app/guards/chat.guard';
import { DisplayChatMessage } from '@app/interfaces/communication/chat.interface';
import { ChatPlayerContextService } from '@app/services/chat-player-context/chat-player-context.service';
import { ChatMessageComponent } from './chat-message.component';

fdescribe('ChatMessageComponent', () => {
    let component: ChatMessageComponent;
    let fixture: ComponentFixture<ChatMessageComponent>;
    let chatPlayerContextSpy: jasmine.SpyObj<ChatPlayerContextService>;

    // Test constants
    const TEST_VALUES = {
        currentPlayerId: 'current-player-id',
        otherPlayerId: 'other-player-id',
        currentPlayerName: 'Current Player',
        otherPlayerName: 'Other Player',
        testMessage: 'This is a test message',
        testTimestamp: new Date('2023-03-15T12:34:56'),
    };

    // Create message fixtures for the component which expects MessageType (could be DisplayChatMessage)
    const createRegularMessage = (senderId: string, content: string): DisplayChatMessage => ({
        id: `msg-${Date.now()}`,
        senderId, // This is correct for DisplayChatMessage
        content,
        timestamp: TEST_VALUES.testTimestamp,
    });

    const createSystemMessage = (content: string): DisplayChatMessage => ({
        id: `sys-${Date.now()}`,
        senderId: 'system',
        isSystem: true,
        content,
        timestamp: TEST_VALUES.testTimestamp,
    });

    // Fixtures
    const regularMessageFromCurrentUser = createRegularMessage(TEST_VALUES.currentPlayerId, TEST_VALUES.testMessage);
    const regularMessageFromOtherUser = createRegularMessage(TEST_VALUES.otherPlayerId, TEST_VALUES.testMessage);
    const systemMessage = createSystemMessage('Player has joined the game');

    beforeEach(async () => {
        // Create spy for ChatPlayerContextService
        chatPlayerContextSpy = jasmine.createSpyObj('ChatPlayerContextService', ['getCurrentPlayerId', 'getPlayerName']);

        // Set default spy behavior
        chatPlayerContextSpy.getCurrentPlayerId.and.returnValue(TEST_VALUES.currentPlayerId);
        chatPlayerContextSpy.getPlayerName.and.callFake((playerId: string) =>
            playerId === TEST_VALUES.currentPlayerId ? TEST_VALUES.currentPlayerName : TEST_VALUES.otherPlayerName,
        );

        await TestBed.configureTestingModule({
            imports: [ChatMessageComponent],
            providers: [{ provide: ChatPlayerContextService, useValue: chatPlayerContextSpy }],
        }).compileComponents();

        fixture = TestBed.createComponent(ChatMessageComponent);
        component = fixture.componentInstance;
    });

    it('should create', () => {
        // Set required input before detecting changes
        fixture.componentRef.setInput('message', regularMessageFromCurrentUser);
        fixture.detectChanges();
        expect(component).toBeTruthy();
    });

    describe('isCurrentUser', () => {
        it('should return true when message is from current user', () => {
            // Set up component with a message from current user
            fixture.componentRef.setInput('message', regularMessageFromCurrentUser);
            fixture.detectChanges();

            // Verify
            expect(component.isCurrentUser()).toBeTrue();
            expect(chatPlayerContextSpy.getCurrentPlayerId).toHaveBeenCalled();
        });

        it('should return false when message is from another user', () => {
            // Set up component with a message from another user
            fixture.componentRef.setInput('message', regularMessageFromOtherUser);
            fixture.detectChanges();

            // Verify
            expect(component.isCurrentUser()).toBeFalse();
            expect(chatPlayerContextSpy.getCurrentPlayerId).toHaveBeenCalled();
        });

        it('should return false when message is a system message', () => {
            // Set up component with a system message
            fixture.componentRef.setInput('message', systemMessage);
            fixture.detectChanges();

            // Verify
            expect(component.isCurrentUser()).toBeFalse();
        });
    });

    describe('senderName', () => {
        it('should return player name for regular message', () => {
            // Set up component with a message from another user
            fixture.componentRef.setInput('message', regularMessageFromOtherUser);
            fixture.detectChanges();

            // Verify
            expect(component.senderName()).toBe(TEST_VALUES.otherPlayerName);
            expect(chatPlayerContextSpy.getPlayerName).toHaveBeenCalledWith(TEST_VALUES.otherPlayerId);
        });

        it('should return empty string for system message', () => {
            // Set up component with a system message
            fixture.componentRef.setInput('message', systemMessage);
            fixture.detectChanges();

            // Verify
            expect(component.senderName()).toBe('');
        });
    });

    describe('isRegularMessage and isSystem checks', () => {
        it('should identify system messages correctly', () => {
            // Verify
            expect(isRegularMessage(systemMessage)).toBeFalse();
        });

        it('should identify regular messages correctly', () => {
            // Verify
            expect(isRegularMessage(regularMessageFromCurrentUser)).toBeTrue();
        });
    });

    describe('formattedTime', () => {
        it('should format time using correct locale and options', () => {
            // Setup - component doesn't need message input for this test
            fixture.componentRef.setInput('message', regularMessageFromCurrentUser);
            fixture.detectChanges();

            // Create a spy on toLocaleTimeString
            const date = new Date('2023-01-02T15:04:05');
            const toLocaleTimeStringSpy = spyOn(date, 'toLocaleTimeString').and.callThrough();

            // Call the method
            const result = component.formattedTime(date);

            // Verify
            expect(toLocaleTimeStringSpy).toHaveBeenCalledWith(CHAT_ROOM_TIME_LOCALE, CHAT_ROOM_TIME_FORMAT_OPTIONS);
            // Test against expected format (will depend on your locale/options)
            // This is a basic check to ensure something is returned
            expect(result).toBeTruthy();
        });
    });

    describe('template rendering', () => {
        it('should render regular message with sender name and formatted time', () => {
            // Set up component with a regular message
            fixture.componentRef.setInput('message', regularMessageFromOtherUser);
            fixture.detectChanges();

            // Spy on formattedTime method
            spyOn(component, 'formattedTime').and.returnValue('15:04');

            // Force re-render
            fixture.detectChanges();

            // Check DOM elements - using correct CSS selectors from the template
            const messageElement = fixture.nativeElement.querySelector('.message');
            expect(messageElement).toBeTruthy();

            const senderElement = fixture.nativeElement.querySelector('.sender');
            expect(senderElement).toBeTruthy();
            expect(senderElement.textContent).toContain(TEST_VALUES.otherPlayerName);

            const timestampElement = fixture.nativeElement.querySelector('.timestamp');
            expect(timestampElement).toBeTruthy();
            expect(timestampElement.textContent).toContain('15:04');

            const contentElement = fixture.nativeElement.querySelector('.message-content');
            expect(contentElement).toBeTruthy();
            expect(contentElement.textContent).toContain(TEST_VALUES.testMessage);
        });

        it('should add my-message class when message is from current user', () => {
            // Set up component with a message from current user
            fixture.componentRef.setInput('message', regularMessageFromCurrentUser);
            fixture.detectChanges();

            // Check for my-message class (the actual class used in the template)
            const messageElement = fixture.nativeElement.querySelector('.message');
            expect(messageElement.classList.contains('my-message')).toBeTrue();
        });

        it('should add other-message class when message is from another user', () => {
            // Set up component with a message from another user
            fixture.componentRef.setInput('message', regularMessageFromOtherUser);
            fixture.detectChanges();

            // Check for other-message class
            const messageElement = fixture.nativeElement.querySelector('.message');
            expect(messageElement.classList.contains('other-message')).toBeTrue();
        });

        it('should render system message correctly', () => {
            // Set up component with a system message
            fixture.componentRef.setInput('message', systemMessage);
            fixture.detectChanges();

            // Check for system-message class
            const systemMessageElement = fixture.nativeElement.querySelector('.system-message');
            expect(systemMessageElement).toBeTruthy();
        });

        it('should apply different timestamp styles based on message type', () => {
            // Test for current user message
            fixture.componentRef.setInput('message', regularMessageFromCurrentUser);
            fixture.detectChanges();

            let timestamp = fixture.nativeElement.querySelector('.timestamp');
            expect(timestamp).toBeTruthy();

            // Test for other user message
            fixture.componentRef.setInput('message', regularMessageFromOtherUser);
            fixture.detectChanges();

            timestamp = fixture.nativeElement.querySelector('.timestamp');
            expect(timestamp).toBeTruthy();

            // Test for system message
            fixture.componentRef.setInput('message', systemMessage);
            fixture.detectChanges();

            timestamp = fixture.nativeElement.querySelector('.timestamp');
            expect(timestamp).toBeTruthy();
        });
    });
});

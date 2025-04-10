/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, provideZoneChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { CHAT_ROOM_TIME_FORMAT_OPTIONS, CHAT_ROOM_TIME_LOCALE } from '@app/constants/chat.constants';
import { DisplayChatMessage, SystemMessage } from '@app/interfaces/chat.interface';
import { ChatPlayerContextService } from '@app/services/chat-player-context/chat-player-context.service';
import { MessageType } from '@app/types/chat.type';
import { ChatMessageComponent } from './chat-message.component';

// Create a test host component to provide the required inputs to the chat-message component
@Component({
    template: '<app-chat-message [message]="message"></app-chat-message>',
    imports: [ChatMessageComponent],
    standalone: true,
})
class TestHostComponent {
    message: MessageType;
}

fdescribe('ChatMessageComponent', () => {
    let hostComponent: TestHostComponent;
    let component: ChatMessageComponent;
    let fixture: ComponentFixture<TestHostComponent>;
    let mockChatPlayerContextService: jasmine.SpyObj<ChatPlayerContextService>;

    // Test constants
    const currentUserId = 'user-123';
    const otherUserId = 'user-456';
    const currentUserName = 'Current User';
    const otherUserName = 'Other User';

    // Helper functions to create test messages
    const createRegularMessage = (senderId: string): DisplayChatMessage => ({
        id: 'msg-1',
        content: 'Hello World',
        timestamp: new Date('2023-04-06T12:00:00'),
        senderId,
    });

    const createSystemMessage = (): SystemMessage => ({
        id: 'sys-1',
        content: 'A system message',
        timestamp: new Date('2023-04-06T12:05:00'),
        isSystem: true,
    });

    beforeEach(async () => {
        // Create mock service
        mockChatPlayerContextService = jasmine.createSpyObj('ChatPlayerContextService', ['getCurrentPlayerId', 'getPlayerName']);

        // Configure mock service behavior
        mockChatPlayerContextService.getCurrentPlayerId.and.returnValue(currentUserId);
        mockChatPlayerContextService.getPlayerName.and.callFake((id: string) => {
            return id === currentUserId ? currentUserName : otherUserName;
        });

        await TestBed.configureTestingModule({
            imports: [TestHostComponent],
            providers: [
                { provide: ChatPlayerContextService, useValue: mockChatPlayerContextService },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(TestHostComponent);
        hostComponent = fixture.componentInstance;
        component = fixture.debugElement.query(By.directive(ChatMessageComponent)).componentInstance;
    });

    it('should create', () => {
        // Arrange
        hostComponent.message = createRegularMessage(currentUserId);

        // Act
        fixture.detectChanges();

        // Assert
        expect(component).toBeTruthy();
    });

    it('should display a regular message from current user with correct styling', () => {
        // Arrange
        hostComponent.message = createRegularMessage(currentUserId);

        // Act
        fixture.detectChanges();

        // Assert
        // Check that it renders as a user message (not system)
        const systemMessageElement = fixture.debugElement.query(By.css('.system-message'));
        expect(systemMessageElement).toBeNull();

        // Check that it has the current user styling
        const messageElement = fixture.debugElement.query(By.css('.message'));
        expect(messageElement).toBeTruthy();
        expect(messageElement.classes['my-message']).toBeTrue();
        expect(messageElement.classes['other-message']).toBeFalsy();

        // Check content
        const contentElement = fixture.debugElement.query(By.css('.message-content'));
        expect(contentElement.nativeElement.textContent).toBe('Hello World');

        // Check sender name
        const senderElement = fixture.debugElement.query(By.css('.sender'));
        expect(senderElement.nativeElement.textContent).toBe(currentUserName);

        // Verify service calls
        expect(mockChatPlayerContextService.getCurrentPlayerId).toHaveBeenCalled();
        expect(mockChatPlayerContextService.getPlayerName).toHaveBeenCalledWith(currentUserId);
    });

    it('should display a regular message from another user with correct styling', () => {
        // Arrange
        hostComponent.message = createRegularMessage(otherUserId);

        // Act
        fixture.detectChanges();

        // Assert
        // Check that it has the other user styling
        const messageElement = fixture.debugElement.query(By.css('.message'));
        expect(messageElement).toBeTruthy();
        expect(messageElement.classes['my-message']).toBeFalsy();
        expect(messageElement.classes['other-message']).toBeTrue();

        // Check sender name
        const senderElement = fixture.debugElement.query(By.css('.sender'));
        expect(senderElement.nativeElement.textContent).toBe(otherUserName);

        // Verify service calls
        expect(mockChatPlayerContextService.getCurrentPlayerId).toHaveBeenCalled();
        expect(mockChatPlayerContextService.getPlayerName).toHaveBeenCalledWith(otherUserId);
    });

    it('should display a system message with correct styling', () => {
        // Arrange
        hostComponent.message = createSystemMessage();

        // Act
        fixture.detectChanges();

        // Assert
        // Check that it renders as a system message
        const messageElement = fixture.debugElement.query(By.css('.system-message'));
        expect(messageElement).toBeTruthy();

        // System messages don't have a sender
        const senderElement = fixture.debugElement.query(By.css('.sender'));
        expect(senderElement).toBeNull();

        // Check content
        const contentElement = fixture.debugElement.query(By.css('.message-content'));
        expect(contentElement.nativeElement.textContent).toBe('A system message');
    });

    it('should format timestamps correctly', () => {
        // Arrange
        const message = createRegularMessage(currentUserId);
        hostComponent.message = message;

        // Act
        fixture.detectChanges();

        // Assert
        // Check the formatted time
        const timestampElement = fixture.debugElement.query(By.css('.timestamp'));
        const expectedFormattedTime = message.timestamp.toLocaleTimeString(CHAT_ROOM_TIME_LOCALE, CHAT_ROOM_TIME_FORMAT_OPTIONS);
        expect(timestampElement.nativeElement.textContent).toBe(expectedFormattedTime);
    });

    it('should format timestamps correctly for system messages', () => {
        // Arrange
        const message = createSystemMessage();
        hostComponent.message = message;

        // Act
        fixture.detectChanges();

        // Assert
        // Check the formatted time
        const timestampElement = fixture.debugElement.query(By.css('.timestamp'));
        const expectedFormattedTime = message.timestamp.toLocaleTimeString(CHAT_ROOM_TIME_LOCALE, CHAT_ROOM_TIME_FORMAT_OPTIONS);
        expect(timestampElement.nativeElement.textContent).toBe(expectedFormattedTime);
    });

    it('should return empty sender name for system message', () => {
        // Arrange
        hostComponent.message = createSystemMessage();

        // Act
        fixture.detectChanges();

        // Assert
        expect(component.senderName()).toBe('');
    });

    it('should correctly identify system messages', () => {
        // Arrange
        hostComponent.message = createRegularMessage(currentUserId);

        // Act
        fixture.detectChanges();

        // Assert
        expect(component.isSystemMessage()).toBeFalse();

        // Arrange - system message
        hostComponent.message = createSystemMessage();

        // Act
        fixture.detectChanges();

        // Assert
        expect(component.isSystemMessage()).toBeTrue();
    });

    it('should correctly identify current user messages', () => {
        // Arrange - current user message
        hostComponent.message = createRegularMessage(currentUserId);

        // Act
        fixture.detectChanges();

        // Assert
        expect(component.isCurrentUser()).toBeTrue();

        // Arrange - other user message
        hostComponent.message = createRegularMessage(otherUserId);

        // Act
        fixture.detectChanges();

        // Assert
        expect(component.isCurrentUser()).toBeFalse();

        // Arrange - system message
        hostComponent.message = createSystemMessage();

        // Act
        fixture.detectChanges();

        // Assert
        expect(component.isCurrentUser()).toBeFalse();
    });

    it('should test formattedTime method directly', () => {
        // Arrange
        hostComponent.message = createRegularMessage(currentUserId);
        fixture.detectChanges();

        const testDate = new Date('2023-04-06T14:30:00');

        // Act
        const formattedTime = component.formattedTime(testDate);

        // Assert
        const expectedTime = testDate.toLocaleTimeString(CHAT_ROOM_TIME_LOCALE, CHAT_ROOM_TIME_FORMAT_OPTIONS);
        expect(formattedTime).toBe(expectedTime);
    });
});

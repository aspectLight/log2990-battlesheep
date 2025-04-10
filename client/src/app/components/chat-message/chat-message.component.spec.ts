/* eslint-disable @typescript-eslint/no-explicit-any */
/* import { provideZoneChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { CHAT_ROOM_TIME_FORMAT_OPTIONS, CHAT_ROOM_TIME_LOCALE } from '@app/constants/chat.constants';
import { DisplayChatMessage, SystemMessage } from '@app/interfaces/chat.interface';
import { ChatPlayerContextService } from '@app/services/chat-player-context/chat-player-context.service';
import { ChatMessageComponent } from './chat-message.component';

fdescribe('ChatMessageComponent', () => {
    let component: ChatMessageComponent;
    let fixture: ComponentFixture<ChatMessageComponent>;
    let mockChatPlayerContextService: jasmine.SpyObj<ChatPlayerContextService>;

    const currentUserId = 'user-123';
    const otherUserId = 'user-456';
    const currentUserName = 'Current User';
    const otherUserName = 'Other User';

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
        mockChatPlayerContextService = jasmine.createSpyObj('ChatPlayerContextService', ['getCurrentPlayerId', 'getPlayerName']);

        mockChatPlayerContextService.getCurrentPlayerId.and.returnValue(currentUserId);
        mockChatPlayerContextService.getPlayerName.and.callFake((id: string) => {
            return id === currentUserId ? currentUserName : otherUserName;
        });

        await TestBed.configureTestingModule({
            imports: [ChatMessageComponent],
            providers: [
                { provide: ChatPlayerContextService, useValue: mockChatPlayerContextService },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(ChatMessageComponent);
        component = fixture.componentInstance;
    });

    it('should create', () => {
        // Set a message to avoid errors
        const message = createRegularMessage(currentUserId);
        (component.message as any).set(message);
        fixture.detectChanges();

        expect(component).toBeTruthy();
    });

    it('should display a regular message from current user with correct styling', () => {
        const message = createRegularMessage(currentUserId);
        (component.message as any).set(message);
        fixture.detectChanges();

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
        expect(contentElement.nativeElement.textContent).toBe(message.content);

        // Check sender name
        const senderElement = fixture.debugElement.query(By.css('.sender'));
        expect(senderElement.nativeElement.textContent).toBe(currentUserName);

        // Verify service calls
        expect(mockChatPlayerContextService.getCurrentPlayerId).toHaveBeenCalled();
        expect(mockChatPlayerContextService.getPlayerName).toHaveBeenCalledWith(currentUserId);
    });

    it('should display a regular message from another user with correct styling', () => {
        const message = createRegularMessage(otherUserId);
        (component.message as any).set(message);
        fixture.detectChanges();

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
        const message = createSystemMessage();
        (component.message as any).set(message);
        fixture.detectChanges();

        // Check that it renders as a system message
        const messageElement = fixture.debugElement.query(By.css('.system-message'));
        expect(messageElement).toBeTruthy();

        // System messages don't have a sender
        const senderElement = fixture.debugElement.query(By.css('.sender'));
        expect(senderElement).toBeNull();

        // Check content
        const contentElement = fixture.debugElement.query(By.css('.message-content'));
        expect(contentElement.nativeElement.textContent).toBe(message.content);
    });

    it('should format timestamps correctly', () => {
        const message = createRegularMessage(currentUserId);
        (component.message as any).set(message);
        fixture.detectChanges();

        // Check the formatted time
        const timestampElement = fixture.debugElement.query(By.css('.timestamp'));
        const expectedFormattedTime = message.timestamp.toLocaleTimeString(CHAT_ROOM_TIME_LOCALE, CHAT_ROOM_TIME_FORMAT_OPTIONS);
        expect(timestampElement.nativeElement.textContent).toBe(expectedFormattedTime);
    });

    it('should format timestamps correctly for system messages', () => {
        const message = createSystemMessage();
        (component.message as any).set(message);
        fixture.detectChanges();

        // Check the formatted time
        const timestampElement = fixture.debugElement.query(By.css('.timestamp'));
        const expectedFormattedTime = message.timestamp.toLocaleTimeString(CHAT_ROOM_TIME_LOCALE, CHAT_ROOM_TIME_FORMAT_OPTIONS);
        expect(timestampElement.nativeElement.textContent).toBe(expectedFormattedTime);
    });

    it('should return empty sender name for system message', () => {
        const message = createSystemMessage();
        (component.message as any).set(message);
        fixture.detectChanges();

        expect(component.senderName()).toBe('');
    });

    it('should correctly identify system messages', () => {
        const regularMessage = createRegularMessage(currentUserId);
        (component.message as any).set(regularMessage);
        fixture.detectChanges();

        expect(component.isSystemMessage()).toBeFalse();

        const systemMessage = createSystemMessage();
        (component.message as any).set(systemMessage);
        fixture.detectChanges();

        expect(component.isSystemMessage()).toBeTrue();
    });

    it('should correctly identify current user messages', () => {
        const currentUserMessage = createRegularMessage(currentUserId);
        (component.message as any).set(currentUserMessage);
        fixture.detectChanges();

        expect(component.isCurrentUser()).toBeTrue();

        const otherUserMessage = createRegularMessage(otherUserId);
        (component.message as any).set(otherUserMessage);
        fixture.detectChanges();

        expect(component.isCurrentUser()).toBeFalse();

        const systemMessage = createSystemMessage();
        (component.message as any).set(systemMessage);
        fixture.detectChanges();

        expect(component.isCurrentUser()).toBeFalse();
    });
});
*/

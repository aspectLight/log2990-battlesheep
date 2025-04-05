// import { CommonModule } from '@angular/common';
// import { signal } from '@angular/core';
// import { ComponentFixture, TestBed } from '@angular/core/testing';
// import { FormsModule } from '@angular/forms';
// import { ChatMessageComponent } from '@app/components/chat-message/chat-message.component';
// import { ChatRoomService } from '@app/services/chat-room/chat-room.service';
// import { ChatMessage } from '@common/chat.interface';
// import { ChatRoomComponent } from './chat-room.component';

// const MAX_CHARS = 200;

// const testConstants = {
//     maxLength: MAX_CHARS,
//     testMessage: 'Test binding',
//     userInput: 'User typed this',
//     longMessage: 'a'.repeat(MAX_CHARS),
//     mockSenderName: 'Test User',
// } as const;

// describe('ChatRoomComponent', () => {
//     let component: ChatRoomComponent;
//     let fixture: ComponentFixture<ChatRoomComponent>;
//     let chatRoomServiceMock: jasmine.SpyObj<ChatRoomService>;

//     const mockMessages: ChatMessage[] = [
//         {
//             id: 'msg-1',
//             sender: 'User1',
//             content: 'Hello there',
//             timestamp: new Date(),
//             isFromCurrentUser: false,
//         },
//         {
//             id: 'msg-2',
//             sender: 'User2',
//             content: 'Hi!',
//             timestamp: new Date(),
//             isFromCurrentUser: true,
//         },
//     ];

//     beforeEach(async () => {
//         chatRoomServiceMock = jasmine.createSpyObj('ChatRoomService', ['sendMessage', 'getSenderName'], {
//             messages: signal(mockMessages),
//         });

//         chatRoomServiceMock.getSenderName.and.returnValue(testConstants.mockSenderName);

//         await TestBed.configureTestingModule({
//             imports: [CommonModule, FormsModule, ChatRoomComponent, ChatMessageComponent],
//             providers: [{ provide: ChatRoomService, useValue: chatRoomServiceMock }],
//         }).compileComponents();

//         fixture = TestBed.createComponent(ChatRoomComponent);
//         component = fixture.componentInstance;
//         fixture.detectChanges();
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     it('should display messages from service', () => {
//         const messageElements = fixture.nativeElement.querySelectorAll('app-chat-message');
//         expect(messageElements.length).toBe(mockMessages.length);
//     });

//     it('should disable send button when input is empty', () => {
//         const button = fixture.nativeElement.querySelector('button');
//         expect(button.disabled).toBeTrue();

//         component.message = testConstants.testMessage;
//         fixture.detectChanges();

//         expect(button.disabled).toBeFalse();
//     });

//     it('should show character count', () => {
//         const charCount = fixture.nativeElement.querySelector('.character-count');
//         expect(charCount.textContent.trim()).toBe('0/200');

//         component.message = testConstants.testMessage;
//         fixture.detectChanges();

//         expect(charCount.textContent.trim()).toBe(`${testConstants.testMessage.length}/200`);
//     });

//     it('should prevent messages longer than 200 characters', () => {
//         const inputEl = fixture.nativeElement.querySelector('input[type="text"]');

//         inputEl.value = testConstants.longMessage;
//         inputEl.dispatchEvent(new Event('input'));
//         fixture.detectChanges();

//         expect(component.message.length).toBeLessThanOrEqual(testConstants.maxLength);
//     });

//     it('should send message and clear input on success', () => {
//         chatRoomServiceMock.sendMessage.and.returnValue(true);
//         component.message = testConstants.testMessage;

//         component.sendMessage();

//         expect(chatRoomServiceMock.sendMessage).toHaveBeenCalledWith(testConstants.testMessage);
//         expect(component.message).toBe('');
//     });

//     it('should not clear input when send fails', () => {
//         chatRoomServiceMock.sendMessage.and.returnValue(false);
//         component.message = testConstants.testMessage;

//         component.sendMessage();

//         expect(chatRoomServiceMock.sendMessage).toHaveBeenCalledWith(testConstants.testMessage);
//         expect(component.message).toBe(testConstants.testMessage);
//     });

//     it('should display the character name in the UI', () => {
//         const userInfo = fixture.nativeElement.querySelector('.character-name');
//         expect(userInfo.textContent).toBe(testConstants.mockSenderName);
//         expect(chatRoomServiceMock.getSenderName).toHaveBeenCalled();
//     });

//     it('should have a message property that can be set and retrieved', () => {
//         expect(component.message).toBe('');
//         component.message = 'Test message';
//         expect(component.message).toBe('Test message');
//     });
// });

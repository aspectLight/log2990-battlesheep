/* eslint-disable @typescript-eslint/no-explicit-any */
import { TestBed } from '@angular/core/testing';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { ChatMessageRequestDto, ChatMessageResponseDto, ChatSocketEvent } from '@common/dtos/chat-event.dto';
import { Subject } from 'rxjs';
import { ChatRoomSocketService } from './chat-room-socket.service';

fdescribe('ChatRoomSocketService', () => {
    let service: ChatRoomSocketService;
    let socketClientMock: jasmine.SpyObj<SocketClientService>;
    let messageSubject: Subject<ChatMessageResponseDto>;

    const mockChatMessage = {
        id: 'msg-123',
        content: 'Hello World',
        timestamp: new Date(),
    };

    const mockRequest: ChatMessageRequestDto = {
        channelId: 'channel-123',
        chatMessage: mockChatMessage,
    };

    const mockResponse: ChatMessageResponseDto = {
        chatMessage: mockChatMessage,
        senderId: 'sender-123',
    };

    beforeEach(() => {
        messageSubject = new Subject<ChatMessageResponseDto>();

        socketClientMock = jasmine.createSpyObj('SocketClientService', ['send', 'on']);

        // Fix the type for callFake to match the socket-client.service signature
        socketClientMock.on.and.callFake(<T>(event: unknown, callback: (data: T) => void) => {
            if (event === ChatSocketEvent.ChatMessageResponse) {
                // Store the callback to trigger it in tests
                messageSubject.subscribe((data) => callback(data as unknown as T));
            }
            return {
                off: () => {
                    /* empty function */
                },
            }; // Return a mock subscription
        });

        TestBed.configureTestingModule({
            providers: [ChatRoomSocketService, { provide: SocketClientService, useValue: socketClientMock }],
        });

        service = TestBed.inject(ChatRoomSocketService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('sendMessage', () => {
        it('should send message request via socket client', () => {
            service.sendMessage(mockRequest);

            expect(socketClientMock.send).toHaveBeenCalledWith(ChatSocketEvent.ChatMessageRequest, mockRequest);
        });
    });

    describe('onMessageReceived', () => {
        it('should return an observable that emits when messages are received', (done) => {
            // Subscribe to the observable returned by the service
            service.onMessageReceived().subscribe((response) => {
                expect(response).toEqual(mockResponse);
                done();
            });

            // Verify socket.on was called with the correct event
            expect(socketClientMock.on).toHaveBeenCalledWith(ChatSocketEvent.ChatMessageResponse, jasmine.any(Function));

            // Simulate a message being received
            messageSubject.next(mockResponse);
        });
    });

    describe('ngOnDestroy', () => {
        it('should complete the destroy$ subject on destroy', () => {
            // Create a spy to watch the destroy$ subject
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const nextSpy = jasmine.createSpy('next');
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const completeSpy = jasmine.createSpy('complete');

            // Replace methods with spies
            (service as any)['destroy$'].next = nextSpy;
            (service as any)['destroy$'].complete = completeSpy;

            // Trigger ngOnDestroy
            service.ngOnDestroy();

            // Verify the destroy$ subject was completed
            expect(nextSpy).toHaveBeenCalled();
            expect(completeSpy).toHaveBeenCalled();
        });

        it('should unsubscribe from socket events when destroyed', (done) => {
            // Subscribe to the observable
            const subscription = service.onMessageReceived().subscribe({
                complete: () => {
                    // This should be called when destroy$ emits
                    done();
                },
            });

            // Trigger ngOnDestroy
            service.ngOnDestroy();

            // Clean up
            subscription.unsubscribe();
        });
    });
});

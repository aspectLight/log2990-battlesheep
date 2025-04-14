import { inject, Injectable, OnDestroy } from '@angular/core';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { ChatMessageRequestDto, ChatMessageResponseDto, ChatSocketEvent } from '@common/dtos/chat-event.dto';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Injectable({
    providedIn: 'root',
})
export class ChatRoomSocketService implements OnDestroy {
    private readonly socketClient = inject(SocketClientService);
    private readonly destroy$ = new Subject<void>();

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    sendMessage(messageDto: ChatMessageRequestDto): void {
        this.socketClient.send(ChatSocketEvent.ChatMessageRequest, messageDto);
    }

    onMessageReceived(): Observable<ChatMessageResponseDto> {
        return new Observable<ChatMessageResponseDto>((observer) => {
            this.socketClient.on(ChatSocketEvent.ChatMessageResponse, (data: ChatMessageResponseDto) => {
                observer.next(data);
            });
        }).pipe(takeUntil(this.destroy$));
    }
}

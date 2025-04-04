export interface ChatMessageDto {
    readonly id: string;
    readonly content: string;
    readonly timestamp: Date;
}

export interface ChatMessageRequestDto {
    readonly channelId: string;
    readonly chatMessage: ChatMessageDto;
}

export interface ChatMessageResponseDto {
    readonly chatMessage: ChatMessageDto;
    readonly senderId: string;
}

export enum ChatSocketEvent {
    ChatMessageRequest = 'chat:message:request',
    ChatMessageResponse = 'chat:message:response',
}

export type ChatSocketEventMap = {
    [ChatSocketEvent.ChatMessageRequest]: ChatMessageRequestDto;
    [ChatSocketEvent.ChatMessageResponse]: ChatMessageResponseDto;
};

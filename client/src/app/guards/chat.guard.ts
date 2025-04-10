import { DisplayChatMessage, SystemMessage } from '@app/interfaces/communication/chat.interface';
import { MessageType } from '@app/types/chat.type';

export function isRegularMessage(message: MessageType): message is DisplayChatMessage {
    return message && !('isSystem' in message);
}

export function isSystemMessage(message: MessageType): message is SystemMessage {
    return message && 'isSystem' in message;
}

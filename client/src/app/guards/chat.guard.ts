import { DisplayChatMessage } from '@app/interfaces/communication/chat.interface';
import { MessageType } from '@app/types/chat.type';

export function isRegularMessage(message: MessageType): message is DisplayChatMessage {
    return message && !('isSystem' in message);
}

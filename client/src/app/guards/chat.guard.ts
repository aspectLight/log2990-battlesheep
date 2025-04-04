import { MessageType } from '@app/types/chat.type';

export function isRegularMessage(message: MessageType): boolean {
    return message && !('isSystem' in message);
}

import { NotificationContextType, NotificationType } from '@app/enums/notification.enum';

export interface BaseNotification {
    type: NotificationType;
    title: string;
    message: string;
}

export interface NotificationMessage extends BaseNotification {
    dismissable?: boolean;
    modal?: boolean;
    confirmable?: boolean;
    confirmText?: string;
    cancelText?: string;
    onConfirm?: () => void;
    onCancel?: () => void;
    contextType?: NotificationContextType | null;
}

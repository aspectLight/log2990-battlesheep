import { NotificationContextType, NotificationType } from '@app/enums/notification.enum';

export interface BaseNotification {
    type: NotificationType;
    title: string;
    message: string;
}

export interface BaseNotificationOptions {
    dismissable?: boolean;
    modal?: boolean;
    contextType?: NotificationContextType | null;
}

export interface ConfirmableNotificationOptions extends BaseNotificationOptions {
    confirmable?: boolean;
    confirmText?: string;
    cancelText?: string;
    onConfirm?: () => void;
    onCancel?: () => void;
}

export interface NotificationMessage extends BaseNotification, ConfirmableNotificationOptions {}

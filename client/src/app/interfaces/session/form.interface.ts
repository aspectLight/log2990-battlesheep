import { FormControl } from '@angular/forms';
import { RoomFailureReason } from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

export interface JoinGameForm {
    readonly [key: string]: FormControl<string>;
}

export interface JoinGameResponse {
    readonly success: boolean;
    readonly accessCode: string;
    readonly joinedRoom: boolean;
}

export interface JoinGameState {
    readonly error: string | null;
    readonly errorReason?: RoomFailureReason;
}

export interface VerifyAccessCodeResponse {
    readonly isValid: boolean;
    readonly accessCode: string;
    readonly reason?: string;
}

export interface NameForm {
    name: FormControl<string>;
}

export interface RoomCreationParams {
    readonly hostName: string;
    readonly hostAvatar: Avatar;
    readonly attributeModifier: Attribute;
    readonly attributes: Record<Attribute, number>;
    readonly gameId: string;
}

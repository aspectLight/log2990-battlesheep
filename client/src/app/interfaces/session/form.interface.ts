import { FormControl } from '@angular/forms';
import { RoomFailureReason } from '@common/dtos/room-event.dto';

export interface JoinGameForm {
    readonly [key: string]: FormControl<string>;
}

export interface BaseResponse {
    readonly success?: boolean;
    readonly isValid?: boolean;
}

export interface BaseCodeResponse extends BaseResponse {
    readonly accessCode: string;
}

export interface JoinGameResponse extends BaseCodeResponse {
    readonly success: boolean;
    readonly joinedRoom: boolean;
}

export interface JoinGameState {
    readonly error: string | null;
    readonly errorReason?: RoomFailureReason;
}

export interface VerifyAccessCodeResponse extends BaseCodeResponse {
    readonly isValid: boolean;
    readonly reason?: string;
}

export interface NameForm {
    name: FormControl<string>;
}

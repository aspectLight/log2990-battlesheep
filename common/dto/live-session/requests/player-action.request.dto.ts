import { PositionDto } from '@common/dto/shared/position.dto';

/**
 * Request DTO for player abandonment action
 */
export interface PlayerAbandonmentRequestDto {
    /**
     * The ID of the player who is abandoning the game
     */
    readonly playerId: string;

    /**
     * The ID of the channel/room where the game is taking place
     */
    readonly channelId: string;
}

/**
 * Request DTO for player end turn action
 */
export interface PlayerEndTurnRequestDto {
    /**
     * The ID of the player who is ending their turn
     */
    readonly playerId: string;

    /**
     * The ID of the channel/room where the game is taking place
     */
    readonly channelId: string;
}

/**
 * Request DTO for player movement action
 */
export interface PlayerMovementRequestDto {
    /**
     * The ID of the channel/room where the game is taking place
     */
    readonly channelId: string;

    /**
     * The destination position the player wants to move to
     */
    readonly destination: PositionDto;
}

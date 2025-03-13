import { Position } from '@app/interfaces/position.interface';
import { PositionDto } from '@common/dto/shared/position.dto';

/**
 * Converts a PositionDto object from the server to a client Position interface.
 */
export function dtoToPosition(dto: PositionDto): Position {
    return {
        row: dto.row,
        col: dto.col,
    };
}

/**
 * Converts a client Position interface to a PositionDto for server communication.
 */
export function positionToDto(position: Position): PositionDto {
    return {
        row: position.row,
        col: position.col,
    };
}

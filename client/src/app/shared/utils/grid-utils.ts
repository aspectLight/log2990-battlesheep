import { Position } from '@app/shared/interfaces/common/position.interface';
import { GameSizeConverter } from '@app/shared/utils/game-size.converter';
import { GameSize } from '@common/enums/game-size.enum';

function getCanvasCoordinates(clientX: number, clientY: number, canvas: HTMLCanvasElement): { x: number; y: number } {
    const rect = canvas.getBoundingClientRect();
    return {
        x: clientX - rect.left,
        y: clientY - rect.top,
    };
}

function normalizeCoordinates(canvasX: number, canvasY: number, canvas: HTMLCanvasElement): { x: number; y: number } {
    return {
        x: canvasX / canvas.width,
        y: canvasY / canvas.height,
    };
}

function calculateGridPosition(normalizedX: number, normalizedY: number, gameSize: GameSize): Position {
    const gridSize = GameSizeConverter.toNumber(gameSize);
    return {
        col: Math.max(0, Math.min(Math.floor(normalizedX * gridSize), gridSize - 1)),
        row: Math.max(0, Math.min(Math.floor(normalizedY * gridSize), gridSize - 1)),
    };
}

export function calculateGridIndex(clientX: number, clientY: number, canvas: HTMLCanvasElement, gameSize: GameSize): Position {
    const canvasCoords = getCanvasCoordinates(clientX, clientY, canvas);
    const normalizedCoords = normalizeCoordinates(canvasCoords.x, canvasCoords.y, canvas);
    return calculateGridPosition(normalizedCoords.x, normalizedCoords.y, gameSize);
}

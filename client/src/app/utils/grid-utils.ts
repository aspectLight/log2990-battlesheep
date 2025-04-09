import { GAME_SIZE_MAP } from '@app/constants/game-size.constants';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { GameSize } from '@common/enums/game-size.enum';

function getCanvasCoordinates(clientX: number, clientY: number, canvas: HTMLCanvasElement): { x: number; y: number } {
    const rect = canvas.getBoundingClientRect();
    return {
        x: clientX - rect.left,
        y: clientY - rect.top,
    };
}

function normalizeCoordinates(canvasX: number, canvasY: number, canvas: HTMLCanvasElement): { x: number; y: number } {
    const displayWidth = canvas.clientWidth || canvas.width;
    const displayHeight = canvas.clientHeight || canvas.height;

    return {
        x: canvasX / displayWidth,
        y: canvasY / displayHeight,
    };
}

function calculateGridPosition(normalizedX: number, normalizedY: number, gameSize: GameSize): Position {
    const gridSize = GAME_SIZE_MAP[gameSize];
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

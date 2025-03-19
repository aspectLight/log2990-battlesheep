import { Injectable } from '@angular/core';
import { Position } from '@app/interfaces/game.interface';

export interface PathResult {
    path: Position[];
    cost: number;
}

interface QueueItem {
    pos: Position;
    cost: number;
}

interface PathfindingData {
    visitedPositions: Set<string>;
    costToReach: Map<string, number>;
    previousPosition: Map<string, Position>;
    queue: QueueItem[];
}

@Injectable({
    providedIn: 'root',
})
export class PathCalculationService {
    findShortestPath(start: Position, destination: Position, validPositions: Position[]): PathResult {
        if (this.isSamePosition(start, destination)) {
            return { path: [start], cost: 0 };
        }

        if (!this.isPositionInArray(destination, validPositions)) {
            return { path: [], cost: Infinity };
        }

        const pathfindingData: PathfindingData = {
            visitedPositions: new Set<string>(),
            costToReach: new Map<string, number>(),
            previousPosition: new Map<string, Position>(),
            queue: [{ pos: start, cost: 0 }],
        };

        const found = this.runDijkstra(start, destination, validPositions, pathfindingData);

        if (!found) {
            return { path: [], cost: Infinity };
        }

        const path = this.reconstructPath(start, destination, pathfindingData.previousPosition);
        const cost = path.length - 1;

        return { path, cost };
    }

    private isPositionInArray(position: Position, positions: Position[]): boolean {
        return positions.some((pos) => this.isSamePosition(pos, position));
    }

    private runDijkstra(start: Position, destination: Position, validPositions: Position[], pathfindingData: PathfindingData): boolean {
        const { visitedPositions, costToReach, queue } = pathfindingData;

        const directions = [
            { row: -1, col: 0 },
            { row: 0, col: 1 },
            { row: 1, col: 0 },
            { row: 0, col: -1 },
        ];

        const startKey = this.getPositionKey(start);
        costToReach.set(startKey, 0);

        while (queue.length > 0) {
            queue.sort((a, b) => a.cost - b.cost);

            const current = queue.shift();
            if (!current) continue;

            const currentPos = current.pos;
            const currentKey = this.getPositionKey(currentPos);

            if (visitedPositions.has(currentKey) && currentKey !== startKey) {
                continue;
            }

            visitedPositions.add(currentKey);

            if (this.isSamePosition(currentPos, destination)) {
                return true;
            }

            const currentCost = costToReach.get(currentKey) ?? 0;

            for (const dir of directions) {
                const nextPos: Position = {
                    row: currentPos.row + dir.row,
                    col: currentPos.col + dir.col,
                };

                const nextKey = this.getPositionKey(nextPos);

                if (visitedPositions.has(nextKey)) {
                    continue;
                }

                if (!this.isSamePosition(nextPos, destination) && !this.isPositionInArray(nextPos, validPositions)) {
                    continue;
                }

                const totalCost = currentCost + 1;

                const existingCost = costToReach.get(nextKey);
                if (existingCost === undefined || totalCost < existingCost) {
                    costToReach.set(nextKey, totalCost);
                    pathfindingData.previousPosition.set(nextKey, currentPos);
                    queue.push({ pos: nextPos, cost: totalCost });
                }
            }
        }

        return false;
    }

    private reconstructPath(start: Position, destination: Position, previousPosition: Map<string, Position>): Position[] {
        const path: Position[] = [];
        let current = destination;
        path.unshift(current);

        while (!this.isSamePosition(current, start)) {
            const currentKey = this.getPositionKey(current);
            const prev = previousPosition.get(currentKey);
            if (!prev) {
                break;
            }
            path.unshift(prev);
            current = prev;
        }

        return path;
    }

    private getPositionKey(position: Position): string {
        return `${position.row},${position.col}`;
    }

    private isSamePosition(pos1: Position, pos2: Position): boolean {
        return pos1.row === pos2.row && pos1.col === pos2.col;
    }
}

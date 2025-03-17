import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { TerrainTile } from '@app/modules/live-session/models/world-map.model';
import { Injectable } from '@nestjs/common';
import { PathAnalyzerService } from './path-analyzer.service';
import { PathFindingAlgorithmService, ShortestPathParams } from './path-finding-algorithm.service';

@Injectable()
export class PathFinderService {
    constructor(
        private readonly pathAnalyzer: PathAnalyzerService,
        private readonly pathFinder: PathFindingAlgorithmService,
    ) {}

    findShortestPath(params: ShortestPathParams): GridCoordinate[] {
        const result = this.pathFinder.findShortestPath(params);
        return result.path;
    }

    calculateMovementCost(position: GridCoordinate, terrain: TerrainTile[][]): number {
        return this.pathAnalyzer.calculateMovementCost(position, terrain);
    }
}

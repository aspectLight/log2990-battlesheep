import { BasePositioned, IdentifiableObject } from '@app/interfaces/core/base.interface';
import { SessionParticipant } from '@app/interfaces/player/player-state.interface';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { Observable } from 'rxjs';
import { TerrainTile } from './terrain.interface';

export interface WorldObject extends IdentifiableObject, BasePositioned {
    type: string;
}

export interface WorldMapData {
    terrain: TerrainTile[][];
    objects: WorldObject[];
    participants: SessionParticipant[];
}

export interface GameDisplay {
    readonly id: string;
    readonly name: string;
    readonly mode: GameMode;
    readonly size: GameSize;
    readonly description: string;
    readonly mapImageUrl: string;
    readonly lastModified: Date;
    visibility: boolean;
}

export interface GameVisibilityAction {
    gameId: string;
    currentVisibility: boolean;
}

export type GameAction = () => Observable<unknown>;

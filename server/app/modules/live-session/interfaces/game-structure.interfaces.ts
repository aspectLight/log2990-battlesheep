import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { ParticipantInitialState, SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { GameInitializationResponseDto } from '@common/dtos/game-event.dto';
import { GameSize } from '@common/enums/game-size.enum';

export interface TerrainData {
    tiles?: TerrainTile[][];
    terrain?: TerrainTile[][];
}

export interface ObjectsData {
    items?: WorldObject[];
    objects?: WorldObject[];
}

export interface ResultStatus {
    success: boolean;
}

export interface IdentifiableSession {
    channelId: string;
}

export interface ParticipantData {
    participants: SessionParticipant[];
}

export interface SpawnPointData {
    spawnPoints?: readonly GridCoordinate[];
    usedSpawnPoints?: GridCoordinate[];
}

export interface SizedGame {
    size: GameSize;
}

export interface GameTemplate extends SizedGame, ObjectsData {
    readonly size: GameSize;
    readonly tiles: TerrainTile[][];
    readonly items: WorldObject[];
}

export interface WorldMapContext extends TerrainData {
    terrain: TerrainTile[][];
    objects: WorldObject[];
}

export interface TransitionResult extends ResultStatus {
    readonly success: boolean;
    readonly initResponse?: GameInitializationResponseDto;
}

export interface SessionPreparationParams extends IdentifiableSession, SpawnPointData {
    hostId: string;
    participantsInitialState: readonly ParticipantInitialState[];
    gameTemplate: GameTemplate;
}

export interface WorldObjectPreparationParams extends SpawnPointData {
    gameTemplateItems: WorldObject[];
}

export interface StateInitParams extends ParticipantData {
    firstPlayerId: string;
    participantCount: number;
}

export interface WorldMapCreationParams extends SizedGame {
    size: GameSize;
    terrain: TerrainTile[][];
    worldObjects: WorldObject[];
}

export interface ParticipantsWithSpawns extends ParticipantData, SpawnPointData {}

export interface ParticipantSpawnCreationParams extends SpawnPointData {
    initialStates: readonly ParticipantInitialState[];
    availableSpawnPoints: GridCoordinate[];
}

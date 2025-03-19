import { GameModule } from '@app/modules/game/game.module';
import { Game, gameSchema } from '@app/modules/game/models/game.schema';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

/**
 * LiveSessionModule handles all functionality related to real-time game sessions.
 *
 * Architecture Note:
 * We considered splitting this into multiple modules (e.g., PlayerModule, PathfindingModule, GatewayModule),
 * but this approach would introduce complexity with inter-module communication and potential dependency
 * issues. Keeping everything in a single module provides a simpler solution while maintaining clear
 * internal organization through logical grouping of services and components.
 */

import { AvatarClaimGateway } from './gateways/avatar-claim/avatar-claim.gateway';
import { CharacterCreationGateway } from './gateways/character-creation/character-creation.gateway';
import { CombatLifecycleGateway } from './gateways/combat-lifecycle/combat-lifecycle.gateway';
import { DebugModeGateway } from './gateways/debug-mode/debug-mode.gateway';
import { GameEndGateway } from './gateways/game-end/game-end.gateway';
import { GameTurnGateway } from './gateways/game-turn/game-turn.gateway';
import { PlayerAbandonmentGateway } from './gateways/player-abandonment/player-abandonment.gateway';
import { PlayerAttributeGateway } from './gateways/player-attribute/player-attribute.gateway';
import { PlayerDisconnectGateway } from './gateways/player-disconnect/player-disconnect.gateway';
import { PlayerPositionGateway } from './gateways/player-position/player-position.gateway';
import { PlayerTurnGateway } from './gateways/player-turn/player-turn.gateway';
import { RoomCreationGateway } from './gateways/room-creation/room-creation.gateway';
import { RoomJoinGateway } from './gateways/room-join/room-join.gateway';
import { RoomLockGateway } from './gateways/room-locker/room-lock.gateway';
import { RoomManagementGateway } from './gateways/room-management/room-management.gateway';
import { SessionTransitionGateway } from './gateways/session-transition/session-transition.gateway';
import { TimerGateway } from './gateways/timer/timer.gateway';
import { WorldGridGateway } from './gateways/world-grid/world-grid.gateway';
import { AccessCodeService } from './services/access-code.service';
import { AvatarManagerService } from './services/avatar-manager.service';
import { ClientRoomMappingService } from './services/client-room-mapping.service';
import { CombatService } from './services/combat.service';
import { EventBusService } from './services/event-bus.service';
import { GameStateManager } from './services/game-state-manager.service';
import { GatewayServicesConfig } from './services/gateway-services.config';
import { GridPositionService } from './services/grid-position.service';
import { LiveSessionFactory } from './services/live-session-factory.service';
import { LiveSessionOrchestrator } from './services/live-session-orchestrator.service';
import { LobbyBroadcastService } from './services/lobby-broadcast.service';
import { MovementAnimationService } from './services/movement-animation.service';
import { MovementCalculatorService } from './services/movement-calculator.service';
import { NameManagerService } from './services/name-manager.service';
import { PathAnalyzerService } from './services/path-analyzer.service';
import { PathFinderService } from './services/path-finder-facade.service';
import { PathFindingAlgorithmService } from './services/path-finding-algorithm.service';
import { PlayerAbandonmentService } from './services/player-abandonment.service';
import { PlayerCleanupService } from './services/player-cleanup.service';
import { PlayerDtoMapperService } from './services/player-dto-mapper.service';
import { PlayerManager } from './services/player-manager.service';
import { PlayerMovementCoreService } from './services/player-movement-core.service';
import { PlayerMovementFacadeService } from './services/player-movement-facade.service';
import { SessionDependencies } from './services/session-dependencies.service';
import { SessionFactoryService } from './services/session-factory.service';
import { SessionRegistryService } from './services/session-registry.service';
import { SessionTransitionService } from './services/session-transition.service';
import { TimerService } from './services/timer.service';
import { TurnHandlerService } from './services/turn-handler.service';
import { WaitingRoomService } from './services/waiting-room.service';

const CORE_SERVICES = [EventBusService, AccessCodeService, SessionRegistryService, SessionFactoryService, SessionDependencies];

const ORCHESTRATION_SERVICES = [
    LiveSessionFactory,
    LiveSessionOrchestrator,
    SessionTransitionService,
    GameStateManager,
    TimerService,
    TurnHandlerService,
];

const PLAYER_SERVICES = [AvatarManagerService, NameManagerService, PlayerManager, PlayerAbandonmentService];

const PATHFINDING_SERVICES = [GridPositionService, PathAnalyzerService, PathFindingAlgorithmService, PathFinderService];

const MOVEMENT_SERVICES = [
    MovementCalculatorService,
    PlayerMovementFacadeService,
    PlayerMovementCoreService,
    MovementAnimationService,
    CombatService,
];

const GATEWAY_SERVICES = [
    GatewayServicesConfig,
    WaitingRoomService,
    ClientRoomMappingService,
    LobbyBroadcastService,
    PlayerCleanupService,
    PlayerDtoMapperService,
];

const GATEWAYS = [
    CharacterCreationGateway,
    CombatLifecycleGateway,
    DebugModeGateway,
    GameEndGateway,
    GameTurnGateway,
    PlayerAbandonmentGateway,
    PlayerAttributeGateway,
    PlayerDisconnectGateway,
    PlayerPositionGateway,
    PlayerTurnGateway,
    RoomCreationGateway,
    RoomJoinGateway,
    RoomLockGateway,
    RoomManagementGateway,
    SessionTransitionGateway,
    TimerGateway,
    WorldGridGateway,
];

@Module({
    imports: [GameModule, MongooseModule.forFeature([{ name: Game.name, schema: gameSchema }])],
    providers: [
        ...CORE_SERVICES,
        ...ORCHESTRATION_SERVICES,
        ...PLAYER_SERVICES,
        ...PATHFINDING_SERVICES,
        ...MOVEMENT_SERVICES,
        ...GATEWAY_SERVICES,
        ...GATEWAYS,
        AvatarClaimGateway,
    ],
    exports: [
        ...CORE_SERVICES,
        ...ORCHESTRATION_SERVICES,
        ...PLAYER_SERVICES,
        ...PATHFINDING_SERVICES,
        ...MOVEMENT_SERVICES,
        ...GATEWAY_SERVICES,
        ...GATEWAYS,
    ],
})
export class LiveSessionModule {}

import { GameModule } from '@app/modules/game/game.module';
import { Game, gameSchema } from '@app/modules/game/models/game.schema';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AvatarClaimGateway } from './gateways/avatar-claim/avatar-claim.gateway';
import { CharacterCreationGateway } from './gateways/character-creation/character-creation.gateway';
import { ChatRoomGateway } from './gateways/chat-room/chat-room.gateway';
import { CombatEndGateway } from './gateways/combat-end/combat-end.gateway';
import { CombatTimerGateway } from './gateways/combat-timer/combat-timer.gateway';
import { CombatTurnGateway } from './gateways/combat-turn/combat-turn.gateway';
import { CombatGateway } from './gateways/combat/combat.gateway';
import { DebugModeGateway } from './gateways/debug-mode/debug-mode.gateway';
import { GameEndGateway } from './gateways/game-end/game-end.gateway';
import { GameTurnGateway } from './gateways/game-turn/game-turn.gateway';
import { GameplayActionGateway } from './gateways/gameplay-action/gameplay-action.gateway';
import { PlayerAbandonmentGateway } from './gateways/player-abandonment/player-abandonment.gateway';
import { PlayerAttributeGateway } from './gateways/player-attribute/player-attribute.gateway';
import { PlayerDisconnectGateway } from './gateways/player-disconnect/player-disconnect.gateway';
import { PlayerPositionGateway } from './gateways/player-position/player-position.gateway';
import { PlayerTurnGateway } from './gateways/player-turn/player-turn.gateway';
import { RoomCreationGateway } from './gateways/room-creation/room-creation.gateway';
import { RoomJoinGateway } from './gateways/room-join/room-join.gateway';
import { RoomLockGateway } from './gateways/room-lock/room-lock.gateway';
import { RoomManagementGateway } from './gateways/room-management/room-management.gateway';
import { SessionTransitionGateway } from './gateways/session-transition/session-transition.gateway';
import { TimerGateway } from './gateways/timer/timer.gateway';
import { WorldGridGateway } from './gateways/world-grid/world-grid.gateway';
import { AccessCodeService } from './services/access-code/access-code.service';
import { AvatarManagerService } from './services/avatar-manager/avatar-manager.service';
import { ClientRoomMappingService } from './services/client-room-mapping/client-room-mapping.service';
import { CombatActionService } from './services/combat-action/combat-action.service';
import { CombatTurnService } from './services/combat-turn/combat-turn.service';

import { PlayerItemPickupGateway } from './gateways/player-item-pickup/player-item-pickup.gateway';
import { CombatCalculationService } from './services/combat-calculation/combat-calculation.service';
import { CombatEventListenerService } from './services/combat-event-listener/combat-event-listener.service';
import { CombatFactory } from './services/combat-factory/combat-factory.service';
import { CombatLifecycleService } from './services/combat-lifecycle/combat-lifecycle.service';
import { CombatManager } from './services/combat-manager/combat-manager.service';
import { CombatOrchestratorService } from './services/combat-orchestrator/combat-orchestrator.service';
import { CombatTimerService } from './services/combat-timer/combat-timer.service';
import { DoorActionService } from './services/door-action/door-action.service';
import { EventBusService } from './services/event-bus/event-bus.service';
import { GameStateManager } from './services/game-state-manager/game-state-manager.service';
import { GameplayActionTrackerService } from './services/gameplay-action-tracker/gameplay-action-tracker.service';
import { GridPositionService } from './services/grid-position/grid-position.service';
import { ItemEffectService } from './services/item-effect/item-effect.service';
import { LiveSessionFactory } from './services/live-session-factory/live-session-factory.service';
import { LiveSessionOrchestrator } from './services/live-session-orchestrator/live-session-orchestrator.service';
import { LobbyManagementService } from './services/lobby-management/lobby-management.service';
import { MovementAnimationService } from './services/movement-animation/movement-animation.service';
import { MovementCalculatorService } from './services/movement-calculator/movement-calculator.service';
import { NameManagerService } from './services/name-manager/name-manager.service';
import { PathAnalyzerService } from './services/path-analyzer/path-analyzer.service';
import { PathFindingAlgorithmService } from './services/path-finding-algorithm/path-finding-algorithm.service';
import { PlayerAbandonmentService } from './services/player-abandonment/player-abandonment.service';
import { PlayerDtoMapperService } from './services/player-dto-mapper/player-dto-mapper.service';
import { PlayerInventoryDropService } from './services/player-inventory-drop/player-inventory-drop.service';
import { PlayerItemPickupService } from './services/player-inventory-pickup/player-inventory-pickup.service';
import { PlayerManager } from './services/player-manager/player-manager.service';
import { PlayerMovementCoreService } from './services/player-movement-core/player-movement-core.service';
import { PlayerMovementFacadeService } from './services/player-movement-facade/player-movement-facade.service';
import { PlayerRespawnService } from './services/player-respawn/player-respawn.service';
import { PlayerWaitingService } from './services/player-waiting/player-waiting.service';
import { SessionFactoryService } from './services/session-factory/session-factory.service';
import { SessionRegistryService } from './services/session-registry/session-registry.service';
import { SessionTransitionService } from './services/session-transition/session-transition.service';
import { TimerService } from './services/timer/timer.service';
import { TurnConditionService } from './services/turn-condition/turn-condition.service';
import { TurnTransitionService } from './services/turn-transition/turn-transition.service';
import { WaitingRoomService } from './services/waiting-room/waiting-room.service';

const CORE_SERVICES = [
    EventBusService,
    AccessCodeService,
    SessionRegistryService,
    SessionFactoryService,
    ClientRoomMappingService,
    PlayerDtoMapperService,
];

const ORCHESTRATION_SERVICES = [
    LiveSessionFactory,
    LiveSessionOrchestrator,
    SessionTransitionService,
    GameStateManager,
    TimerService,
    TurnTransitionService,
    TurnConditionService,
];

const LOBBY_SERVICES = [LobbyManagementService, PlayerWaitingService, WaitingRoomService];

const PLAYER_SERVICES = [
    AvatarManagerService,
    NameManagerService,
    PlayerManager,
    PlayerAbandonmentService,
    PlayerItemPickupService,
    PlayerInventoryDropService,
    ItemEffectService,
];

const MOVEMENT_SERVICES = [
    GridPositionService,
    PathAnalyzerService,
    PathFindingAlgorithmService,
    MovementCalculatorService,
    MovementAnimationService,
    PlayerMovementCoreService,
    PlayerMovementFacadeService,
];

const GAMEPLAY_SERVICES = [GameplayActionTrackerService, DoorActionService];

const COMBAT_SERVICES = [
    CombatFactory,
    CombatManager,
    CombatOrchestratorService,
    CombatLifecycleService,
    CombatTurnService,
    CombatTimerService,
    CombatActionService,
    CombatCalculationService,
    CombatEventListenerService,
    PlayerRespawnService,
];

const ROOM_GATEWAYS = [
    RoomCreationGateway,
    RoomJoinGateway,
    RoomLockGateway,
    RoomManagementGateway,
    AvatarClaimGateway,
    CharacterCreationGateway,
    ChatRoomGateway,
];

const PLAYER_GATEWAYS = [
    PlayerAbandonmentGateway,
    PlayerAttributeGateway,
    PlayerDisconnectGateway,
    PlayerPositionGateway,
    PlayerTurnGateway,
    PlayerItemPickupGateway,
];

const GAME_GATEWAYS = [
    GameEndGateway,
    GameTurnGateway,
    GameplayActionGateway,
    SessionTransitionGateway,
    TimerGateway,
    WorldGridGateway,
    DebugModeGateway,
];

const COMBAT_GATEWAYS = [CombatGateway, CombatEndGateway, CombatTimerGateway, CombatTurnGateway];

@Module({
    imports: [GameModule, MongooseModule.forFeature([{ name: Game.name, schema: gameSchema }])],
    providers: [
        ...CORE_SERVICES,
        ...ORCHESTRATION_SERVICES,
        ...LOBBY_SERVICES,
        ...PLAYER_SERVICES,
        ...MOVEMENT_SERVICES,
        ...GAMEPLAY_SERVICES,
        ...COMBAT_SERVICES,
        ...ROOM_GATEWAYS,
        ...PLAYER_GATEWAYS,
        ...GAME_GATEWAYS,
        ...COMBAT_GATEWAYS,
    ],
    exports: [
        ...CORE_SERVICES,
        ...ORCHESTRATION_SERVICES,
        ...LOBBY_SERVICES,
        ...PLAYER_SERVICES,
        ...MOVEMENT_SERVICES,
        ...GAMEPLAY_SERVICES,
        ...COMBAT_SERVICES,
        ...ROOM_GATEWAYS,
        ...PLAYER_GATEWAYS,
        ...GAME_GATEWAYS,
        ...COMBAT_GATEWAYS,
    ],
})
export class LiveSessionModule {}

import { GameModule } from '@app/modules/game/game.module';
import { Game, gameSchema } from '@app/modules/game/models/game.schema';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CharacterSetupGateway } from './gateways/character-setup.gateway';
import { CombatLifecycleGateway } from './gateways/combat-lifecycle.gateway';
import { GameStateGateway } from './gateways/game-state.gateway';
import { PlayerAbandonmentGateway } from './gateways/player-abandonment.gateway';
import { PlayerAttributeGateway } from './gateways/player-attribute.gateway';
import { PlayerPositionGateway } from './gateways/player-position.gateway';
import { PlayerTurnGateway } from './gateways/player-turn.gateway';
import { TimerGateway } from './gateways/timer.gateway';
import { WaitingRoomGateway } from './gateways/waiting-room.gateway';
import { WorldGridGateway } from './gateways/world-grid.gateway';
import { AccessCodeService } from './services/access-code.service';
import { AvatarManagerService } from './services/avatar-manager.service';
import { CombatService } from './services/combat.service';
import { EventBusService } from './services/event-bus.service';
import { GameStateManager } from './services/game-state-manager.service';
import { LiveSessionFactory } from './services/live-session-factory.service';
import { LiveSessionOrchestrator } from './services/live-session-orchestrator.service';
import { MovementCalculationService } from './services/movement-calculation.service';
import { NameManagerService } from './services/name-manager.service';
import { PathFinderService } from './services/path-finder.service';
import { PlayerAbandonmentService } from './services/player-abandonment.service';
import { PlayerManager } from './services/player-manager.service';
import { PlayerMovementService } from './services/player-movement.service';
import { SessionDependencies } from './services/session-dependencies.service';
import { SessionFactoryService } from './services/session-factory.service';
import { SessionGatewayUtilsService } from './services/session-gateway-utils.service';
import { SessionRegistryService } from './services/session-registry.service';
import { SessionTransitionService } from './services/session-transition.service';
import { TimerService } from './services/timer.service';
import { TurnHandlerService } from './services/turn-handler.service';
import { WaitingRoomService } from './services/waiting-room.service';

/**
 * Module responsible for live game session functionality
 * Handles session creation, player management, and real-time game state
 * Also provides event constants used throughout the application
 */
@Module({
    imports: [GameModule, MongooseModule.forFeature([{ name: Game.name, schema: gameSchema }])],
    providers: [
        // Core services
        EventBusService,
        AccessCodeService,
        SessionRegistryService,

        // Player management
        AvatarManagerService,
        NameManagerService,
        SessionFactoryService,
        SessionDependencies,

        // Game orchestration
        LiveSessionFactory,
        LiveSessionOrchestrator,
        SessionTransitionService,

        // Game state management
        GameStateManager,
        TimerService,
        TurnHandlerService,

        // Player mechanics
        PlayerManager,
        PlayerAbandonmentService,

        // Movement and combat
        PathFinderService,
        MovementCalculationService,
        PlayerMovementService,
        CombatService,

        // Gateway utilities
        SessionGatewayUtilsService,
        WaitingRoomService,

        // Gateways
        GameStateGateway,
        PlayerAbandonmentGateway,
        PlayerPositionGateway,
        CombatLifecycleGateway,
        TimerGateway,
        WorldGridGateway,
        PlayerTurnGateway,
        WaitingRoomGateway,
        CharacterSetupGateway,
        PlayerAttributeGateway,
    ],
    exports: [
        LiveSessionFactory,
        LiveSessionOrchestrator,
        PlayerManager,
        TimerService,
        TurnHandlerService,
        SessionTransitionService,
        SessionRegistryService,
        AccessCodeService,
        EventBusService,
    ],
})
export class LiveSessionModule {}

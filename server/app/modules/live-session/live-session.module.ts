import { GameModule } from '@app/modules/game/game.module';
import { Game, gameSchema } from '@app/modules/game/models/game.schema';
import { SessionModule } from '@app/modules/session/session.module';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CombatLifecycleGateway } from './gateways/combat-lifecycle.gateway';
import { GameStateGateway } from './gateways/game-state.gateway';
import { PlayerAbandonmentGateway } from './gateways/player-abandonment.gateway';
import { PlayerPositionGateway } from './gateways/player-position.gateway';
import { PlayerTurnGateway } from './gateways/player-turn.gateway';
import { TimerGateway } from './gateways/timer.gateway';
import { WorldGridGateway } from './gateways/world-grid.gateway';
import { CombatService } from './services/combat.service';
import { EventBusService } from './services/event-bus.service';
import { GameStateManager } from './services/game-state-manager.service';
import { LiveSessionFactory } from './services/live-session-factory.service';
import { LiveSessionOrchestrator } from './services/live-session-orchestrator.service';
import { MovementCalculationService } from './services/movement-calculation.service';
import { PathFinderService } from './services/path-finder.service';
import { PlayerAbandonmentService } from './services/player-abandonment.service';
import { PlayerManager } from './services/player-manager.service';
import { PlayerMovementService } from './services/player-movement.service';
import { TimerService } from './services/timer.service';
import { TurnHandlerService } from './services/turn-handler.service';

/**
 * Module responsible for live game session functionality
 * Handles session creation, player management, and real-time game state
 * Also provides event constants used throughout the application
 */
@Module({
    imports: [GameModule, SessionModule, MongooseModule.forFeature([{ name: Game.name, schema: gameSchema }])],
    providers: [
        CombatService,
        EventBusService,
        GameStateManager,
        LiveSessionFactory,
        LiveSessionOrchestrator,
        MovementCalculationService,
        PathFinderService,
        PlayerAbandonmentService,
        PlayerManager,
        PlayerMovementService,
        TimerService,
        TurnHandlerService,
        GameStateGateway,
        PlayerAbandonmentGateway,
        PlayerPositionGateway,
        CombatLifecycleGateway,
        TimerGateway,
        WorldGridGateway,
        PlayerTurnGateway,
    ],
    exports: [LiveSessionFactory, LiveSessionOrchestrator, PlayerManager, TimerService, TurnHandlerService],
})
export class LiveSessionModule {}

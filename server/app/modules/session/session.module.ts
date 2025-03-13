import { GameModule } from '@app/modules/game/game.module';
import { LiveSessionModule } from '@app/modules/live-session/live-session.module';
import { forwardRef, Logger, Module } from '@nestjs/common';
import { CharacterSetupGateway } from './gateways/character-setup.gateway';
import { WaitingRoomGateway } from './gateways/waiting-room.gateway';
import { AccessCodeService } from './services/access-code.service';
import { AvatarManagerService } from './services/avatar-manager.service';
import { NameManagerService } from './services/name-manager.service';
import { SessionDependencies } from './services/session-dependencies.service';
import { SessionFactoryService } from './services/session-factory.service';
import { SessionGatewayUtilsService } from './services/session-gateway-utils.service';
import { SessionRegistryService } from './services/session-registry.service';
import { SessionTransitionService } from './services/session-transition.service';
import { WaitingRoomService } from './services/waiting-room.service';

/**
 * Module for session management including character creation, waiting room, and game sessions
 */
@Module({
    imports: [GameModule, forwardRef(() => LiveSessionModule)],
    providers: [
        Logger,
        SessionRegistryService,
        AccessCodeService,
        AvatarManagerService,
        NameManagerService,
        SessionFactoryService,
        SessionDependencies,
        SessionGatewayUtilsService,
        SessionTransitionService,
        WaitingRoomService,
        WaitingRoomGateway,
        CharacterSetupGateway,
    ],
    exports: [SessionRegistryService, AccessCodeService, SessionTransitionService],
})
export class SessionModule {}

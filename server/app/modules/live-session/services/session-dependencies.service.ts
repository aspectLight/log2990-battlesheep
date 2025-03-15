import { AccessCodeService } from '@app/modules/live-session/services/access-code.service';
import { AvatarManagerService } from '@app/modules/live-session/services/avatar-manager.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
import { NameManagerService } from '@app/modules/live-session/services/name-manager.service';
import { SessionFactoryService } from '@app/modules/live-session/services/session-factory.service';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry.service';
import { forwardRef, Inject, Injectable } from '@nestjs/common';

/**
 * The SessionDependencies service acts as a centralized aggregator for all session-related services,
 * implementing a Facade design pattern to simplify dependency management.
 *
 * This service solves several architectural challenges:
 *
 * 1. Dependency Management: Provides a single injection point for multiple services,
 *    reducing constructor parameter bloat in consumers like gateways and controllers.
 *
 * 2. Service Cohesion: Groups logically related services together, making the codebase
 *    more maintainable and understandable.
 *
 * 3. Simplified Testing: Allows mock injection of a single dependencies object
 *    rather than requiring multiple individual service mocks.
 *
 * 4. Interface Consistency: Provides a consistent way to access session-related
 *    services throughout the application.
 *
 * By using this pattern, we avoid having many individual dependencies injected
 * into consumers like gateways, which would lead to large constructor parameter lists
 * and tightly coupled components.
 *
 * This service is primarily used by the session gateways (SessionGateway,
 * WaitingRoomGateway, CharacterSetupGateway) to access session-related
 * functionality through a clean, unified interface.
 */
@Injectable()
export class SessionDependencies {
    // eslint-disable-next-line max-params
    constructor(
        readonly accessCodeService: AccessCodeService,
        readonly avatarManager: AvatarManagerService,
        readonly nameManager: NameManagerService,
        readonly sessionRegistry: SessionRegistryService,
        readonly sessionFactory: SessionFactoryService,
        @Inject(forwardRef(() => LiveSessionOrchestrator))
        readonly liveSessionOrchestrator: LiveSessionOrchestrator,
    ) {}
}

import { Injectable } from '@nestjs/common';
import { ClientRoomMappingService } from './client-room-mapping.service';
import { LobbyBroadcastService } from './lobby-broadcast.service';
import { PlayerCleanupService } from './player-cleanup.service';
import { PlayerDtoMapperService } from './player-dto-mapper.service';

/**
 * The GatewayServicesConfig service acts as a centralized aggregator for all session-gateway-related services,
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
export class GatewayServicesConfig {
    constructor(
        readonly clientRoomMapping: ClientRoomMappingService,
        readonly lobbyBroadcast: LobbyBroadcastService,
        readonly playerCleanup: PlayerCleanupService,
        readonly playerDtoMapper: PlayerDtoMapperService,
    ) {}
}

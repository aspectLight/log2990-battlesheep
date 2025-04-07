import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { WorldObject } from '@app/modules/live-session/models/world-map.model';
import { ItemType } from '@common/enums/item.enum';

export interface SwapInventoryItemParams {
    channelId: string;
    player: SessionParticipant;
    itemToPickup: WorldObject;
    itemToDiscard: ItemType;
    position: GridCoordinate;
}

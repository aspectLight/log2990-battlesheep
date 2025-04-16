import { ITEM_ATTRIBUTE_EFFECTS, ITEM_TERRAIN_EFFECTS } from '@app/modules/live-session/constants/item-pickup.constants';
import {
    PlayerAttributesUpdatedEvent,
    PlayerItemDropEvent,
    PlayerItemPickupEvent,
    PlayerPositionUpdatedEvent,
} from '@app/modules/live-session/events/event-payloads';
import { PlayerEventType } from '@app/modules/live-session/events/event-types';
import { EventSubscription } from '@app/modules/live-session/interfaces/events.interfaces';
import { AttributeEffect, ItemEffectsMap, TerrainEffect, TerrainEffectsMap } from '@app/modules/live-session/interfaces/game-mechanics.interfaces';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { Attribute } from '@common/enums/attribute.enum';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';

@Injectable()
export class ItemEffectService implements OnModuleInit, OnModuleDestroy {
    private readonly subscriberId = 'item-effect-service';
    private readonly eventSubscriptions = new Set<EventSubscription>();
    private readonly originalAttributes = new Map<string, Record<Attribute, number>>();
    private readonly playersWithWaterSwordWaterEffect = new Set<string>();
    private readonly playersWithIceShieldIceEffect = new Set<string>();
    private readonly logger = new Logger(ItemEffectService.name);

    private readonly itemEffects: ItemEffectsMap = ITEM_ATTRIBUTE_EFFECTS;

    private readonly terrainEffects: TerrainEffectsMap = {
        [ItemType.WaterSword]: {
            ...ITEM_TERRAIN_EFFECTS[ItemType.WaterSword],
            itemType: ItemType.WaterSword,
            playerEffectSet: this.playersWithWaterSwordWaterEffect,
        },
        [ItemType.IceShield]: {
            ...ITEM_TERRAIN_EFFECTS[ItemType.IceShield],
            itemType: ItemType.IceShield,
            playerEffectSet: this.playersWithIceShieldIceEffect,
        },
    };

    constructor(
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
        private readonly eventBus: EventBusService,
    ) {}

    onModuleInit(): void {
        this.subscribeToEvents();
    }

    onModuleDestroy(): void {
        this.cleanupEventListeners();
    }

    private subscribeToEvents(): void {
        this.eventSubscriptions.add(this.eventBus.on(PlayerEventType.ItemPickup, this.handleItemPickup.bind(this), this.subscriberId));
        this.eventSubscriptions.add(this.eventBus.on(PlayerEventType.PositionUpdated, this.handlePositionUpdated.bind(this), this.subscriberId));
        this.eventSubscriptions.add(this.eventBus.on(PlayerEventType.ItemDrop, this.handleItemDrop.bind(this), this.subscriberId));
    }

    private cleanupEventListeners(): void {
        this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
        this.eventSubscriptions.clear();
        this.eventBus.unsubscribeAll(this.subscriberId);
    }

    private handlePositionUpdated(event: PlayerPositionUpdatedEvent): void {
        const [session, player] = this.sessionOrchestrator.findSessionAndPlayer(event.channelId, event.playerId);
        if (!player || !session) {
            return;
        }

        this.updateTerrainEffects(event.channelId, player);
    }

    private updateTerrainEffects(channelId: string, player: SessionParticipant): void {
        if (player.inventory.includes(ItemType.WaterSword)) {
            this.updateTerrainEffect(channelId, player, this.terrainEffects[ItemType.WaterSword]);
        }

        if (player.inventory.includes(ItemType.IceShield)) {
            this.updateTerrainEffect(channelId, player, this.terrainEffects[ItemType.IceShield]);
        }
    }

    private updateTerrainEffect(channelId: string, player: SessionParticipant, effect: TerrainEffect): void {
        const playerTile = this.getPlayerTile(channelId, player);
        if (!playerTile) return;

        const playerKey = `${player.id}-${effect.effectKey}`;
        const isOnMatchingTile = playerTile.type === effect.tileType;
        const hasActiveEffect = effect.playerEffectSet.has(playerKey);

        if (isOnMatchingTile && !hasActiveEffect) {
            this.applyTerrainEffect(channelId, player, effect, playerKey);
        } else if (!isOnMatchingTile && hasActiveEffect) {
            this.removeTerrainEffect(channelId, player, effect, playerKey);
        }
    }

    private applyTerrainEffect(channelId: string, player: SessionParticipant, effect: TerrainEffect, playerKey: string): void {
        this.saveOriginalAttributes(playerKey, player);

        this.updatePlayerAttribute(player, effect.attribute, effect.value);
        this.emitAttributeUpdatedEvent(channelId, player.id, effect.attribute, player.attributes[effect.attribute]);

        effect.playerEffectSet.add(playerKey);
    }

    private removeTerrainEffect(channelId: string, player: SessionParticipant, effect: TerrainEffect, playerKey: string): void {
        const originalAttrs = this.originalAttributes.get(playerKey);
        if (!originalAttrs) return;

        const attributeDiff = originalAttrs[effect.attribute] - player.attributes[effect.attribute];

        player.attributes[effect.attribute] = originalAttrs[effect.attribute];
        player.maxAttributes[effect.attribute] += attributeDiff;

        this.emitAttributeUpdatedEvent(channelId, player.id, effect.attribute, player.attributes[effect.attribute]);

        effect.playerEffectSet.delete(playerKey);
        this.originalAttributes.delete(playerKey);
    }

    private getPlayerTile(channelId: string, player: SessionParticipant): { type: TileType } | null {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session?.worldMap?.terrain) return null;

        return session.worldMap.terrain[player.position.row]?.[player.position.col] ?? null;
    }

    private handleItemPickup(event: PlayerItemPickupEvent): void {
        if (!this.isValidItemType(event.itemType)) {
            return;
        }

        const [session, player] = this.sessionOrchestrator.findSessionAndPlayer(event.channelId, event.playerId);
        if (!player || !session) {
            return;
        }

        this.applyItemEffect(event.channelId, player, event.itemType);
        this.checkAndApplyTerrainEffect(event.channelId, player, event.itemType);
    }

    private isValidItemType(itemType: ItemType): boolean {
        return [ItemType.Booster, ItemType.Potion, ItemType.WaterSword, ItemType.IceShield].includes(itemType);
    }

    private checkAndApplyTerrainEffect(channelId: string, player: SessionParticipant, itemType: ItemType): void {
        if (itemType === ItemType.WaterSword || itemType === ItemType.IceShield) {
            this.updateTerrainEffect(channelId, player, this.terrainEffects[itemType]);
        }
    }

    private applyItemEffect(channelId: string, player: SessionParticipant, itemType: ItemType): void {
        const playerKey = `${player.id}-${itemType}`;
        this.saveOriginalAttributes(playerKey, player);

        const effects = this.itemEffects[itemType];
        if (!effects || effects.length === 0) return;

        this.applyEffectsToPlayer(channelId, player, effects);
    }

    private saveOriginalAttributes(playerKey: string, player: SessionParticipant): void {
        if (!this.originalAttributes.has(playerKey)) {
            this.originalAttributes.set(playerKey, { ...player.attributes });
        }
    }

    private applyEffectsToPlayer(channelId: string, player: SessionParticipant, effects: AttributeEffect[]): void {
        effects.forEach((effect) => {
            this.updatePlayerAttribute(player, effect.attribute, effect.value);
            this.emitAttributeUpdatedEvent(channelId, player.id, effect.attribute, player.attributes[effect.attribute]);
        });
    }

    private updatePlayerAttribute(player: SessionParticipant, attribute: Attribute, value: number): void {
        player.attributes[attribute] += value;
        player.maxAttributes[attribute] += value;
    }

    private emitAttributeUpdatedEvent(channelId: string, playerId: string, attribute: Attribute, value: number): void {
        this.logger.log(`emitAttributeUpdatedEvent: ${JSON.stringify({ channelId, playerId, attribute, value })}`);
        const event: PlayerAttributesUpdatedEvent = {
            type: PlayerEventType.AttributeUpdated,
            channelId,
            playerId,
            attributeType: attribute,
            newValue: value,
        };

        this.eventBus.emit(PlayerEventType.AttributeUpdated, event);
    }

    private handleItemDrop(event: PlayerItemDropEvent): void {
        this.logger.log(`handleItemDrop: ${JSON.stringify(event)}`);
        if (!this.isValidItemType(event.itemType)) {
            return;
        }

        const [session, player] = this.sessionOrchestrator.findSessionAndPlayer(event.channelId, event.playerId);
        if (!player || !session) {
            return;
        }

        this.removeItemEffect(event.channelId, player, event.itemType);
        this.removeTerrainEffectByItem(event.channelId, player, event.itemType);
    }

    private removeItemEffect(channelId: string, player: SessionParticipant, itemType: ItemType): void {
        const playerKey = `${player.id}-${itemType}`;
        const originalAttributes = this.originalAttributes.get(playerKey);
        if (!originalAttributes) return;

        const effects = this.itemEffects[itemType];
        if (!effects || effects.length === 0) return;

        effects.forEach((effect) => {
            const attributeDiff = originalAttributes[effect.attribute] - player.attributes[effect.attribute];
            player.attributes[effect.attribute] = originalAttributes[effect.attribute];
            player.maxAttributes[effect.attribute] += attributeDiff;

            this.emitAttributeUpdatedEvent(channelId, player.id, effect.attribute, player.attributes[effect.attribute]);
        });

        this.originalAttributes.delete(playerKey);
    }

    private removeTerrainEffectByItem(channelId: string, player: SessionParticipant, itemType: ItemType): void {
        if (itemType === ItemType.WaterSword || itemType === ItemType.IceShield) {
            const effect = this.terrainEffects[itemType];
            const playerKey = `${player.id}-${effect.effectKey}`;

            if (effect.playerEffectSet.has(playerKey)) {
                this.removeTerrainEffect(channelId, player, effect, playerKey);
            }
        }
    }
}

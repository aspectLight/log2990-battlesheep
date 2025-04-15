import { PlayerAttributesUpdatedEvent, PlayerItemPickupEvent, PlayerPositionUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { PlayerEventType } from '@app/modules/live-session/events/event-types';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { Attribute } from '@common/enums/attribute.enum';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';

// Define a custom event for item removal since it's not in the standard events
interface PlayerItemRemovedEvent {
    type: string;
    channelId: string;
    playerId: string;
    itemType: ItemType;
}

/**
 * Service to handle specific item effects:
 * - Booster: +2 health, +1 attack
 * - Potion: +2 defense, -1 attack
 * - WaterSword: +2 attack when on water tile
 */
@Injectable()
export class ItemEffectService implements OnModuleInit, OnModuleDestroy {
    private readonly subscriberId = 'item-effect-service';
    private readonly logger = new Logger(ItemEffectService.name);

    // Store player's original attributes before item effects
    private readonly originalAttributes = new Map<string, Record<Attribute, number>>();

    // Track players with active WaterSword on water effects
    private readonly playersWithWaterSwordWaterEffect = new Set<string>();

    // Track players with active IceShield on ice effects
    private readonly playersWithIceShieldIceEffect = new Set<string>();

    // Define item effects
    private readonly itemEffects = {
        [ItemType.Booster]: [
            { attribute: Attribute.Health, value: 2 },
            { attribute: Attribute.Attack, value: 1 },
        ],
        [ItemType.Potion]: [
            { attribute: Attribute.Defense, value: 2 },
            { attribute: Attribute.Attack, value: -1 },
        ],
        [ItemType.WaterSword]: [], // Le WaterSword n'a pas d'effet de base, mais un effet conditionnel (voir applyItemEffect)
        [ItemType.IceShield]: [], // L'IceShield n'a pas d'effet de base, mais un effet conditionnel sur la glace
    };

    constructor(
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
        private readonly eventBus: EventBusService,
    ) {}

    onModuleInit(): void {
        this.setupEventListeners();
        this.logger.log('ItemEffectService initialized');
    }

    onModuleDestroy(): void {
        this.eventBus.unsubscribeAll(this.subscriberId);
        this.logger.log('ItemEffectService destroyed, unsubscribed from all events');
    }

    /**
     * Set up event listeners for item pickup and removal events
     */
    private setupEventListeners(): void {
        this.eventBus.on(PlayerEventType.ItemPickup, (event: PlayerItemPickupEvent) => this.handleItemPickup(event), this.subscriberId);

        // For item removal, we need to listen to a custom event or create one
        // We'll use a custom event name since there isn't a standard ItemRemoved event
        // @ts-expect-error - Utilisation d'un événement personnalisé non défini dans GameEventType
        this.eventBus.on('PLAYER_ITEM_REMOVED', (event: PlayerItemRemovedEvent) => this.handleItemRemoved(event), this.subscriberId);

        // Écouter les changements de position pour les effets conditionnels (comme WaterSword sur l'eau)
        this.eventBus.on(
            PlayerEventType.PositionUpdated,
            (event: PlayerPositionUpdatedEvent) => this.handlePositionUpdated(event),
            this.subscriberId,
        );
    }

    /**
     * Handle position update events to apply conditional effects
     */
    private handlePositionUpdated(event: PlayerPositionUpdatedEvent): void {
        const session = this.sessionOrchestrator.getSession(event.channelId);
        if (!session) {
            return;
        }

        const player = session.participants.find((p) => p.id === event.playerId);
        if (!player) {
            return;
        }

        // Vérifier si le joueur possède un WaterSword
        if (player.inventory.includes(ItemType.WaterSword)) {
            // Appliquer ou retirer l'effet en fonction du type de tuile
            this.updateWaterSwordWaterEffect(event.channelId, player);
        }

        // Vérifier si le joueur possède un IceShield
        if (player.inventory.includes(ItemType.IceShield)) {
            // Appliquer ou retirer l'effet en fonction du type de tuile
            this.updateIceShieldIceEffect(event.channelId, player);
        }
    }

    /**
     * Update WaterSword water effect based on player's position
     */
    private updateWaterSwordWaterEffect(channelId: string, player: SessionParticipant): void {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session?.worldMap?.terrain) return;

        // Récupérer la tuile sur laquelle se trouve le joueur
        const playerTile = session.worldMap.terrain[player.position.row]?.[player.position.col];
        if (!playerTile) return;

        const playerKey = `${player.id}-water-sword`;
        const isOnWater = playerTile.type === TileType.Water;
        const hasActiveEffect = this.playersWithWaterSwordWaterEffect.has(playerKey);

        // Si le joueur est sur l'eau et n'a pas déjà l'effet, l'appliquer
        if (isOnWater && !hasActiveEffect) {
            // Stocker les attributs originaux si ce n'est pas déjà fait
            if (!this.originalAttributes.has(playerKey)) {
                this.originalAttributes.set(playerKey, { ...player.attributes });
            }

            // Appliquer le bonus d'attaque
            player.attributes[Attribute.Attack] += 2;
            // Mettre à jour également maxAttributes
            player.maxAttributes[Attribute.Attack] += 2;

            this.emitAttributeUpdatedEvent(channelId, player.id, Attribute.Attack, player.attributes[Attribute.Attack]);
            this.playersWithWaterSwordWaterEffect.add(playerKey);

            this.logger.debug(`Applied WaterSword water effect for player ${player.id} (+2 attack)`);
        }
        // Si le joueur n'est plus sur l'eau mais a toujours l'effet actif, le retirer
        else if (!isOnWater && hasActiveEffect) {
            const originalAttrs = this.originalAttributes.get(playerKey);
            if (originalAttrs) {
                // Calculer la différence pour mettre à jour maxAttributes
                const attackDiff = originalAttrs[Attribute.Attack] - player.attributes[Attribute.Attack];

                // Restaurer l'attribut d'attaque
                player.attributes[Attribute.Attack] = originalAttrs[Attribute.Attack];
                // Mettre à jour maxAttributes
                player.maxAttributes[Attribute.Attack] += attackDiff;

                this.emitAttributeUpdatedEvent(channelId, player.id, Attribute.Attack, player.attributes[Attribute.Attack]);

                // Supprimer le marqueur d'effet actif et les attributs originaux
                this.playersWithWaterSwordWaterEffect.delete(playerKey);
                this.originalAttributes.delete(playerKey);

                this.logger.debug(`Removed WaterSword water effect for player ${player.id} (no longer on water)`);
            }
        }
    }

    /**
     * Update IceShield ice effect based on player's position
     */
    private updateIceShieldIceEffect(channelId: string, player: SessionParticipant): void {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session?.worldMap?.terrain) return;

        // Récupérer la tuile sur laquelle se trouve le joueur
        const playerTile = session.worldMap.terrain[player.position.row]?.[player.position.col];
        if (!playerTile) return;

        const playerKey = `${player.id}-ice-shield`;
        const isOnIce = playerTile.type === TileType.Ice;
        const hasActiveEffect = this.playersWithIceShieldIceEffect.has(playerKey);

        // Si le joueur est sur la glace et n'a pas déjà l'effet, l'appliquer
        if (isOnIce && !hasActiveEffect) {
            // Stocker les attributs originaux si ce n'est pas déjà fait
            if (!this.originalAttributes.has(playerKey)) {
                this.originalAttributes.set(playerKey, { ...player.attributes });
            }

            // Appliquer le bonus de défense
            player.attributes[Attribute.Defense] += 2;
            // Mettre à jour également maxAttributes
            player.maxAttributes[Attribute.Defense] += 2;

            this.emitAttributeUpdatedEvent(channelId, player.id, Attribute.Defense, player.attributes[Attribute.Defense]);
            this.playersWithIceShieldIceEffect.add(playerKey);

            this.logger.debug(`Applied IceShield ice effect for player ${player.id} (+2 defense)`);
        }
        // Si le joueur n'est plus sur la glace mais a toujours l'effet actif, le retirer
        else if (!isOnIce && hasActiveEffect) {
            const originalAttrs = this.originalAttributes.get(playerKey);
            if (originalAttrs) {
                // Calculer la différence pour mettre à jour maxAttributes
                const defenseDiff = originalAttrs[Attribute.Defense] - player.attributes[Attribute.Defense];

                // Restaurer l'attribut de défense
                player.attributes[Attribute.Defense] = originalAttrs[Attribute.Defense];
                // Mettre à jour maxAttributes
                player.maxAttributes[Attribute.Defense] += defenseDiff;

                this.emitAttributeUpdatedEvent(channelId, player.id, Attribute.Defense, player.attributes[Attribute.Defense]);

                // Supprimer le marqueur d'effet actif et les attributs originaux
                this.playersWithIceShieldIceEffect.delete(playerKey);
                this.originalAttributes.delete(playerKey);

                this.logger.debug(`Removed IceShield ice effect for player ${player.id} (no longer on ice)`);
            }
        }
    }

    /**
     * Handle item pickup events, applying effects for supported items
     */
    private handleItemPickup(event: PlayerItemPickupEvent): void {
        if (![ItemType.Booster, ItemType.Potion, ItemType.WaterSword, ItemType.IceShield].includes(event.itemType)) {
            return;
        }

        const session = this.sessionOrchestrator.getSession(event.channelId);
        if (!session) {
            this.logger.warn(`Session ${event.channelId} not found for item effect`);
            return;
        }

        const player = session.participants.find((p) => p.id === event.playerId);
        if (!player) {
            this.logger.warn(`Player ${event.playerId} not found in session ${event.channelId}`);
            return;
        }

        this.applyItemEffect(event.channelId, player, event.itemType);

        // Si c'est un WaterSword, vérifier s'il faut appliquer l'effet d'eau immédiatement
        if (event.itemType === ItemType.WaterSword) {
            this.updateWaterSwordWaterEffect(event.channelId, player);
        }

        // Si c'est un IceShield, vérifier s'il faut appliquer l'effet de glace immédiatement
        if (event.itemType === ItemType.IceShield) {
            this.updateIceShieldIceEffect(event.channelId, player);
        }
    }

    /**
     * Handle item removal events, removing effects for supported items
     */
    private handleItemRemoved(event: PlayerItemRemovedEvent): void {
        if (![ItemType.Booster, ItemType.Potion, ItemType.WaterSword, ItemType.IceShield].includes(event.itemType)) {
            return;
        }

        const session = this.sessionOrchestrator.getSession(event.channelId);
        if (!session) {
            this.logger.warn(`Session ${event.channelId} not found for item effect removal`);
            return;
        }

        const player = session.participants.find((p) => p.id === event.playerId);
        if (!player) {
            this.logger.warn(`Player ${event.playerId} not found in session ${event.channelId}`);
            return;
        }

        // Si c'est un WaterSword, retirer l'effet d'eau s'il est actif
        if (event.itemType === ItemType.WaterSword) {
            const playerKey = `${player.id}-water-sword`;
            if (this.playersWithWaterSwordWaterEffect.has(playerKey)) {
                const originalAttrs = this.originalAttributes.get(playerKey);
                if (originalAttrs) {
                    // Calculer la différence pour mettre à jour maxAttributes
                    const attackDiff = originalAttrs[Attribute.Attack] - player.attributes[Attribute.Attack];

                    // Restaurer l'attribut d'attaque
                    player.attributes[Attribute.Attack] = originalAttrs[Attribute.Attack];
                    // Mettre à jour maxAttributes
                    player.maxAttributes[Attribute.Attack] += attackDiff;

                    this.emitAttributeUpdatedEvent(event.channelId, player.id, Attribute.Attack, player.attributes[Attribute.Attack]);

                    // Supprimer le marqueur d'effet actif et les attributs originaux
                    this.playersWithWaterSwordWaterEffect.delete(playerKey);
                    this.originalAttributes.delete(playerKey);

                    this.logger.debug(`Removed WaterSword water effect for player ${player.id} (item removed)`);
                }
            }
        }

        // Si c'est un IceShield, retirer l'effet de glace s'il est actif
        if (event.itemType === ItemType.IceShield) {
            const playerKey = `${player.id}-ice-shield`;
            if (this.playersWithIceShieldIceEffect.has(playerKey)) {
                const originalAttrs = this.originalAttributes.get(playerKey);
                if (originalAttrs) {
                    // Calculer la différence pour mettre à jour maxAttributes
                    const defenseDiff = originalAttrs[Attribute.Defense] - player.attributes[Attribute.Defense];

                    // Restaurer l'attribut de défense
                    player.attributes[Attribute.Defense] = originalAttrs[Attribute.Defense];
                    // Mettre à jour maxAttributes
                    player.maxAttributes[Attribute.Defense] += defenseDiff;

                    this.emitAttributeUpdatedEvent(event.channelId, player.id, Attribute.Defense, player.attributes[Attribute.Defense]);

                    // Supprimer le marqueur d'effet actif et les attributs originaux
                    this.playersWithIceShieldIceEffect.delete(playerKey);
                    this.originalAttributes.delete(playerKey);

                    this.logger.debug(`Removed IceShield ice effect for player ${player.id} (item removed)`);
                }
            }
        }

        this.removeItemEffect(event.channelId, player, event.itemType);
    }

    /**
     * Apply item effect based on the item type
     */
    private applyItemEffect(channelId: string, player: SessionParticipant, itemType: ItemType): void {
        this.logger.debug(`Applying ${itemType} effect for player ${player.id}`);

        // Store original attributes if not already stored
        const playerKey = `${player.id}-${itemType}`;
        if (!this.originalAttributes.has(playerKey)) {
            this.originalAttributes.set(playerKey, { ...player.attributes });
        }

        // Apply attribute effects
        const attributesBefore = { ...player.attributes };
        const effects = this.itemEffects[itemType];

        if (effects) {
            effects.forEach((effect) => {
                player.attributes[effect.attribute] += effect.value;
                // Also update maxAttributes to match
                player.maxAttributes[effect.attribute] += effect.value;

                // Emit attribute updated event for each changed attribute
                this.emitAttributeUpdatedEvent(channelId, player.id, effect.attribute, player.attributes[effect.attribute]);
            });
        }

        this.logger.debug(
            `${itemType} effect applied for player ${player.id}: ${JSON.stringify({
                before: attributesBefore,
                after: player.attributes,
            })}`,
        );
    }

    /**
     * Remove item effect, restoring original attribute values
     */
    private removeItemEffect(channelId: string, player: SessionParticipant, itemType: ItemType): void {
        this.logger.debug(`Removing ${itemType} effect for player ${player.id}`);

        const playerKey = `${player.id}-${itemType}`;
        const originalAttrs = this.originalAttributes.get(playerKey);
        if (!originalAttrs) {
            this.logger.warn(`No original attributes found for player ${player.id} for ${itemType}`);
            return;
        }

        // Get the affected attributes for this item type
        const effects = this.itemEffects[itemType];

        if (effects) {
            effects.forEach((effect) => {
                // Calculate the difference to apply to maxAttributes
                const diff = originalAttrs[effect.attribute] - player.attributes[effect.attribute];

                // Restore original attribute value
                player.attributes[effect.attribute] = originalAttrs[effect.attribute];
                // Update maxAttributes accordingly
                player.maxAttributes[effect.attribute] += diff;

                // Emit attribute updated event for each changed attribute
                this.emitAttributeUpdatedEvent(channelId, player.id, effect.attribute, player.attributes[effect.attribute]);
            });
        }

        // Clean up stored original attributes
        this.originalAttributes.delete(playerKey);

        this.logger.debug(`${itemType} effect removed for player ${player.id}`);
    }

    /**
     * Emit an attribute updated event
     */
    private emitAttributeUpdatedEvent(channelId: string, playerId: string, attribute: Attribute, value: number): void {
        const event: PlayerAttributesUpdatedEvent = {
            type: PlayerEventType.AttributeUpdated,
            channelId,
            playerId,
            attributeType: attribute,
            newValue: value,
        };

        this.eventBus.emit(PlayerEventType.AttributeUpdated, event);
    }
}

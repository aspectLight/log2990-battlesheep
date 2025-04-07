import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import {
    CombatAttackMissEvent,
    CombatAttackSuccessEvent,
    CombatEvasionFailureEvent,
    CombatEvasionSuccessEvent,
} from '@app/modules/live-session/events/event-payloads';
import { CombatEventType } from '@app/modules/live-session/events/event-types';
import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { CombatActionService } from '@app/modules/live-session/services/combat-action/combat-action.service';
import { CombatOrchestratorService } from '@app/modules/live-session/services/combat-orchestrator/combat-orchestrator.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';

import {
    CombatAction,
    CombatActionCompletedEventDto,
    CombatActionRequestDto,
    CombatActionType,
    CombatEvasionAttemptsUpdatedDto,
    CombatSocketEvent,
} from '@common/dtos/combat-event.dto';

@WebSocketGateway({ cors: true })
@Injectable()
export class CombatGateway implements OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly subscriberId = 'combat-gateway';
    private readonly eventSubscriptions = new Set<EventSubscription>();

    constructor(
        private readonly eventBus: EventBusService,
        private readonly combatActionService: CombatActionService,
        private readonly combatOrchestrator: CombatOrchestratorService,
    ) {}

    @SubscribeMessage(CombatSocketEvent.Action)
    handleCombatAction(@ConnectedSocket() client: Socket, @MessageBody() data: CombatActionRequestDto): void {
        const { action, channelId, playerId } = data;

        if (action === CombatAction.Attack) {
            this.combatActionService.attack(channelId, playerId);
        } else if (action === CombatAction.Evade) {
            this.combatActionService.evade(channelId, playerId);
            this.updateAndEmitEvasionAttempts(channelId, playerId);
        }
    }

    onModuleInit(): void {
        this.subscribeToEvents();
    }

    onModuleDestroy(): void {
        this.eventBus.unsubscribeAll(this.subscriberId);
    }

    private subscribeToEvents(): void {
        this.eventSubscriptions.add(this.eventBus.on(CombatEventType.AttackSuccess, this.handleAttackSuccess.bind(this), this.subscriberId));
        this.eventSubscriptions.add(this.eventBus.on(CombatEventType.AttackMiss, this.handleAttackMiss.bind(this), this.subscriberId));
        this.eventSubscriptions.add(this.eventBus.on(CombatEventType.EvasionSuccess, this.handleEvasionSuccess.bind(this), this.subscriberId));
        this.eventSubscriptions.add(this.eventBus.on(CombatEventType.EvasionFailure, this.handleEvasionFailure.bind(this), this.subscriberId));
    }

    private handleAttackSuccess(event: CombatAttackSuccessEvent): void {
        const { channelId, attackerId, defenderId, actionType, attackerRoll, defenderRoll, attackerTotal, defenderTotal } = event;
        const combatRoomId = this.combatOrchestrator.generateCombatKey(channelId, attackerId, defenderId);

        const turnCompletedEvent: CombatActionCompletedEventDto = {
            channelId,
            attackerId,
            defenderId,
            actionTaken: CombatAction.Attack,
            isSuccessful: true,
            actionType: actionType || CombatActionType.Manual,
            attackerRoll,
            defenderRoll,
            attackerTotal,
            defenderTotal,
        };

        this.server.to(combatRoomId).emit(CombatSocketEvent.ActionCompleted, turnCompletedEvent);
    }

    private handleAttackMiss(event: CombatAttackMissEvent): void {
        const { channelId, attackerId, defenderId, actionType, attackerRoll, defenderRoll, attackerTotal, defenderTotal } = event;
        const combatRoomId = this.combatOrchestrator.generateCombatKey(channelId, attackerId, defenderId);

        const combat = this.combatOrchestrator.getCombat(channelId, attackerId, defenderId);
        if (!combat) {
            return;
        }

        const turnCompletedEvent: CombatActionCompletedEventDto = {
            channelId,
            attackerId,
            defenderId,
            actionTaken: CombatAction.Attack,
            isSuccessful: false,
            actionType: actionType || CombatActionType.Manual,
            attackerRoll,
            defenderRoll,
            attackerTotal,
            defenderTotal,
        };

        this.server.to(combatRoomId).emit(CombatSocketEvent.ActionCompleted, turnCompletedEvent);
    }

    private handleEvasionSuccess(event: CombatEvasionSuccessEvent): void {
        const { channelId, attackerId, defenderId, actionType } = event;
        const combatRoomId = this.combatOrchestrator.generateCombatKey(channelId, attackerId, defenderId);

        const turnCompletedEvent: CombatActionCompletedEventDto = {
            channelId,
            attackerId,
            defenderId,
            actionTaken: CombatAction.Evade,
            isSuccessful: true,
            actionType: actionType || CombatActionType.Manual,
        };

        this.server.to(combatRoomId).emit(CombatSocketEvent.ActionCompleted, turnCompletedEvent);
    }

    private handleEvasionFailure(event: CombatEvasionFailureEvent): void {
        const { channelId, attackerId, defenderId, actionType } = event;
        const combatRoomId = this.combatOrchestrator.generateCombatKey(channelId, attackerId, defenderId);

        const combat = this.combatOrchestrator.getCombat(channelId, attackerId, defenderId);
        if (!combat) return;

        const turnCompletedEvent: CombatActionCompletedEventDto = {
            channelId,
            attackerId,
            defenderId,
            actionTaken: CombatAction.Evade,
            isSuccessful: false,
            actionType: actionType || CombatActionType.Manual,
        };

        this.server.to(combatRoomId).emit(CombatSocketEvent.ActionCompleted, turnCompletedEvent);
    }

    private updateAndEmitEvasionAttempts(channelId: string, playerId: string): void {
        const combat = this.combatOrchestrator.getPlayerCombat(channelId, playerId);

        if (!combat) {
            return;
        }

        const { attackerId, defenderId } = combat;
        const combatRoomId = this.combatOrchestrator.generateCombatKey(channelId, attackerId, defenderId);

        const evasionUpdateEvent: CombatEvasionAttemptsUpdatedDto = {
            channelId,
            attackerId,
            defenderId,
            evasionAttemptsLeft: combat.evasionAttemptsLeft,
            playerId,
        };

        this.server.to(combatRoomId).emit(CombatSocketEvent.EvasionAttemptsUpdated, evasionUpdateEvent);
    }
}

import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { COMBAT_NOTIFICATION_TIMEOUT } from '@app/constants/combat.constants';
import { Position } from '@app/interfaces/game.interface';
import { Player } from '@app/interfaces/player.interface';
import { CombatSocketService } from '@app/services/combat-socket.service/combat-socket.service';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { CombatCompletedEventDto } from '@common/dtos/combat-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Subject } from 'rxjs';
import { CombatNotificationComponent } from './combat-notification.component';

describe('CombatNotificationComponent', () => {
    let component: CombatNotificationComponent;
    let fixture: ComponentFixture<CombatNotificationComponent>;
    let mockCombatSocketService: jasmine.SpyObj<CombatSocketService>;
    let mockSocketClientService: jasmine.SpyObj<SocketClientService>;
    let mockGamePlayerService: jasmine.SpyObj<GamePlayerService>;
    let combatCompletedSubject: Subject<CombatCompletedEventDto>;
    let socketIdSubject: Subject<string>;

    // Test constants
    const TEST_SOCKET_ID = 'player-123';
    const TEST_PLAYER_ID_1 = 'player-123';
    const TEST_PLAYER_ID_2 = 'player-456';
    const TEST_PLAYER_NAME_1 = 'Player 1';
    const PARTIAL_TIMEOUT = 1000;
    const VICTORY_MESSAGE_TEMPLATE = '{winnerName} a remporté le combat!';

    const mockPosition: Position = { row: 0, col: 0 };
    const mockPosition2: Position = { row: 1, col: 1 };

    const mockAttributes: Record<Attribute, number> = {
        [Attribute.Health]: 100,
        [Attribute.Speed]: 10,
        [Attribute.Attack]: 20,
        [Attribute.Defense]: 15,
    };

    const mockPlayers: Player[] = [
        {
            id: TEST_PLAYER_ID_1,
            name: TEST_PLAYER_NAME_1,
            position: mockPosition,
            attributes: mockAttributes,
            hasAbandoned: false,
            combatsWon: 0,
            actionsPerRound: 3,
            avatar: Avatar.BlueWarrior,
            spawnPoint: mockPosition,
            attributeModifier: Attribute.Attack,
            maxAttributes: { ...mockAttributes },
        },
        {
            id: TEST_PLAYER_ID_2,
            name: 'Player 2',
            position: mockPosition2,
            attributes: mockAttributes,
            hasAbandoned: false,
            combatsWon: 0,
            actionsPerRound: 3,
            avatar: Avatar.RedWarrior,
            spawnPoint: mockPosition2,
            attributeModifier: Attribute.Speed,
            maxAttributes: { ...mockAttributes },
        },
    ];

    beforeEach(async () => {
        combatCompletedSubject = new Subject<CombatCompletedEventDto>();
        socketIdSubject = new Subject<string>();

        mockCombatSocketService = jasmine.createSpyObj('CombatSocketService', ['onCombatCompleted']);
        mockSocketClientService = jasmine.createSpyObj('SocketClientService', ['getSocketId$']);
        mockGamePlayerService = jasmine.createSpyObj('GamePlayerService', ['getPlayers']);

        mockCombatSocketService.onCombatCompleted.and.returnValue(combatCompletedSubject.asObservable());
        mockSocketClientService.getSocketId$.and.returnValue(socketIdSubject.asObservable());
        mockGamePlayerService.getPlayers.and.returnValue(mockPlayers);

        await TestBed.configureTestingModule({
            imports: [CombatNotificationComponent],
            providers: [
                { provide: CombatSocketService, useValue: mockCombatSocketService },
                { provide: SocketClientService, useValue: mockSocketClientService },
                { provide: GamePlayerService, useValue: mockGamePlayerService },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(CombatNotificationComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();

        socketIdSubject.next(TEST_SOCKET_ID);
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should initialize with notification hidden', () => {
        expect(component.isVisible()).toBeFalse();
        expect(component.message()).toBe('');
    });

    it('should not show notification when combat completed is for other players', fakeAsync(() => {
        const combatCompletedEvent: CombatCompletedEventDto = {
            channelId: 'channel-1',
            winnerId: 'other-player-1',
            loserId: 'other-player-2',
        };

        combatCompletedSubject.next(combatCompletedEvent);
        fixture.detectChanges();
        tick();

        expect(component.isVisible()).toBeFalse();
    }));

    it('should show notification when player is the winner', fakeAsync(() => {
        const combatCompletedEvent: CombatCompletedEventDto = {
            channelId: 'channel-1',
            winnerId: TEST_PLAYER_ID_1,
            loserId: TEST_PLAYER_ID_2,
        };

        combatCompletedSubject.next(combatCompletedEvent);
        fixture.detectChanges();
        tick();

        expect(component.isVisible()).toBeTrue();
        expect(component.message()).toBe(VICTORY_MESSAGE_TEMPLATE.replace('{winnerName}', TEST_PLAYER_NAME_1));
    }));

    it('should show notification when player is the loser', fakeAsync(() => {
        const combatCompletedEvent: CombatCompletedEventDto = {
            channelId: 'channel-1',
            winnerId: TEST_PLAYER_ID_2,
            loserId: TEST_SOCKET_ID,
        };

        combatCompletedSubject.next(combatCompletedEvent);
        fixture.detectChanges();
        tick();

        expect(component.isVisible()).toBeTrue();
        expect(component.message()).toBe(VICTORY_MESSAGE_TEMPLATE.replace('{winnerName}', 'Player 2'));
    }));

    it('should auto-dismiss notification after timeout', fakeAsync(() => {
        const combatCompletedEvent: CombatCompletedEventDto = {
            channelId: 'channel-1',
            winnerId: TEST_PLAYER_ID_1,
            loserId: TEST_PLAYER_ID_2,
        };

        combatCompletedSubject.next(combatCompletedEvent);
        fixture.detectChanges();
        tick();

        expect(component.isVisible()).toBeTrue();

        tick(COMBAT_NOTIFICATION_TIMEOUT);
        fixture.detectChanges();

        expect(component.isVisible()).toBeFalse();
    }));

    it('should dismiss notification when dismiss button is clicked', fakeAsync(() => {
        const combatCompletedEvent: CombatCompletedEventDto = {
            channelId: 'channel-1',
            winnerId: TEST_PLAYER_ID_1,
            loserId: TEST_PLAYER_ID_2,
        };
        combatCompletedSubject.next(combatCompletedEvent);
        fixture.detectChanges();
        tick();

        expect(component.isVisible()).toBeTrue();

        component.dismissNotification();
        fixture.detectChanges();

        expect(component.isVisible()).toBeFalse();
    }));

    it('should clean up resources when destroyed', () => {
        const clearTimeoutSpy = spyOn<any>(component, 'clearNotificationTimeout');

        fixture.destroy();

        expect(clearTimeoutSpy).toHaveBeenCalled();
    });

    it('should handle multiple combat completion events correctly', fakeAsync(() => {
        const combatEvent1: CombatCompletedEventDto = {
            channelId: 'channel-1',
            winnerId: TEST_PLAYER_ID_1,
            loserId: TEST_PLAYER_ID_2,
        };

        combatCompletedSubject.next(combatEvent1);
        fixture.detectChanges();
        tick(PARTIAL_TIMEOUT);

        expect(component.isVisible()).toBeTrue();
        expect(component.message()).toContain(TEST_PLAYER_NAME_1);

        const combatEvent2: CombatCompletedEventDto = {
            channelId: 'channel-1',
            winnerId: TEST_PLAYER_ID_2,
            loserId: TEST_PLAYER_ID_1,
        };

        combatCompletedSubject.next(combatEvent2);
        fixture.detectChanges();
        tick();

        expect(component.isVisible()).toBeTrue();
        expect(component.message()).toContain('Player 2');

        tick(COMBAT_NOTIFICATION_TIMEOUT);
        fixture.detectChanges();

        expect(component.isVisible()).toBeFalse();
    }));
});

import { signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WaitingRoomPlayerCardComponent } from '@app/components/waiting-room-player-card/waiting-room-player-card.component';
import { PLAYER_LABELS } from '@app/constants/game-ui.constants';
import { PLAYER_NOTIFICATIONS } from '@app/constants/notification.constants';
import { CompleteLobbyParticipant } from '@app/interfaces/player/participant.interface';
import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';
import { NotificationService } from '@app/services/notification/notification.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { of, throwError } from 'rxjs';
import { WaitingRoomPlayerListComponent } from './waiting-room-player-list.component';

fdescribe('WaitingRoomPlayerListComponent', () => {
    let component: WaitingRoomPlayerListComponent;
    let fixture: ComponentFixture<WaitingRoomPlayerListComponent>;
    let mockLobbyFacade: jasmine.SpyObj<LobbyFacadeService>;
    let mockNotificationService: jasmine.SpyObj<NotificationService>;

    const mockPlayers: CompleteLobbyParticipant[] = [
        {
            id: 'player1',
            name: 'Player 1',
            avatar: Avatar.BlueWarrior,
            attributeModifier: Attribute.Health,
            attributes: {
                [Attribute.Health]: 10,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10,
            },
        },
        {
            id: 'player2',
            name: 'Player 2',
            avatar: Avatar.RedWarrior,
            attributeModifier: Attribute.Speed,
            attributes: {
                [Attribute.Health]: 10,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10,
            },
        },
    ];

    beforeEach(async () => {
        mockLobbyFacade = jasmine.createSpyObj('LobbyFacadeService', ['kickPlayer'], {
            players: signal(mockPlayers),
            isHost: signal(true),
            currentPlayerId: signal('player1'),
            hostId: signal('player1'),
            roomId: signal('room1'),
        });

        mockNotificationService = jasmine.createSpyObj('NotificationService', ['showNotification', 'showConfirmation']);

        await TestBed.configureTestingModule({
            imports: [WaitingRoomPlayerListComponent, WaitingRoomPlayerCardComponent],
            providers: [
                { provide: LobbyFacadeService, useValue: mockLobbyFacade },
                { provide: NotificationService, useValue: mockNotificationService },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(WaitingRoomPlayerListComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should get players from lobby facade', () => {
        expect(component.players()).toEqual(mockPlayers);
    });

    it('should check if current player is the host', () => {
        expect(component.isHost()).toBeTrue();
    });

    it('should check if a player is the current user', () => {
        expect(component.isMe(mockPlayers[0])).toBeTrue();
        expect(component.isMe(mockPlayers[1])).toBeFalse();
    });

    it('should handle removing a player successfully', async () => {
        // Arrange
        mockLobbyFacade.kickPlayer.and.returnValue(of(void 0));
        mockNotificationService.showConfirmation.and.callFake((message, callback) => {
            callback();
        });

        // Act
        await component.handleRemovePlayer('player2');

        // Assert
        expect(mockNotificationService.showConfirmation).toHaveBeenCalledWith(PLAYER_NOTIFICATIONS.confirmRemoval('Player 2'), jasmine.any(Function));
        expect(mockLobbyFacade.kickPlayer).toHaveBeenCalledWith('player2');
    });

    it('should handle error when removing a player', async () => {
        // Arrange
        mockLobbyFacade.kickPlayer.and.returnValue(throwError(() => new Error('Failed to remove player')));
        mockNotificationService.showConfirmation.and.callFake((message, callback) => {
            callback();
        });

        // Act
        await component.handleRemovePlayer('player2');

        // Assert
        expect(mockNotificationService.showConfirmation).toHaveBeenCalledWith(PLAYER_NOTIFICATIONS.confirmRemoval('Player 2'), jasmine.any(Function));
        expect(mockLobbyFacade.kickPlayer).toHaveBeenCalledWith('player2');
        expect(mockNotificationService.showNotification).toHaveBeenCalledWith(PLAYER_NOTIFICATIONS.removalError('Player 2'));
    });

    it('should not attempt to remove player if not host', async () => {
        // Arrange
        (mockLobbyFacade.isHost as unknown as WritableSignal<boolean>).set(false);
        fixture.detectChanges();

        // Act
        await component.handleRemovePlayer('player2');

        // Assert
        expect(mockLobbyFacade.kickPlayer).not.toHaveBeenCalled();
        expect(mockNotificationService.showConfirmation).not.toHaveBeenCalled();
    });

    it('should show error notification if roomId is not available', async () => {
        // Arrange
        (mockLobbyFacade.roomId as unknown as WritableSignal<string | null>).set(null);
        fixture.detectChanges();

        // Act
        await component.handleRemovePlayer('player2');

        // Assert
        expect(mockLobbyFacade.kickPlayer).not.toHaveBeenCalled();
        expect(mockNotificationService.showNotification).toHaveBeenCalledWith(PLAYER_NOTIFICATIONS.serverError());
    });

    it('should handle player not found when removing', async () => {
        // Arrange
        const nonexistentPlayerId = 'nonexistent';
        mockNotificationService.showConfirmation.and.callFake((message, callback) => {
            callback();
        });

        // Act
        await component.handleRemovePlayer(nonexistentPlayerId);

        // Assert
        expect(mockNotificationService.showConfirmation).toHaveBeenCalledWith(
            PLAYER_NOTIFICATIONS.confirmRemoval(PLAYER_LABELS.unknownPlayer),
            jasmine.any(Function),
        );
        expect(mockLobbyFacade.kickPlayer).toHaveBeenCalledWith(nonexistentPlayerId);
    });
});

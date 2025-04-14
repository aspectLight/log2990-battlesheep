import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PLAYER_LABELS } from '@app/constants/game-ui.constants';
import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
import { BasicLobbyParticipant, CompleteLobbyParticipant } from '@app/interfaces/player/participant.interface';
import { LobbyParticipant } from '@app/types/lobby.type';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { WaitingRoomPlayerCardComponent } from './waiting-room-player-card.component';

// Create a test host component to properly set inputs
@Component({
    template: `
        <app-waiting-room-player-card
            [playerData]="player"
            [hostId]="hostId"
            [isMe]="isMe"
            [isAdmin]="isAdmin"
            (removePlayer)="onRemovePlayer($event)"
        ></app-waiting-room-player-card>
    `,
    imports: [WaitingRoomPlayerCardComponent],
    standalone: true,
})
class TestHostComponent {
    player: LobbyParticipant = {
        id: 'player1',
        name: 'Test Player',
        avatar: Avatar.BlueWarrior,
        attributeModifier: Attribute.Health,
        attributes: {
            [Attribute.Health]: 10,
            [Attribute.Speed]: 8,
            [Attribute.Attack]: 12,
            [Attribute.Defense]: 6,
        },
    };
    hostId: string | null = null;
    isMe = false;
    isAdmin = false;

    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onRemovePlayer(): void {}
}

fdescribe('WaitingRoomPlayerCardComponent', () => {
    let hostComponent: TestHostComponent;
    let hostFixture: ComponentFixture<TestHostComponent>;
    let component: WaitingRoomPlayerCardComponent;

    // Constants for test values to avoid magic numbers
    const HEALTH_VALUE = 10;
    const SPEED_VALUE = 8;
    const ATTACK_VALUE = 12;
    const DEFENSE_VALUE = 6;
    const ATTRIBUTE_COUNT = 4;

    const mockAttributes: Record<Attribute, number> = {
        [Attribute.Health]: HEALTH_VALUE,
        [Attribute.Speed]: SPEED_VALUE,
        [Attribute.Attack]: ATTACK_VALUE,
        [Attribute.Defense]: DEFENSE_VALUE,
    };

    const mockCompletePlayer: CompleteLobbyParticipant = {
        id: 'player1',
        name: 'Test Player',
        avatar: Avatar.BlueWarrior,
        attributeModifier: Attribute.Health,
        attributes: mockAttributes,
    };

    const mockBasicPlayer: BasicLobbyParticipant = {
        id: 'player2',
    };

    const mockCompletePlayerWithNullAvatar: CompleteLobbyParticipant = {
        id: 'player3',
        name: 'Player No Avatar',
        avatar: null as unknown as Avatar,
        attributeModifier: Attribute.Speed,
        attributes: mockAttributes,
    };

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [TestHostComponent],
        }).compileComponents();

        hostFixture = TestBed.createComponent(TestHostComponent);
        hostComponent = hostFixture.componentInstance;
        hostFixture.detectChanges();

        component = hostFixture.debugElement.children[0].componentInstance;
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should display player name for complete participant', () => {
        // Arrange
        hostComponent.player = mockCompletePlayer;
        hostFixture.detectChanges();

        // Act & Assert
        expect(component.playerName()).toBe(mockCompletePlayer.name);
    });

    it('should display waiting label for basic participant', () => {
        // Arrange
        hostComponent.player = mockBasicPlayer;
        hostFixture.detectChanges();

        // Act & Assert
        expect(component.playerName()).toBe(PLAYER_LABELS.waitingPlayer);
    });

    it('should get avatar path for complete participant', () => {
        // Arrange
        hostComponent.player = mockCompletePlayer;
        hostFixture.detectChanges();

        // Act & Assert
        expect(component.playerAvatar()).toBe(AVATAR_IMAGES_PATHS[mockCompletePlayer.avatar]);
    });

    it('should return null avatar path for basic participant', () => {
        // Arrange
        hostComponent.player = mockBasicPlayer;
        hostFixture.detectChanges();

        // Act & Assert
        expect(component.playerAvatar()).toBeNull();
    });

    it('should return null avatar path for complete participant with null avatar', () => {
        // Arrange
        hostComponent.player = mockCompletePlayerWithNullAvatar;
        hostFixture.detectChanges();

        // Act & Assert
        expect(component.playerAvatar()).toBeNull();
    });

    it('should get attribute modifier for complete participant', () => {
        // Arrange
        hostComponent.player = mockCompletePlayer;
        hostFixture.detectChanges();

        // Act & Assert
        expect(component.attributeModifier()).toBe(mockCompletePlayer.attributeModifier);
    });

    it('should return null attribute modifier for basic participant', () => {
        // Arrange
        hostComponent.player = mockBasicPlayer;
        hostFixture.detectChanges();

        // Act & Assert
        expect(component.attributeModifier()).toBeNull();
    });

    it('should get attribute keys for complete participant', () => {
        // Arrange
        hostComponent.player = mockCompletePlayer;
        hostFixture.detectChanges();

        // Act
        const keys = component.attributeKeys();

        // Assert
        expect(keys).toContain(Attribute.Health);
        expect(keys).toContain(Attribute.Speed);
        expect(keys).toContain(Attribute.Attack);
        expect(keys).toContain(Attribute.Defense);
        expect(keys.length).toBe(ATTRIBUTE_COUNT);
    });

    it('should return empty array of attribute keys for basic participant', () => {
        // Arrange
        hostComponent.player = mockBasicPlayer;
        hostFixture.detectChanges();

        // Act & Assert
        expect(component.attributeKeys()).toEqual([]);
    });

    it('should determine if player is host', () => {
        // Arrange
        hostComponent.hostId = 'player1';
        hostFixture.detectChanges();

        // Act & Assert
        expect(component.isHost()).toBeTrue();

        // Arrange
        hostComponent.hostId = 'player3';
        hostFixture.detectChanges();

        // Act & Assert
        expect(component.isHost()).toBeFalse();
    });

    it('should determine if remove button should be shown', () => {
        // Arrange - Admin, not me, not host
        hostComponent.isAdmin = true;
        hostComponent.isMe = false;
        hostComponent.hostId = 'player3';
        hostFixture.detectChanges();

        // Act & Assert
        expect(component.showRemoveButton()).toBeTrue();

        // Arrange - Not admin
        hostComponent.isAdmin = false;
        hostFixture.detectChanges();

        // Act & Assert
        expect(component.showRemoveButton()).toBeFalse();

        // Arrange - Is me
        hostComponent.isAdmin = true;
        hostComponent.isMe = true;
        hostFixture.detectChanges();

        // Act & Assert
        expect(component.showRemoveButton()).toBeFalse();

        // Arrange - Is host
        hostComponent.isAdmin = true;
        hostComponent.isMe = false;
        hostComponent.hostId = 'player1';
        hostFixture.detectChanges();

        // Act & Assert
        expect(component.showRemoveButton()).toBeFalse();
    });

    it('should get attribute value', () => {
        // Arrange
        hostComponent.player = mockCompletePlayer;
        hostFixture.detectChanges();

        // Act & Assert
        expect(component.getAttributeValue(Attribute.Health)).toBe(HEALTH_VALUE);
        expect(component.getAttributeValue(Attribute.Speed)).toBe(SPEED_VALUE);
        expect(component.getAttributeValue(Attribute.Attack)).toBe(ATTACK_VALUE);
        expect(component.getAttributeValue(Attribute.Defense)).toBe(DEFENSE_VALUE);
    });

    it('should return 0 for attribute value when attributes are null', () => {
        // Arrange
        hostComponent.player = mockBasicPlayer;
        hostFixture.detectChanges();

        // Act & Assert
        expect(component.getAttributeValue(Attribute.Health)).toBe(0);
    });

    it('should format attribute label', () => {
        // Arrange
        const healthAttribute = Attribute.Health;
        const speedAttribute = Attribute.Speed;
        const attackAttribute = Attribute.Attack;
        const defenseAttribute = Attribute.Defense;
        const nullAttribute = null;

        // Act & Assert
        expect(component.getAttributeLabel(healthAttribute)).toBe('Health');
        expect(component.getAttributeLabel(speedAttribute)).toBe('Speed');
        expect(component.getAttributeLabel(attackAttribute)).toBe('Attack');
        expect(component.getAttributeLabel(defenseAttribute)).toBe('Defense');
        expect(component.getAttributeLabel(nullAttribute)).toBe('');
    });

    it('should emit player id when remove button is clicked', () => {
        // Arrange
        spyOn(component.removePlayer, 'emit');

        // Act
        component.onRemovePlayer();

        // Assert
        expect(component.removePlayer.emit).toHaveBeenCalledWith('player1');
    });
});

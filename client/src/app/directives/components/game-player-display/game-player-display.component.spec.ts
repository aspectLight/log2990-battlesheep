import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Player } from '@app/interfaces/player.interface';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GamePlayerDisplayComponent } from './game-player-display.component';

@Component({
    template: `
        <app-game-player-display
            [player]="player"
            [isCurrentPlayer]="isCurrentPlayer"
            [isMyPlayer]="isMyPlayer"
            [isAdmin]="isAdmin"
        ></app-game-player-display>
    `,
    imports: [GamePlayerDisplayComponent],
    standalone: true,
})
class TestHostComponent {
    player: Player = {
        id: 'test-id',
        name: 'Test Player',
        avatar: Avatar.BlueWarrior,
        spawnPoint: { row: 0, col: 0 },
        attributeModifier: Attribute.Health,
        attributes: {
            [Attribute.Health]: 10,
            [Attribute.Speed]: 10,
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 10,
        },
        maxAttributes: {
            [Attribute.Health]: 20,
            [Attribute.Speed]: 20,
            [Attribute.Attack]: 20,
            [Attribute.Defense]: 20,
        },
        combatsWon: 0,
        hasAbandoned: false,
        position: { row: 0, col: 0 },
    };
    isCurrentPlayer = false;
    isMyPlayer = false;
    isAdmin = false;
}

describe('GamePlayerDisplayComponent', () => {
    let hostComponent: TestHostComponent;
    let component: GamePlayerDisplayComponent;
    let fixture: ComponentFixture<TestHostComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [TestHostComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(TestHostComponent);
        hostComponent = fixture.componentInstance;
        component = fixture.debugElement.children[0].componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should receive player input', () => {
        expect(component.player()).toEqual(hostComponent.player);
    });

    it('should receive isCurrentPlayer input with default value', () => {
        expect(component.isCurrentPlayer()).toBeFalse();
    });

    it('should receive isMyPlayer input with default value', () => {
        expect(component.isMyPlayer()).toBeFalse();
    });

    it('should receive isAdmin input with default value', () => {
        expect(component.isAdmin()).toBeFalse();
    });

    it('should update when input values change', () => {
        hostComponent.isCurrentPlayer = true;
        hostComponent.isMyPlayer = true;
        hostComponent.isAdmin = true;
        fixture.detectChanges();

        expect(component.isCurrentPlayer()).toBeTrue();
        expect(component.isMyPlayer()).toBeTrue();
        expect(component.isAdmin()).toBeTrue();
    });
});

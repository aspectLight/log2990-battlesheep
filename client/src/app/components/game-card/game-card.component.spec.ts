import { DatePipe } from '@angular/common';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GAME_MODE_META, GAME_SIZE_META } from '@app/constants/game-ui.constants';
import { GameDisplay } from '@app/interfaces/game/game-state.interface';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { GameCardComponent } from './game-card.component';

@Component({
    template: ' <app-game-card [gameDisplay]="gameDisplay" [isAdmin]="isAdmin"></app-game-card> ',
    imports: [GameCardComponent],
    standalone: true,
})
class TestHostComponent {
    gameDisplay: GameDisplay = {
        id: 'test-id',
        name: 'Test Game',
        mode: GameMode.Classic,
        size: GameSize.Small,
        description: 'Test description',
        mapImageUrl: 'test-url',
        lastModified: new Date('2023-01-01'),
        visibility: true,
    };
    isAdmin = false;
}

fdescribe('GameCardComponent', () => {
    let hostComponent: TestHostComponent;
    let component: GameCardComponent;
    let fixture: ComponentFixture<TestHostComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [TestHostComponent, DatePipe],
        }).compileComponents();

        fixture = TestBed.createComponent(TestHostComponent);
        hostComponent = fixture.componentInstance;
        component = fixture.debugElement.children[0].componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should receive gameDisplay input', () => {
        expect(component.gameDisplay()).toEqual(hostComponent.gameDisplay);
    });

    it('should receive isAdmin input with default value', () => {
        expect(component.isAdmin()).toBeFalse();
    });

    it('should compute cardTitle from gameDisplay', () => {
        expect(component.cardTitle()).toBe(hostComponent.gameDisplay.name);
    });

    it('should compute cardImage from gameDisplay', () => {
        expect(component.cardImage()).toBe(hostComponent.gameDisplay.mapImageUrl);
    });

    it('should compute cardSize from gameDisplay', () => {
        expect(component.cardSize()).toBe(hostComponent.gameDisplay.size);
    });

    it('should compute cardMode from gameDisplay', () => {
        expect(component.cardMode()).toBe(hostComponent.gameDisplay.mode);
    });

    it('should compute cardDate from gameDisplay', () => {
        expect(component.cardDate()).toEqual(hostComponent.gameDisplay.lastModified);
    });

    it('should compute cardDescription from gameDisplay', () => {
        expect(component.cardDescription()).toBe(hostComponent.gameDisplay.description);
    });

    it('should compute sizeTooltip from cardSize', () => {
        const sizeKey = hostComponent.gameDisplay.size.toLowerCase() as keyof typeof GAME_SIZE_META;
        expect(component.sizeTooltip()).toBe(GAME_SIZE_META[sizeKey]?.tooltip);
    });

    it('should compute modeTooltip from cardMode', () => {
        const modeKey = hostComponent.gameDisplay.mode.toLowerCase() as keyof typeof GAME_MODE_META;
        expect(component.modeTooltip()).toBe(GAME_MODE_META[modeKey]?.tooltip);
    });

    it('should update when input values change', () => {
        const newGameDisplay: GameDisplay = {
            ...hostComponent.gameDisplay,
            name: 'Updated Game',
            description: 'Updated description',
            mode: GameMode.CaptureTheFlag,
            size: GameSize.Medium,
        };

        hostComponent.gameDisplay = newGameDisplay;
        hostComponent.isAdmin = true;
        fixture.detectChanges();

        expect(component.gameDisplay()).toEqual(newGameDisplay);
        expect(component.isAdmin()).toBeTrue();
        expect(component.cardTitle()).toBe('Updated Game');
        expect(component.cardDescription()).toBe('Updated description');
        expect(component.cardMode()).toBe(GameMode.CaptureTheFlag);
        expect(component.cardSize()).toBe(GameSize.Medium);

        // Also check tooltips update
        const newSizeKey = newGameDisplay.size.toLowerCase() as keyof typeof GAME_SIZE_META;
        expect(component.sizeTooltip()).toBe(GAME_SIZE_META[newSizeKey]?.tooltip);

        const newModeKey = newGameDisplay.mode.toLowerCase() as keyof typeof GAME_MODE_META;
        expect(component.modeTooltip()).toBe(GAME_MODE_META[newModeKey]?.tooltip);
    });
});

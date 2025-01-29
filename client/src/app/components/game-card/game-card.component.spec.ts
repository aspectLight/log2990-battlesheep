import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Game } from '@app/interfaces/game';
import { GameMode } from '@common/enums/game/game-mode.enum';
import { GameSize } from '@common/enums/game/game-size.enum';
import { GameCardComponent } from './game-card.component';

describe('GameCardComponent', () => {
    let component: GameCardComponent;
    let fixture: ComponentFixture<GameCardComponent>;

    const mockGame: Game = {
        id: '1',
        name: 'Test Game',
        previewImageUrl: 'https://example.com/image.png',
        size: GameSize['10x10'],
        gameMode: GameMode.CLASSIC,
        lastModified: '2023-10-01T12:00:00',
        description: 'This is a test game.',
        visibility: true,
    };

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [GameCardComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(GameCardComponent);
        component = fixture.componentInstance;

        component.gameBlueprint = mockGame;
        component.isAdmin = false;

        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should display the game name', () => {
        const gameNameElement = fixture.nativeElement.querySelector('.game-card__title');
        expect(gameNameElement.textContent).toContain(mockGame.name);
    });

    it('should display the game preview image', () => {
        const gameImageElement = fixture.nativeElement.querySelector('.game-card__image');
        expect(gameImageElement.src).toBe(mockGame.previewImageUrl);
    });

    it('should display the game size and mode', () => {
        const gameSizeElement = fixture.nativeElement.querySelector('.game-card__size');
        const gameModeElement = fixture.nativeElement.querySelector('.game-card__mode');

        expect(gameSizeElement.textContent).toContain(`Taille: ${mockGame.size}`);
        expect(gameModeElement.textContent).toContain(`Mode: ${mockGame.gameMode}`);
    });

    it('should not display the last modified date when isAdmin is false', () => {
        const lastModifiedElement = fixture.nativeElement.querySelector('.game-card__last-modified');
        expect(lastModifiedElement).toBeNull();
    });

    it('should display the last modified date when isAdmin is true', () => {
        component.isAdmin = true;
        fixture.detectChanges();

        const lastModifiedElement = fixture.nativeElement.querySelector('.game-card__last-modified');
        expect(lastModifiedElement).toBeTruthy();
        expect(lastModifiedElement.textContent).toContain('Dernière modification: 01 Oct 2023, 12:00');
    });

    it('should display the correct game size from the GameSize enum', () => {
        const gameSizeElement = fixture.nativeElement.querySelector('.game-card__size');
        expect(gameSizeElement.textContent).toContain(`Taille: ${GameSize['10x10']}`);
    });

    it('should display the correct game mode from the GameMode enum', () => {
        const gameModeElement = fixture.nativeElement.querySelector('.game-card__mode');
        expect(gameModeElement.textContent).toContain(`Mode: ${GameMode.CLASSIC}`);
    });
});

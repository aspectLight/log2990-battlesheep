import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DisplayGameDto } from '@common/dto/game.dto';
import { GameMode, GameSize } from '@common/enums/game';
import { GameCardComponent } from './game-card.component';

describe('GameCardComponent', () => {
    let component: GameCardComponent;
    let fixture: ComponentFixture<GameCardComponent>;

    const mockGame: DisplayGameDto = {
        id: '1',
        name: 'Test Game',
        mapImageUrl: 'https://example.com/image.png',
        mapSize: GameSize.SMALL_10x10,
        mode: GameMode.CLASSIC,
        lastModified: new Date('2023-10-01T12:00:00'),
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
        expect(gameImageElement.src).toBe(mockGame.mapImageUrl);
    });

    it('should display the game size and mode', () => {
        const gameSizeElement = fixture.nativeElement.querySelector('.game-card__size');
        const gameModeElement = fixture.nativeElement.querySelector('.game-card__mode');

        expect(gameSizeElement.textContent).toContain(`Taille: ${mockGame.mapSize}`);
        expect(gameModeElement.textContent).toContain(`Mode: ${mockGame.mode}`);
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
        expect(lastModifiedElement.textContent).toContain('01 Oct 2023, 12:00');
    });

    it('should display the correct game size from the GameSize enum', () => {
        const gameSizeElement = fixture.nativeElement.querySelector('.game-card__size');
        expect(gameSizeElement.textContent).toContain(`Taille: ${GameSize.SMALL_10x10}`);
    });

    it('should display the correct game mode from the GameMode enum', () => {
        const gameModeElement = fixture.nativeElement.querySelector('.game-card__mode');
        expect(gameModeElement.textContent).toContain(`Mode: ${GameMode.CLASSIC}`);
    });
});

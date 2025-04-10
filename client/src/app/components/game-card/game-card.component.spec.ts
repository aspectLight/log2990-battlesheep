/* eslint-disable max-lines */
/* import { DatePipe } from '@angular/common';
import { Component, provideZoneChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { GAME_MODE_META, GAME_SIZE_META } from '@app/constants/game-ui.constants';
import { GameDisplay } from '@app/interfaces/game.interface';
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
            providers: [provideZoneChangeDetection({ eventCoalescing: false })],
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

    it('should update when input values change', () => {
        const newGameDisplay: GameDisplay = {
            ...hostComponent.gameDisplay,
            name: 'Updated Game',
            description: 'Updated description',
        };

        hostComponent.gameDisplay = newGameDisplay;
        hostComponent.isAdmin = true;
        fixture.detectChanges();

        expect(component.gameDisplay()).toEqual(newGameDisplay);
        expect(component.isAdmin()).toBeTrue();
        expect(component.cardTitle()).toBe('Updated Game');
        expect(component.cardDescription()).toBe('Updated description');
    });

    it('should compute sizeTooltip from game size', () => {
        const sizeKey = hostComponent.gameDisplay.size.toLowerCase() as keyof typeof GAME_SIZE_META;
        const expectedTooltip = GAME_SIZE_META[sizeKey]?.tooltip;

        expect(component.sizeTooltip()).toBe(expectedTooltip);
    });

    it('should compute modeTooltip from game mode', () => {
        const modeKey = hostComponent.gameDisplay.mode.toLowerCase() as keyof typeof GAME_MODE_META;
        const expectedTooltip = GAME_MODE_META[modeKey]?.tooltip;

        expect(component.modeTooltip()).toBe(expectedTooltip);
    });

    describe('DOM Rendering', () => {
        it('should render the card with proper title', () => {
            const titleElement = fixture.debugElement.query(By.css('.title'));
            expect(titleElement.nativeElement.textContent).toContain(hostComponent.gameDisplay.name);
        });

        it('should render the card with proper image', () => {
            const imageElement = fixture.debugElement.query(By.css('.img-container img'));
            expect(imageElement.nativeElement.src).toContain(hostComponent.gameDisplay.mapImageUrl);
            expect(imageElement.nativeElement.alt).toBe(hostComponent.gameDisplay.name);
        });

        it('should render size badge with correct content', () => {
            const sizeBadge = fixture.debugElement.query(By.css('.size-badge'));
            expect(sizeBadge.nativeElement.textContent).toContain(`Taille: ${hostComponent.gameDisplay.size}`);
        });

        it('should render mode badge with correct content', () => {
            const modeBadge = fixture.debugElement.query(By.css('.mode-badge'));
            expect(modeBadge.nativeElement.textContent).toContain(`Mode: ${hostComponent.gameDisplay.mode}`);
        });

        it('should render size tooltip with correct content', () => {
            const sizeTooltip = fixture.debugElement.query(By.css('.size-badge .metadata-tooltip'));

            const sizeKey = hostComponent.gameDisplay.size.toLowerCase() as keyof typeof GAME_SIZE_META;
            const expectedTooltip = GAME_SIZE_META[sizeKey]?.tooltip;

            expect(sizeTooltip.nativeElement.textContent).toBe(expectedTooltip);
        });

        it('should render mode tooltip with correct content', () => {
            const modeTooltip = fixture.debugElement.query(By.css('.mode-badge .metadata-tooltip'));

            const modeKey = hostComponent.gameDisplay.mode.toLowerCase() as keyof typeof GAME_MODE_META;
            const expectedTooltip = GAME_MODE_META[modeKey]?.tooltip;

            expect(modeTooltip.nativeElement.textContent).toBe(expectedTooltip);
        });

        it('should render description with correct content', () => {
            const descriptionElement = fixture.debugElement.query(By.css('.description'));
            expect(descriptionElement.nativeElement.textContent).toBe(hostComponent.gameDisplay.description);
        });

        it('should render date with correct content', () => {
            const dateElement = fixture.debugElement.query(By.css('.date'));
            const datePipe = new DatePipe('en-US');
            const formattedDate = datePipe.transform(hostComponent.gameDisplay.lastModified, 'dd MMM yyyy, HH:mm');

            expect(dateElement.nativeElement.textContent).toContain(formattedDate);
        });
    });
});
*/

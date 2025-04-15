/* eslint-disable @typescript-eslint/no-magic-numbers */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { SPAWN_POINTS_REQUIREMENTS_BY_SIZE } from '@app/constants/game-board-editor.constants';
import { STATE_DEFAULTS, STATE_PARAMS } from '@app/constants/game-state.constants';
import { ROUTES } from '@app/constants/routes.constants';
import { GameEditionPageMode } from '@app/enums/game.enum';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';

import { GameEditionSetupPageComponent } from './game-edition-setup-page.component';

fdescribe('GameEditionSetupPageComponent', () => {
    let component: GameEditionSetupPageComponent;
    let fixture: ComponentFixture<GameEditionSetupPageComponent>;
    let routerSpy: jasmine.SpyObj<Router>;

    beforeEach(async () => {
        routerSpy = jasmine.createSpyObj('Router', ['navigate']);

        await TestBed.configureTestingModule({
            imports: [GameEditionSetupPageComponent],
            providers: [{ provide: Router, useValue: routerSpy }],
        }).compileComponents();

        fixture = TestBed.createComponent(GameEditionSetupPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should initialize form controls with default values', () => {
        expect(component.gameMode.value).toEqual(STATE_DEFAULTS.form.gameMode);
        expect(component.gameSize.value).toEqual(STATE_DEFAULTS.form.gameSize);
    });

    it('should select game mode if not disabled', () => {
        const enabledMode = GameMode.Classic;
        component.selectGameMode(enabledMode);
        expect(component.gameMode.value).toBe(enabledMode);
    });

    it('should not select game mode if disabled', () => {
        const initialMode = component.gameMode.value;
        const disabledMode = GameMode.CaptureTheFlag;
        component.selectGameMode(disabledMode);
        expect(component.gameMode.value).toBe(initialMode);
    });

    it('should select game size', () => {
        const newSize = GameSize.Large;
        component.selectGameSize(newSize);
        expect(component.gameSize.value).toBe(newSize);
    });

    it('should have gameModes and gameSizes arrays populated', () => {
        expect(component.gameModes).toEqual(Object.values(GameMode));
        expect(component.gameSizes).toEqual(Object.values(GameSize));
    });

    describe('Template Helper Methods', () => {
        it('should return correct mode icon', () => {
            expect(component.getModeIcon(GameMode.Classic)).toEqual('videogame_asset');
        });

        it('should return correct mode description', () => {
            expect(component.getModeDescription(GameMode.Classic)).toContain('Gagnez 3 combats pour remporter la partie');
        });

        it('should return correct size icon', () => {
            expect(component.getSizeIcon(GameSize.Small)).toEqual('photo_size_select_small');
        });

        it('should return correct size description', () => {
            expect(component.getSizeDescription(GameSize.Medium)).toEqual('Plateau de 15x15');
        });

        it('should return correct max players for size', () => {
            const expectedMaxPlayers = SPAWN_POINTS_REQUIREMENTS_BY_SIZE[GameSize.Large][0].stock;
            expect(component.getMaxPlayersForSize(GameSize.Large)).toEqual(expectedMaxPlayers);
        });

        it('should return correct required items for size', () => {
            expect(component.getRequiredItemsForSize(GameSize.Small)).toEqual(2);
        });

        it('should correctly identify disabled modes', () => {
            expect(component.isModeDisabled(GameMode.CaptureTheFlag)).toBeTrue();
            expect(component.isModeDisabled(GameMode.Classic)).toBeFalse();
        });
    });

    it('should navigate to create game page with correct params on onSubmit', () => {
        component.gameMode.setValue(GameMode.Classic);
        component.gameSize.setValue(GameSize.Medium);

        component.onSubmit();

        expect(routerSpy.navigate).toHaveBeenCalledWith([ROUTES.admin.createGame], {
            queryParams: {
                [STATE_PARAMS.game.mode]: GameMode.Classic,
                [STATE_PARAMS.game.size]: GameSize.Medium,
            },
            state: {
                pageMode: GameEditionPageMode.Creating,
            },
        });
    });

    it('should navigate to games list on returnToGames', () => {
        component.returnToGames();

        expect(routerSpy.navigate).toHaveBeenCalledWith([ROUTES.admin.games]);
    });

    it('should call onSubmit when create button is clicked', () => {
        spyOn(component, 'onSubmit');

        const createButton = fixture.debugElement.query(By.css('.create-button'));
        createButton.nativeElement.click();
        fixture.detectChanges();

        expect(component.onSubmit).toHaveBeenCalled();
    });

    it('should call returnToGames when return button is clicked', () => {
        spyOn(component, 'returnToGames');

        const returnButton = fixture.debugElement.query(By.css('.return-button'));
        returnButton.nativeElement.click();
        fixture.detectChanges();

        expect(component.returnToGames).toHaveBeenCalled();
    });
});

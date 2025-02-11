import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CommonModule } from '@angular/common';
import { GameManagementService } from '@app/services/game-management.service';
import { GameDisplayDto } from '@common/dto/game.dto';
import { GameMode } from '@common/enums/game/game-mode.enum';
import { GameSize } from '@common/enums/game/game-size.enum';
import { of } from 'rxjs';
import { GameListPanelComponent } from './game-list-panel.component';

describe('GameListPanelComponent', () => {
    let component: GameListPanelComponent;
    let fixture: ComponentFixture<GameListPanelComponent>;
    let gameManagementService: jasmine.SpyObj<GameManagementService>;

    const mockGames: GameDisplayDto[] = [
        {
            id: '1',
            name: 'Game 1',
            size: GameSize['10x10'],
            gameMode: GameMode.CLASSIC,
            previewImageUrl: 'url1',
            lastModified: '2025-01-27',
            description: 'Description 1',
            visibility: true,
        },
        {
            id: '2',
            name: 'Game 2',
            size: GameSize['15x15'],
            gameMode: GameMode.CTF,
            previewImageUrl: 'url2',
            lastModified: '2025-01-26',
            description: 'Description 2',
            visibility: false,
        },
    ];

    beforeEach(async () => {
        const spy = jasmine.createSpyObj('GameManagementService', ['getAllGamesBlueprints', 'deleteGameBlueprint']);

        await TestBed.configureTestingModule({
            imports: [GameListPanelComponent, CommonModule],
            providers: [{ provide: GameManagementService, useValue: spy }],
        }).compileComponents();

        fixture = TestBed.createComponent(GameListPanelComponent);
        component = fixture.componentInstance;
        gameManagementService = TestBed.inject(GameManagementService) as jasmine.SpyObj<GameManagementService>;

        gameManagementService.getAllGamesBlueprints.and.returnValue(of(mockGames));

        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should fetch games and assign to games$', () => {
        component.ngOnInit();
        fixture.detectChanges();

        component.games$.subscribe((games) => {
            expect(games.length).toBe(2);
            expect(games).toEqual(mockGames);
        });
    });

    it('should emit createSession event when onCreateSession is called', () => {
        spyOn(component.createSession, 'emit');
        const gameId = '1';
        component.onCreateSession(gameId);

        expect(component.createSession.emit).toHaveBeenCalledWith(gameId);
    });

    it('should emit editGame event when onEditGame is called', () => {
        spyOn(component.editGame, 'emit');
        const gameId = '1';
        component.onEditGame(gameId);

        expect(component.editGame.emit).toHaveBeenCalledWith(gameId);
    });

    it('should call deleteGameBlueprint and update games$ when onDeleteGame is called', () => {
        const updatedGames: GameDisplayDto[] = [mockGames[1]];

        gameManagementService.deleteGameBlueprint.and.returnValue(of(updatedGames));

        component.onDeleteGame(mockGames[0].id);

        fixture.detectChanges();

        component.games$.subscribe((games) => {
            expect(games.length).toBe(1);
            expect(games).toEqual(updatedGames);
        });
    });

    it('should call getAllGamesBlueprints when loadGames is triggered', () => {
        component.ngOnInit();
        expect(gameManagementService.getAllGamesBlueprints).toHaveBeenCalledWith(component.isAdmin);
    });

    it('should call getAllGamesBlueprints when onReload is called', () => {
        component.onReload();
        expect(gameManagementService.getAllGamesBlueprints).toHaveBeenCalledWith(component.isAdmin);
    });
});

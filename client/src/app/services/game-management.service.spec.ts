import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Game } from '@app/interfaces/game';

import { GameManagementService } from '@app/services/game-management.service';
import { AccessRole } from '@common/enums/access-role.enum';
import { GameMode } from '@common/enums/game/game-mode.enum';
import { GameSize } from '@common/enums/game/game-size.enum';

describe('GameManagementService', () => {
    let service: GameManagementService;
    let httpTestingController: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [provideHttpClient(), provideHttpClientTesting()],
        });
        service = TestBed.inject(GameManagementService);
        httpTestingController = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        httpTestingController.verify();
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should fetch all game blueprints with admin role', () => {
        const mockGames: Game[] = [
            {
                id: '1',
                name: 'Game 1',
                description: 'Description 1',
                size: GameSize['10x10'],
                gameMode: GameMode.CLASSIC,
                previewImageUrl: 'http://example.com/image1.jpg',
                lastModified: '2023-10-01',
                visibility: true,
            },
            {
                id: '2',
                name: 'Game 2',
                description: 'Description 2',
                size: GameSize['15x15'],
                gameMode: GameMode.CTF,
                previewImageUrl: 'http://example.com/image2.jpg',
                lastModified: '2023-10-02',
                visibility: false,
            },
        ];

        service.getAllGamesBlueprints(true).subscribe((games) => {
            expect(games).toEqual(mockGames);
        });

        const req = httpTestingController.expectOne(`${service['baseUrl']}`);
        expect(req.request.method).toEqual('GET');
        expect(req.request.headers.get('role')).toEqual(AccessRole.ADMIN);

        req.flush(mockGames);
    });

    it('should fetch all game blueprints with user role', () => {
        const mockGames: Game[] = [
            {
                id: '1',
                name: 'Game 1',
                description: 'Description 1',
                size: GameSize['10x10'],
                gameMode: GameMode.CLASSIC,
                previewImageUrl: 'http://example.com/image1.jpg',
                lastModified: '2023-10-01',
                visibility: true,
            },
        ];

        service.getAllGamesBlueprints(false).subscribe((games) => {
            expect(games).toEqual(mockGames);
        });

        const req = httpTestingController.expectOne(`${service['baseUrl']}`);
        expect(req.request.method).toEqual('GET');
        expect(req.request.headers.get('role')).toEqual(AccessRole.USER);

        req.flush(mockGames);
    });

    it('should delete a game blueprint', () => {
        const gameId = '1';
        const mockResponse: Game[] = [];

        service.deleteGameBlueprint(gameId).subscribe((games) => {
            expect(games).toEqual(mockResponse);
        });

        const req = httpTestingController.expectOne(`${service['baseUrl']}/${gameId}`);
        expect(req.request.method).toEqual('DELETE');

        req.flush(mockResponse);
    });

    it('should toggle game visibility', () => {
        const gameId = '1';
        const visibility = true;
        const mockResponse = true;

        service.toggleVisibility(gameId, visibility).subscribe((result) => {
            expect(result).toEqual(mockResponse);
        });

        const req = httpTestingController.expectOne(`${service['baseUrl']}/${gameId}?visibility=${visibility}`);
        expect(req.request.method).toEqual('PUT');

        req.flush(mockResponse);
    });

    it('should check if a game exists', () => {
        const gameId = '1';
        const mockResponse = true;

        service.checkIfGameExists(gameId).subscribe((exists) => {
            expect(exists).toEqual(mockResponse);
        });

        const req = httpTestingController.expectOne(`${service['baseUrl']}/${gameId}/exists`);
        expect(req.request.method).toEqual('GET');

        req.flush(mockResponse);
    });
});

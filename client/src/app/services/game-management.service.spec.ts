import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { GameManagementService } from '@app/services/game-management.service';
import { DisplayGameDto } from '@common/dto/game.dto';
import { GameMode, GameSize, GameVisibility } from '@common/enums/game';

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
        const mockGames: DisplayGameDto[] = [
            {
                id: '1',
                name: 'Game 1',
                description: 'Description 1',
                mapSize: GameSize.SMALL_10x10,
                mode: GameMode.CLASSIC,
                mapImageUrl: 'http://example.com/image1.jpg',
                lastModified: new Date('2023-10-01'),
                visibility: false,
            },
            {
                id: '2',
                name: 'Game 2',
                description: 'Description 2',
                mapSize: GameSize.MEDIUM_15x15,
                mode: GameMode.CAPTURE_THE_FLAG,
                mapImageUrl: 'http://example.com/image2.jpg',
                lastModified: new Date('2023-10-02'),
                visibility: false,
            },
        ];

        service.getAllGamesBlueprints(true).subscribe((games) => {
            expect(games).toEqual(mockGames);
        });

        const req = httpTestingController.expectOne(`${service['baseUrl']}/displays`);
        expect(req.request.method).toEqual('GET');
        expect(req.request.headers.get('role')).toEqual(GameVisibility.ADMIN);

        req.flush(mockGames);
    });

    it('should fetch all game blueprints with user role', () => {
        const mockGames: DisplayGameDto[] = [
            {
                id: '1',
                name: 'Game 1',
                description: 'Description 1',
                mapSize: GameSize.SMALL_10x10,
                mode: GameMode.CLASSIC,
                mapImageUrl: 'http://example.com/image1.jpg',
                lastModified: new Date('2023-10-01'),
                visibility: true,
            },
        ];

        service.getAllGamesBlueprints(false).subscribe((games) => {
            expect(games).toEqual(mockGames);
        });

        const req = httpTestingController.expectOne(`${service['baseUrl']}/displays`);
        expect(req.request.method).toEqual('GET');
        expect(req.request.headers.get('role')).toEqual(GameVisibility.USER);

        req.flush(mockGames);
    });

    it('should delete a game blueprint', () => {
        const gameId = '1';
        const mockResponse: DisplayGameDto[] = [];

        service.deleteGameBlueprint(gameId, false).subscribe((games) => {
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

    it('should check if a game exists (game does not exist)', () => {
        const gameId = '1';

        service.checkIfGameExists(gameId).subscribe((exists) => {
            expect(exists).toBeFalse();
        });

        const req = httpTestingController.expectOne(`${service['baseUrl']}/${gameId}`);
        expect(req.request.method).toEqual('HEAD');
        req.flush(null, { status: 404, statusText: 'Not Found' });
    });

    it('should check if a game exists (game exists)', () => {
        const gameId = '1';

        service.checkIfGameExists(gameId).subscribe((exists) => {
            expect(exists).toBeTrue();
        });

        const req = httpTestingController.expectOne(`${service['baseUrl']}/${gameId}`);
        expect(req.request.method).toEqual('HEAD');
        req.flush(null, { status: 200, statusText: 'OK' });
    });
});

import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { GameManagementService } from '@app/services/game-management.service';
import { DisplayGameDto, GameDto } from '@common/dto/game.dto';
import { GameMode, GameSize } from '@common/enums/game';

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
        expect(req.request.headers.get('role')).toEqual(null);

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
        expect(req.request.headers.get('role')).toEqual(null);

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

    it('should fetch a specific game by ID', () => {
        const gameId = '1';
        const mockGame: GameDto = {
            name: 'Game 1',
            mode: GameMode.CLASSIC,
            mapSize: GameSize.SMALL_10x10,
            map: {
                tiles: [
                    [
                        { type: 'grass', position: { row: 0, col: 0 } },
                        { type: 'water', position: { row: 0, col: 1 } },
                    ],
                    [
                        { type: 'wall', position: { row: 1, col: 0 } },
                        { type: 'ice', position: { row: 1, col: 1 } },
                    ],
                ],
                items: [
                    { position: { row: 0, col: 0 }, type: 'potion' },
                    { position: { row: 1, col: 1 }, type: 'trap' },
                ],
            },
            description: 'Description 1',
            mapImageUrl: 'http://example.com/image1.jpg',
            visibility: true,
        };

        service.getGame(gameId).subscribe((game) => {
            expect(game).toEqual(mockGame);
        });

        const req = httpTestingController.expectOne(`${service['baseUrl']}/${gameId}`);
        expect(req.request.method).toEqual('GET');

        req.flush(mockGame);
    });
});

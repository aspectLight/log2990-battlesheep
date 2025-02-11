import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CharacterCreationHelper } from '@app/classes/character-creation-helper';
import { Character } from '@app/interfaces/character.interface';
import { CreateSessionDto } from '@app/interfaces/create-session.interface';
import { API_PATHS } from '@common/constants/api-paths';
import { SessionStateService } from './session-state.service';

describe('SessionStateService', () => {
    let service: SessionStateService;
    let httpMock: HttpTestingController;
    let characterCreationHelperSpy: jasmine.SpyObj<CharacterCreationHelper>;

    const mockCharacter: Character = {
        id: '1',
        name: 'Test Character',
        attributes: {
            health: 100,
            speed: 10,
            attack: 15,
            defense: 5,
        },
        imageId: 'image123',
        choice: 'attack',
    };

    beforeEach(() => {
        characterCreationHelperSpy = jasmine.createSpyObj('CharacterCreationHelper', ['initCharacter']);
        characterCreationHelperSpy.initCharacter.and.returnValue(mockCharacter);

        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: CharacterCreationHelper, useValue: characterCreationHelperSpy },
                SessionStateService,
            ],
        });
        service = TestBed.inject(SessionStateService);
        httpMock = TestBed.inject(HttpTestingController);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should reset session correctly', () => {
        service['session'] = {
            gameId: '123',
            character: mockCharacter,
            sessionToken: 'token123',
        } as CreateSessionDto;
        service.resetSession();
        expect(service['session']).toBeNull();
    });

    it('should save and get character correctly', () => {
        service.saveCharacter(mockCharacter);
        expect(service.getCharacter()).toEqual(mockCharacter);
    });

    it('should reset character correctly', () => {
        service.saveCharacter(mockCharacter);
        service.resetCharacter();
        expect(service.getCharacter()).toEqual(mockCharacter);
    });

    it('should reset session gameId correctly', () => {
        service['session'] = {
            gameId: '123',
            character: mockCharacter,
            sessionToken: 'token123',
        } as CreateSessionDto;
        service.resetSessionGameId();
        expect(service['session'].gameId).toBe('');
    });

    it('should save session gameId correctly', () => {
        service['session'] = {
            gameId: '',
            character: mockCharacter,
            sessionToken: 'token123',
        } as CreateSessionDto;
        service.saveSessionGameId('456');
        expect(service['session'].gameId).toBe('456');
    });

    it('should fetch and save session token correctly', () => {
        const mockToken = '1234';
        service.fetchAndSaveSessionToken().subscribe((token) => {
            expect(token).toBe(mockToken);
            expect(service['session']?.sessionToken).toBe(mockToken);
        });

        const req = httpMock.expectOne(`${service['baseUrl']}${API_PATHS.accessCode}`);
        expect(req.request.method).toBe('GET');
        req.flush({ code: mockToken });
    });

    it('should submit session creation request', () => {
        const mockSession: CreateSessionDto = {
            gameId: '123',
            character: mockCharacter,
            sessionToken: 'token123',
        };
        service['session'] = mockSession;

        service.submitSessionCreationRequest().subscribe();
        const req = httpMock.expectOne(`${service['baseUrl']}`);

        expect(req.request.method).toBe('POST');
        expect(req.request.body).toEqual(mockSession);

        req.flush({}, { status: 200, statusText: 'OK' });
    });

    afterEach(() => {
        httpMock.verify();
    });
});

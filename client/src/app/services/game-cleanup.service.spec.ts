import { TestBed } from '@angular/core/testing';
import { CharacterCreationService } from './character-creation.service';
import { GameCleanupService } from './game-cleanup.service';
import { GameMetadataService } from './game-metadata.service';
import { JoinSessionService } from './join-session.service';
import { LobbyFacadeService } from './lobby-facade.service';
import { LobbyStateService } from './lobby-state.service';
import { SocketClientService } from './socket-client.service';

describe('GameCleanupService', () => {
    let service: GameCleanupService;
    let gameMetadataService: jasmine.SpyObj<GameMetadataService>;
    let lobbyFacadeService: jasmine.SpyObj<LobbyFacadeService>;
    let characterCreationService: jasmine.SpyObj<CharacterCreationService>;
    let joinSessionService: jasmine.SpyObj<JoinSessionService>;
    let socketClientService: jasmine.SpyObj<SocketClientService>;
    let lobbyStateService: jasmine.SpyObj<LobbyStateService>;

    const mockSocketId = 'socket-123';

    beforeEach(() => {
        // Create spy objects for all dependencies
        const gameMetadataServiceSpy = jasmine.createSpyObj('GameMetadataService', ['reset']);
        const lobbyFacadeServiceSpy = jasmine.createSpyObj('LobbyFacadeService', ['cleanup']);
        const characterCreationServiceSpy = jasmine.createSpyObj('CharacterCreationService', ['cleanup']);
        const joinSessionServiceSpy = jasmine.createSpyObj('JoinSessionService', ['clearErrorMessage']);
        const socketClientServiceSpy = jasmine.createSpyObj('SocketClientService', ['getSocketId']);
        const lobbyStateServiceSpy = jasmine.createSpyObj('LobbyStateService', ['updateCurrentPlayerId']);

        // Configure getSocketId to return the mock socket ID
        socketClientServiceSpy.getSocketId.and.returnValue(mockSocketId);

        TestBed.configureTestingModule({
            providers: [
                GameCleanupService,
                { provide: GameMetadataService, useValue: gameMetadataServiceSpy },
                { provide: LobbyFacadeService, useValue: lobbyFacadeServiceSpy },
                { provide: CharacterCreationService, useValue: characterCreationServiceSpy },
                { provide: JoinSessionService, useValue: joinSessionServiceSpy },
                { provide: SocketClientService, useValue: socketClientServiceSpy },
                { provide: LobbyStateService, useValue: lobbyStateServiceSpy },
            ],
        });

        service = TestBed.inject(GameCleanupService);
        gameMetadataService = TestBed.inject(GameMetadataService) as jasmine.SpyObj<GameMetadataService>;
        lobbyFacadeService = TestBed.inject(LobbyFacadeService) as jasmine.SpyObj<LobbyFacadeService>;
        characterCreationService = TestBed.inject(CharacterCreationService) as jasmine.SpyObj<CharacterCreationService>;
        joinSessionService = TestBed.inject(JoinSessionService) as jasmine.SpyObj<JoinSessionService>;
        socketClientService = TestBed.inject(SocketClientService) as jasmine.SpyObj<SocketClientService>;
        lobbyStateService = TestBed.inject(LobbyStateService) as jasmine.SpyObj<LobbyStateService>;
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('cleanupGameState', () => {
        it('should call cleanup on all services', () => {
            // Act
            service.cleanupGameState();

            // Assert
            expect(gameMetadataService.reset).toHaveBeenCalled();
            expect(lobbyFacadeService.cleanup).toHaveBeenCalled();
            expect(characterCreationService.cleanup).toHaveBeenCalled();
            expect(joinSessionService.clearErrorMessage).toHaveBeenCalled();
        });

        it('should preserve the socket ID after cleanup', () => {
            // Act
            service.cleanupGameState();

            // Assert
            expect(socketClientService.getSocketId).toHaveBeenCalled();
            expect(lobbyStateService.updateCurrentPlayerId).toHaveBeenCalledWith(mockSocketId);
        });

        it('should not restore socket ID if none exists', () => {
            // Arrange
            socketClientService.getSocketId.and.returnValue(undefined);

            // Act
            service.cleanupGameState();

            // Assert
            expect(socketClientService.getSocketId).toHaveBeenCalled();
            expect(lobbyStateService.updateCurrentPlayerId).not.toHaveBeenCalled();
        });
    });
});

/* 
import { TestBed } from '@angular/core/testing';
import { CharacterCreationService } from '@app/services/character-creation/character-creation.service';
import { GameBoardService } from '@app/services/game-board/game-board.service';
import { GameInitializationSocketService } from '@app/services/game-initialization-socket/game-initialization-socket.service';
import { GameMetadataService } from '@app/services/game-metadata/game-metadata.service';
import { JoinSessionService } from '@app/services/join-session/join-session.service';
import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';
import { LobbyStateService } from '@app/services/lobby-state/lobby-state.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { GameCleanupService } from './game-cleanup.service';

fdescribe('GameCleanupService', () => {
    let service: GameCleanupService;
    let gameMetadataService: jasmine.SpyObj<GameMetadataService>;
    let lobbyFacadeService: jasmine.SpyObj<LobbyFacadeService>;
    let characterCreationService: jasmine.SpyObj<CharacterCreationService>;
    let joinSessionService: jasmine.SpyObj<JoinSessionService>;
    let socketClientService: jasmine.SpyObj<SocketClientService>;
    let lobbyStateService: jasmine.SpyObj<LobbyStateService>;
    let gameInitSocketService: jasmine.SpyObj<GameInitializationSocketService>;
    let gameBoardService: jasmine.SpyObj<GameBoardService>;

    const mockSocketId = 'socket-123';

    beforeEach(() => {
        // Create spy objects for all dependencies
        const gameMetadataServiceSpy = jasmine.createSpyObj('GameMetadataService', ['reset']);
        const lobbyFacadeServiceSpy = jasmine.createSpyObj('LobbyFacadeService', ['cleanup']);
        const characterCreationServiceSpy = jasmine.createSpyObj('CharacterCreationService', ['cleanup']);
        const joinSessionServiceSpy = jasmine.createSpyObj('JoinSessionService', ['clearErrorMessage']);
        const socketClientServiceSpy = jasmine.createSpyObj('SocketClientService', ['getSocketId', 'isSocketAlive', 'connect']);
        const lobbyStateServiceSpy = jasmine.createSpyObj('LobbyStateService', ['updateCurrentPlayerId']);
        const gameInitSocketServiceSpy = jasmine.createSpyObj('GameInitializationSocketService', ['reset']);
        const gameBoardServiceSpy = jasmine.createSpyObj('GameBoardService', ['reset']);

        // Configure getSocketId to return the mock socket ID
        socketClientServiceSpy.getSocketId.and.returnValue(mockSocketId);
        socketClientServiceSpy.isSocketAlive.and.returnValue(true);

        TestBed.configureTestingModule({
            providers: [
                GameCleanupService,
                { provide: GameMetadataService, useValue: gameMetadataServiceSpy },
                { provide: LobbyFacadeService, useValue: lobbyFacadeServiceSpy },
                { provide: CharacterCreationService, useValue: characterCreationServiceSpy },
                { provide: JoinSessionService, useValue: joinSessionServiceSpy },
                { provide: SocketClientService, useValue: socketClientServiceSpy },
                { provide: LobbyStateService, useValue: lobbyStateServiceSpy },
                { provide: GameInitializationSocketService, useValue: gameInitSocketServiceSpy },
                { provide: GameBoardService, useValue: gameBoardServiceSpy },
            ],
        });

        service = TestBed.inject(GameCleanupService);
        gameMetadataService = TestBed.inject(GameMetadataService) as jasmine.SpyObj<GameMetadataService>;
        lobbyFacadeService = TestBed.inject(LobbyFacadeService) as jasmine.SpyObj<LobbyFacadeService>;
        characterCreationService = TestBed.inject(CharacterCreationService) as jasmine.SpyObj<CharacterCreationService>;
        joinSessionService = TestBed.inject(JoinSessionService) as jasmine.SpyObj<JoinSessionService>;
        socketClientService = TestBed.inject(SocketClientService) as jasmine.SpyObj<SocketClientService>;
        lobbyStateService = TestBed.inject(LobbyStateService) as jasmine.SpyObj<LobbyStateService>;
        gameInitSocketService = TestBed.inject(GameInitializationSocketService) as jasmine.SpyObj<GameInitializationSocketService>;
        gameBoardService = TestBed.inject(GameBoardService) as jasmine.SpyObj<GameBoardService>;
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
            expect(gameInitSocketService.reset).toHaveBeenCalled();
            expect(gameBoardService.reset).toHaveBeenCalled();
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

        it('should reconnect socket if it was previously connected but is now disconnected', () => {
            // Arrange - Return true for first call (to set isSocketConnected=true) then false for subsequent call
            socketClientService.isSocketAlive.and.returnValues(true, false);

            // Act
            service.cleanupGameState();

            // Assert
            expect(socketClientService.isSocketAlive).toHaveBeenCalledTimes(2);
            expect(socketClientService.connect).toHaveBeenCalled();
        });

        it('should not attempt to reconnect when socket was never connected', () => {
            // Arrange - Socket was never alive
            socketClientService.isSocketAlive.and.returnValue(false);

            // Act
            service.cleanupGameState();

            // Assert
            expect(socketClientService.isSocketAlive).toHaveBeenCalled();
            expect(socketClientService.connect).not.toHaveBeenCalled();
        });
    });
});

*/

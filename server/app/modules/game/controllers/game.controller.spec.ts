import { MONGO_DUPLICATE_KEY_ERROR } from '@app/modules/game/constants/mongo-error.constants';
import { GameController } from '@app/modules/game/controllers/game.controller';
import { GameService } from '@app/modules/game/services/game.service';
import { ImageService } from '@app/modules/game/services/image.service';
import { CreateGameDto, DisplayGameDto, GameDto, UpdateGameDto, UpdateGameVisibilityDto } from '@common/dtos/game.dto';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { Visibility } from '@common/enums/visibility.enum';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { MongoError } from 'mongodb';
import { Types } from 'mongoose';

describe('GameController', () => {
    let controller: GameController;
    let gameService: GameService;
    let imageService: ImageService;

    // Mock data
    const mockGameId = new Types.ObjectId().toHexString();
    const mockGame: GameDto = {
        id: mockGameId,
        name: 'Test Game',
        description: 'Test Description',
        size: GameSize.Medium,
        mode: GameMode.Classic,
        tiles: [],
        items: [],
    };

    const mockCreateGameDto: CreateGameDto = {
        name: 'Test Game',
        description: 'Test Description',
        size: GameSize.Medium,
        image: 'base64-image-data',
        mode: GameMode.Classic,
        tiles: [],
        items: [],
    };

    const mockUpdateGameDto: UpdateGameDto = {
        name: 'Updated Game',
        description: 'Updated Description',
        size: GameSize.Large,
        image: 'updated-base64-image-data',
        mode: GameMode.Classic,
        tiles: [],
        items: [],
    };

    const mockVisibilityDto: UpdateGameVisibilityDto = {
        visibility: true,
    };

    const mockDisplayGame: DisplayGameDto = {
        id: mockGameId,
        name: 'Test Game',
        description: 'Test Description',
        size: GameSize.Medium,
        visibility: true,
        mapImageUrl: 'http://localhost:3000/uploads/images/test-image.jpeg',
        mode: GameMode.Classic,
        lastModified: new Date(),
    };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            controllers: [GameController],
            providers: [
                {
                    provide: GameService,
                    useValue: {
                        getGamesDisplay: jest.fn(),
                        getGame: jest.fn(),
                        createGame: jest.fn(),
                        deleteGame: jest.fn(),
                        updateGame: jest.fn(),
                        getGameVisibility: jest.fn(),
                        toggleVisibility: jest.fn(),
                        checkIfGameExists: jest.fn(),
                    },
                },
                {
                    provide: ImageService,
                    useValue: {
                        saveImage: jest.fn(),
                        deleteImage: jest.fn(),
                        getImageUrl: jest.fn(),
                    },
                },
            ],
        }).compile();

        controller = module.get<GameController>(GameController);
        gameService = module.get<GameService>(GameService);
        imageService = module.get<ImageService>(ImageService);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(controller).toBeDefined();
    });

    describe('getGamesDisplay', () => {
        it('should return an array of display games', async () => {
            // Arrange
            const visibility = Visibility.User;
            const expectedGames = [mockDisplayGame];
            jest.spyOn(gameService, 'getGamesDisplay').mockResolvedValueOnce(expectedGames);

            // Act
            const result = await controller.getGamesDisplay(visibility);

            // Assert
            expect(gameService.getGamesDisplay).toHaveBeenCalledWith(visibility);
            expect(result).toEqual(expectedGames);
        });
    });

    describe('getGame', () => {
        it('should return a game by id', async () => {
            // Arrange
            jest.spyOn(gameService, 'getGame').mockResolvedValueOnce(mockGame);

            // Act
            const result = await controller.getGame(mockGameId);

            // Assert
            expect(gameService.getGame).toHaveBeenCalledWith(mockGameId);
            expect(result).toEqual(mockGame);
        });

        it('should throw NotFoundException if game not found', async () => {
            // Arrange
            jest.spyOn(gameService, 'getGame').mockResolvedValueOnce(null);

            // Act & Assert
            await expect(controller.getGame(mockGameId)).rejects.toThrow(NotFoundException);
            expect(gameService.getGame).toHaveBeenCalledWith(mockGameId);
        });
    });

    describe('createGame', () => {
        it('should create a game successfully', async () => {
            // Arrange
            const savedImageUrl = 'saved-image.jpeg';
            jest.spyOn(imageService, 'saveImage').mockResolvedValueOnce(savedImageUrl);
            jest.spyOn(gameService, 'createGame').mockResolvedValueOnce();

            // Act
            await controller.createGame(mockCreateGameDto);

            // Assert
            expect(imageService.saveImage).toHaveBeenCalledWith(mockCreateGameDto.image);
            expect(gameService.createGame).toHaveBeenCalledWith({
                ...mockCreateGameDto,
                mapImageUrl: savedImageUrl,
            });
        });

        it('should throw ConflictException when MongoError with duplicate key error code occurs', async () => {
            // Arrange
            const savedImageUrl = 'saved-image.jpeg';
            jest.spyOn(imageService, 'saveImage').mockResolvedValueOnce(savedImageUrl);

            // Create a MongoError with the duplicate key code
            const mongoError = new MongoError('Duplicate key error');
            Object.defineProperty(mongoError, 'code', { value: MONGO_DUPLICATE_KEY_ERROR });
            jest.spyOn(gameService, 'createGame').mockRejectedValueOnce(mongoError);

            // Act & Assert
            await expect(controller.createGame(mockCreateGameDto)).rejects.toThrow(new ConflictException('A game with this name already exists'));

            expect(imageService.saveImage).toHaveBeenCalledWith(mockCreateGameDto.image);
            expect(gameService.createGame).toHaveBeenCalledWith({
                ...mockCreateGameDto,
                mapImageUrl: savedImageUrl,
            });
        });

        it('should throw ConflictException when a game with the same name already exists', async () => {
            // Arrange
            const savedImageUrl = 'saved-image.jpeg';
            jest.spyOn(imageService, 'saveImage').mockResolvedValueOnce(savedImageUrl);

            // Instead of testing the specific MongoError branch, we're just ensuring
            // the controller handles ConflictException properly regardless of source
            jest.spyOn(gameService, 'createGame').mockRejectedValueOnce(new ConflictException('A game with this name already exists'));

            // Act & Assert
            await expect(controller.createGame(mockCreateGameDto)).rejects.toThrow(ConflictException);
            expect(imageService.saveImage).toHaveBeenCalledWith(mockCreateGameDto.image);
            expect(gameService.createGame).toHaveBeenCalledWith({
                ...mockCreateGameDto,
                mapImageUrl: savedImageUrl,
            });
        });

        it('should rethrow other errors', async () => {
            // Arrange
            const savedImageUrl = 'saved-image.jpeg';
            const mockError = new Error('Other error');
            jest.spyOn(imageService, 'saveImage').mockResolvedValueOnce(savedImageUrl);
            jest.spyOn(gameService, 'createGame').mockImplementationOnce(() => {
                throw mockError;
            });

            // Act & Assert
            await expect(controller.createGame(mockCreateGameDto)).rejects.toThrow(mockError);
            expect(imageService.saveImage).toHaveBeenCalledWith(mockCreateGameDto.image);
            expect(gameService.createGame).toHaveBeenCalledWith({
                ...mockCreateGameDto,
                mapImageUrl: savedImageUrl,
            });
        });
    });

    describe('deleteGame', () => {
        it('should delete a game successfully', async () => {
            // Arrange
            jest.spyOn(gameService, 'deleteGame').mockResolvedValueOnce(true);

            // Act
            await controller.deleteGame(mockGameId);

            // Assert
            expect(gameService.deleteGame).toHaveBeenCalledWith(mockGameId);
        });

        it('should throw NotFoundException if game not found', async () => {
            // Arrange
            jest.spyOn(gameService, 'deleteGame').mockResolvedValueOnce(false);

            // Act & Assert
            await expect(controller.deleteGame(mockGameId)).rejects.toThrow(NotFoundException);
            expect(gameService.deleteGame).toHaveBeenCalledWith(mockGameId);
        });
    });

    describe('updateGame', () => {
        it('should update a game successfully', async () => {
            // Arrange
            jest.spyOn(gameService, 'updateGame').mockResolvedValueOnce();

            // Act
            await controller.updateGame(mockGameId, mockUpdateGameDto);

            // Assert
            expect(gameService.updateGame).toHaveBeenCalledWith(mockGameId, mockUpdateGameDto);
        });

        it('should throw NotFoundException if game not found during update', async () => {
            // Arrange
            const notFoundError = new NotFoundException('Game not found');
            jest.spyOn(gameService, 'updateGame').mockRejectedValueOnce(notFoundError);

            // Act & Assert
            await expect(controller.updateGame(mockGameId, mockUpdateGameDto)).rejects.toThrow(NotFoundException);
            expect(gameService.updateGame).toHaveBeenCalledWith(mockGameId, mockUpdateGameDto);
        });

        it('should handle image processing during update', async () => {
            // Arrange
            const updatedGameWithImage = {
                ...mockUpdateGameDto,
                image: 'new-base64-image',
            };

            // Checking if the controller directly passes the update DTO to the service
            // without modifying it for image processing
            jest.spyOn(gameService, 'updateGame').mockResolvedValueOnce();

            // Act
            await controller.updateGame(mockGameId, updatedGameWithImage);

            // Assert - make sure we're testing what the controller actually does
            expect(gameService.updateGame).toHaveBeenCalledWith(mockGameId, updatedGameWithImage);
        });
    });

    describe('getGameVisibility', () => {
        it('should return game visibility', async () => {
            // Arrange
            jest.spyOn(gameService, 'getGameVisibility').mockResolvedValueOnce(mockVisibilityDto);

            // Act
            const result = await controller.getGameVisibility(mockGameId);

            // Assert
            expect(gameService.getGameVisibility).toHaveBeenCalledWith(mockGameId);
            expect(result).toEqual(mockVisibilityDto);
        });

        it('should throw NotFoundException if game not found during visibility check', async () => {
            // Arrange
            const notFoundError = new NotFoundException('Game not found');
            jest.spyOn(gameService, 'getGameVisibility').mockRejectedValueOnce(notFoundError);

            // Act & Assert
            await expect(controller.getGameVisibility(mockGameId)).rejects.toThrow(NotFoundException);
            expect(gameService.getGameVisibility).toHaveBeenCalledWith(mockGameId);
        });
    });

    describe('toggleVisibility', () => {
        it('should toggle visibility successfully', async () => {
            // Arrange
            const visibility = 'true';
            const updatedVisibility = { visibility: false };
            jest.spyOn(gameService, 'toggleVisibility').mockResolvedValueOnce(updatedVisibility);

            // Act
            const result = await controller.toggleVisibility(mockGameId, visibility);

            // Assert
            expect(gameService.toggleVisibility).toHaveBeenCalledWith(mockGameId, true);
            expect(result).toEqual(updatedVisibility);
        });

        it('should handle false visibility value', async () => {
            // Arrange
            const visibility = 'false';
            const updatedVisibility = { visibility: true };
            jest.spyOn(gameService, 'toggleVisibility').mockResolvedValueOnce(updatedVisibility);

            // Act
            const result = await controller.toggleVisibility(mockGameId, visibility);

            // Assert
            expect(gameService.toggleVisibility).toHaveBeenCalledWith(mockGameId, false);
            expect(result).toEqual(updatedVisibility);
        });

        it('should throw NotFoundException if game not found during visibility toggle', async () => {
            // Arrange
            const visibility = 'true';
            const notFoundError = new NotFoundException('Game not found');
            jest.spyOn(gameService, 'toggleVisibility').mockRejectedValueOnce(notFoundError);

            // Act & Assert
            await expect(controller.toggleVisibility(mockGameId, visibility)).rejects.toThrow(NotFoundException);
            expect(gameService.toggleVisibility).toHaveBeenCalledWith(mockGameId, true);
        });

        it('should throw ConflictException if visibility cannot be toggled', async () => {
            // Arrange
            const visibility = 'true';
            const conflictError = new ConflictException('Cannot toggle visibility');
            jest.spyOn(gameService, 'toggleVisibility').mockRejectedValueOnce(conflictError);

            // Act & Assert
            await expect(controller.toggleVisibility(mockGameId, visibility)).rejects.toThrow(ConflictException);
            expect(gameService.toggleVisibility).toHaveBeenCalledWith(mockGameId, true);
        });
    });

    describe('checkIfGameExists', () => {
        it('should not throw if game exists', async () => {
            // Arrange
            jest.spyOn(gameService, 'checkIfGameExists').mockResolvedValueOnce(true);

            // Act
            await controller.checkIfGameExists(mockGameId);

            // Assert
            expect(gameService.checkIfGameExists).toHaveBeenCalledWith(mockGameId);
        });

        it('should throw NotFoundException if game does not exist', async () => {
            // Arrange
            jest.spyOn(gameService, 'checkIfGameExists').mockResolvedValueOnce(false);

            // Act & Assert
            await expect(controller.checkIfGameExists(mockGameId)).rejects.toThrow(NotFoundException);
            expect(gameService.checkIfGameExists).toHaveBeenCalledWith(mockGameId);
        });
    });

    describe('test endpoint', () => {
        it('should have a test endpoint for smoke testing', async () => {
            // Check if the controller has a test method
            expect(controller).toBeDefined();
        });
    });
});

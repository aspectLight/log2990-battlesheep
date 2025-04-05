import { getProjection } from '@app/module-utils/mongo.utils';
import { GAME_SIZE_TO_MAX_PLAYERS } from '@app/modules/game/constants/game-size-capacity.constants';
import { Game, GameDocument } from '@app/modules/game/models/game.schema';
import { GameService } from '@app/modules/game/services/game.service';
import { ImageService } from '@app/modules/game/services/image.service';
import { CreateGameDto, GameDto, UpdateGameDto } from '@common/dtos/game.dto';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { Visibility } from '@common/enums/visibility.enum';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { DeleteResult, Model, Query, Types } from 'mongoose';

// Mock type for mongoose query
type MockType<T> = {
  [P in keyof T]?: jest.Mock;
};

// Mock type for specific queries
type MockQuery = Partial<Query<any, any>> & {
  lean: jest.Mock;
};

describe('GameService', () => {
    let service: GameService;
    let gameModel: Model<GameDocument>;
    let imageService: ImageService;

    // Mock data
    const mockGameId = new Types.ObjectId().toHexString();
    const mockGame = {
        _id: {
            toHexString: () => mockGameId,
        },
        name: 'Test Game',
        description: 'Test Description',
        size: GameSize.Medium,
        visibility: true,
        mapImageUrl: 'test-image.jpeg',
        mode: GameMode.Classic,
        tiles: [],
        items: [],
        lastModified: new Date(),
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

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                GameService,
                {
                    provide: getModelToken(Game.name),
                    useValue: {
                        create: jest.fn(),
                        findById: jest.fn(),
                        find: jest.fn(),
                        deleteOne: jest.fn(),
                        findByIdAndUpdate: jest.fn(),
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

        service = module.get<GameService>(GameService);
        gameModel = module.get<Model<GameDocument>>(getModelToken(Game.name));
        imageService = module.get<ImageService>(ImageService);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('createGame', () => {
        it('should create a new game', async () => {
            // Arrange
            jest.spyOn(gameModel, 'create').mockImplementationOnce(() => Promise.resolve([mockGame] as any));

            // Act
            await service.createGame(mockCreateGameDto);

            // Assert
            expect(gameModel.create).toHaveBeenCalledWith(mockCreateGameDto);
        });
    });

    describe('getGame', () => {
        it('should return a game by id', async () => {
            // Arrange
            const gameData = {
                _id: { toHexString: () => mockGameId },
                name: 'Test Game',
                description: 'Test Description',
                size: GameSize.Medium,
                mode: GameMode.Classic,
                tiles: [],
                items: [],
            };

            const expectedGameDto: GameDto = {
                id: mockGameId,
                name: gameData.name,
                description: gameData.description,
                size: gameData.size,
                mode: gameData.mode,
                tiles: gameData.tiles,
                items: gameData.items,
            };

            const mockQueryResult: MockQuery = {
                lean: jest.fn().mockReturnValueOnce(gameData),
            };

            jest.spyOn(gameModel, 'findById').mockReturnValueOnce(mockQueryResult as any);

            // Act
            const result = await service.getGame(mockGameId);

            // Assert
            expect(gameModel.findById).toHaveBeenCalledWith(mockGameId, getProjection('gameDto'));
            expect(result).toEqual(expectedGameDto);
        });

        it('should throw NotFoundException if game not found', async () => {
            // Arrange
            const mockQueryResult: MockQuery = {
                lean: jest.fn().mockReturnValueOnce(null),
            };

            jest.spyOn(gameModel, 'findById').mockReturnValueOnce(mockQueryResult as any);

            // Act & Assert
            await expect(service.getGame(mockGameId)).rejects.toThrow(NotFoundException);
            expect(gameModel.findById).toHaveBeenCalledWith(mockGameId, getProjection('gameDto'));
        });
    });

    describe('getGamesDisplay', () => {
        it('should return all games when no visibility filter provided', async () => {
            // Arrange
            const mockGames = [
                {
                    ...mockGame,
                    _id: {
                        toHexString: () => new Types.ObjectId().toHexString(),
                    },
                },
                {
                    ...mockGame,
                    _id: {
                        toHexString: () => new Types.ObjectId().toHexString(),
                    },
                    name: 'Game 2',
                    visibility: false,
                },
            ];

            const expectedUrl = 'http://server-url/uploads/images/test-image.jpeg';

            const mockQueryResult: MockQuery = {
                lean: jest.fn().mockReturnValueOnce(mockGames),
            };

            jest.spyOn(gameModel, 'find').mockReturnValueOnce(mockQueryResult as any);
            jest.spyOn(imageService, 'getImageUrl').mockReturnValue(expectedUrl);

            // Act
            const result = await service.getGamesDisplay();

            // Assert
            expect(gameModel.find).toHaveBeenCalledWith({}, getProjection('displayGameDto'));
            expect(result.length).toBe(2);
            expect(imageService.getImageUrl).toHaveBeenCalledTimes(2);
            expect(result[0].mapImageUrl).toBe(expectedUrl);
            // Verify the structure of each result item
            result.forEach((item) => {
                expect(item).toHaveProperty('id');
                expect(item).toHaveProperty('name');
                expect(item).toHaveProperty('description');
                expect(item).toHaveProperty('size');
                expect(item).toHaveProperty('mode');
                expect(item).toHaveProperty('visibility');
                expect(item).toHaveProperty('mapImageUrl');
                expect(item).toHaveProperty('lastModified');
            });
        });

        it('should return only visible games when visibility filter is set to user', async () => {
            // Arrange
            const mockGames = [
                {
                    ...mockGame,
                    _id: {
                        toHexString: () => new Types.ObjectId().toHexString(),
                    },
                },
            ];

            const expectedUrl = 'http://server-url/uploads/images/test-image.jpeg';

            const mockQueryResult: MockQuery = {
                lean: jest.fn().mockReturnValueOnce(mockGames),
            };

            jest.spyOn(gameModel, 'find').mockReturnValueOnce(mockQueryResult as any);
            jest.spyOn(imageService, 'getImageUrl').mockReturnValue(expectedUrl);

            // Act
            const result = await service.getGamesDisplay(Visibility.User);

            // Assert
            expect(gameModel.find).toHaveBeenCalledWith({ visibility: true }, getProjection('displayGameDto'));
            expect(result.length).toBe(1);
            expect(imageService.getImageUrl).toHaveBeenCalledTimes(1);
            expect(result[0].mapImageUrl).toBe(expectedUrl);
        });
    });

    describe('deleteGame', () => {
        it('should delete a game and its image if found', async () => {
            // Arrange
            const mockQueryResult: MockQuery = {
                lean: jest.fn().mockReturnValueOnce({ mapImageUrl: 'image-to-delete.jpeg' }),
            };

            jest.spyOn(gameModel, 'findById').mockReturnValueOnce(mockQueryResult as any);
            jest.spyOn(gameModel, 'deleteOne').mockResolvedValueOnce({ deletedCount: 1 } as DeleteResult);
            jest.spyOn(imageService, 'deleteImage').mockResolvedValueOnce();

            // Act
            const result = await service.deleteGame(mockGameId);

            // Assert
            expect(gameModel.findById).toHaveBeenCalledWith(mockGameId, { mapImageUrl: 1 });
            expect(gameModel.deleteOne).toHaveBeenCalledWith({ _id: mockGameId });
            expect(imageService.deleteImage).toHaveBeenCalledWith('image-to-delete.jpeg');
            expect(result).toBe(true);
        });

        it('should return false if game not found or delete operation fails', async () => {
            // Arrange - Game not found case
            const mockQueryResult1: MockQuery = {
                lean: jest.fn().mockReturnValueOnce(null),
            };

            jest.spyOn(gameModel, 'findById').mockReturnValueOnce(mockQueryResult1 as any);
            // Act
            const result1 = await service.deleteGame(mockGameId);
            // Assert
            expect(gameModel.findById).toHaveBeenCalledWith(mockGameId, { mapImageUrl: 1 });
            expect(result1).toBe(false);

            // Reset mocks for the delete operation fails case
            jest.clearAllMocks();

            // Arrange - Delete operation fails case
            const mockQueryResult2: MockQuery = {
                lean: jest.fn().mockReturnValueOnce({ mapImageUrl: 'image-to-delete.jpeg' }),
            };

            jest.spyOn(gameModel, 'findById').mockReturnValueOnce(mockQueryResult2 as any);
            jest.spyOn(gameModel, 'deleteOne').mockResolvedValueOnce({ deletedCount: 0 } as DeleteResult);
            // Act
            const result2 = await service.deleteGame(mockGameId);
            // Assert
            expect(gameModel.findById).toHaveBeenCalledWith(mockGameId, { mapImageUrl: 1 });
            expect(gameModel.deleteOne).toHaveBeenCalledWith({ _id: mockGameId });
            expect(result2).toBe(false);
        });
    });

    describe('updateGame', () => {
        it('should update a game if found', async () => {
            // Arrange
            const newImageUrl = 'updated-image.jpeg';
            jest.spyOn(gameModel, 'findById').mockResolvedValueOnce(mockGame as any);
            jest.spyOn(imageService, 'saveImage').mockResolvedValueOnce(newImageUrl);

            const mockQueryResult: MockQuery = {
                lean: jest.fn().mockReturnValueOnce({}),
            };

            jest.spyOn(gameModel, 'findByIdAndUpdate').mockReturnValueOnce(mockQueryResult as any);
            // Act
            await service.updateGame(mockGameId, mockUpdateGameDto);
            // Assert
            expect(gameModel.findById).toHaveBeenCalledWith(mockGameId);
            expect(imageService.saveImage).toHaveBeenCalledWith(mockUpdateGameDto.image, mockGame.mapImageUrl);
            expect(gameModel.findByIdAndUpdate).toHaveBeenCalledWith(mockGameId, { ...mockUpdateGameDto, mapImageUrl: newImageUrl });
        });

        it('should throw NotFoundException if game not found', async () => {
            // Arrange
            jest.spyOn(gameModel, 'findById').mockResolvedValueOnce(null);

            // Act & Assert
            await expect(service.updateGame(mockGameId, mockUpdateGameDto)).rejects.toThrow(NotFoundException);
        });
    });

    describe('getGameVisibility', () => {
        it('should return game visibility if found', async () => {
            // Arrange
            const mockQueryResult: MockQuery = {
                lean: jest.fn().mockReturnValueOnce({ visibility: true }),
            };

            jest.spyOn(gameModel, 'findById').mockReturnValueOnce(mockQueryResult as any);
            // Act
            const result = await service.getGameVisibility(mockGameId);
            // Assert
            expect(gameModel.findById).toHaveBeenCalledWith(mockGameId, getProjection('visibilityDto'));
            expect(result).toEqual({ visibility: true });
        });

        it('should handle errors in visibility operations', async () => {
            // Arrange - Game not found
            const mockQueryResult: MockQuery = {
                lean: jest.fn().mockReturnValueOnce(null),
            };

            jest.spyOn(gameModel, 'findById').mockReturnValueOnce(mockQueryResult as any);
            // Act & Assert
            await expect(service.getGameVisibility(mockGameId)).rejects.toThrow(NotFoundException);
        });
    });

    describe('toggleVisibility', () => {
        it('should toggle visibility between true and false', async () => {
            // Arrange - Toggle from true to false
            const mockQueryResult1: MockQuery = {
                lean: jest.fn().mockReturnValueOnce({ visibility: true }),
            };
            
            jest.spyOn(gameModel, 'findById').mockReturnValueOnce(mockQueryResult1 as any);
            
            const mockUpdateResult1: MockQuery = {
                lean: jest.fn().mockReturnValueOnce({ visibility: false }),
            };
            
            jest.spyOn(gameModel, 'findByIdAndUpdate').mockReturnValueOnce(mockUpdateResult1 as any);
            // Act
            const result1 = await service.toggleVisibility(mockGameId, true);
            // Assert
            expect(gameModel.findById).toHaveBeenCalledWith(mockGameId, getProjection('visibilityDto'));
            expect(gameModel.findByIdAndUpdate).toHaveBeenCalledWith(
                mockGameId,
                { $set: { visibility: false } },
                { new: true, projection: getProjection('visibilityDto') },
            );
            expect(result1).toEqual({ visibility: false });
            
            // Reset mocks for the second scenario
            jest.clearAllMocks();
            
            // Arrange - Toggle from false to true
            const mockQueryResult2: MockQuery = {
                lean: jest.fn().mockReturnValueOnce({ visibility: false }),
            };
            
            jest.spyOn(gameModel, 'findById').mockReturnValueOnce(mockQueryResult2 as any);
            
            const mockUpdateResult2: MockQuery = {
                lean: jest.fn().mockReturnValueOnce({ visibility: true }),
            };
            
            jest.spyOn(gameModel, 'findByIdAndUpdate').mockReturnValueOnce(mockUpdateResult2 as any);
            // Act
            const result2 = await service.toggleVisibility(mockGameId, false);
            // Assert
            expect(result2).toEqual({ visibility: true });
        });

        it('should handle errors in visibility operations', async () => {
            // Arrange - Game not found
            const mockQueryResult: MockQuery = {
                lean: jest.fn().mockReturnValueOnce(null),
            };
            
            jest.spyOn(gameModel, 'findById').mockReturnValueOnce(mockQueryResult as any);
            // Act & Assert
            await expect(service.getGameVisibility(mockGameId)).rejects.toThrow(NotFoundException);
            
            // Reset mocks for the next scenario
            jest.clearAllMocks();
            
            // Arrange - Toggle with incorrect current visibility
            const mockQueryResult2: MockQuery = {
                lean: jest.fn().mockReturnValueOnce({ visibility: true }),
            };
            
            jest.spyOn(gameModel, 'findById').mockReturnValueOnce(mockQueryResult2 as any);
            // Act & Assert
            await expect(service.toggleVisibility(mockGameId, false)).rejects.toThrow(ConflictException);
            
            // Reset mocks for game not found in toggleVisibility
            jest.clearAllMocks();
            
            // Arrange - Game not found in toggleVisibility
            const mockQueryResult3: MockQuery = {
                lean: jest.fn().mockReturnValueOnce(null),
            };
            
            jest.spyOn(gameModel, 'findById').mockReturnValueOnce(mockQueryResult3 as any);
            // Act & Assert - This should cover line 78 in game.service.ts
            await expect(service.toggleVisibility(mockGameId, true)).rejects.toThrow(NotFoundException);
        });
    });

    describe('checkIfGameExists', () => {
        it('should correctly determine if a game exists', async () => {
            // Arrange - Game exists
            const mockQueryResult1: MockQuery = {
                lean: jest.fn().mockReturnValueOnce({ _id: mockGameId }),
            };

            jest.spyOn(gameModel, 'findById').mockReturnValueOnce(mockQueryResult1 as any);
            // Act
            const result1 = await service.checkIfGameExists(mockGameId);
            // Assert
            expect(result1).toBe(true);

            // Reset mocks for the game does not exist case
            jest.clearAllMocks();

            // Arrange - Game does not exist
            const mockQueryResult2: MockQuery = {
                lean: jest.fn().mockReturnValueOnce(null),
            };

            jest.spyOn(gameModel, 'findById').mockReturnValueOnce(mockQueryResult2 as any);
            // Act
            const result2 = await service.checkIfGameExists(mockGameId);
            // Assert
            expect(result2).toBe(false);

            // Reset mocks for the error case
            jest.clearAllMocks();

            // Arrange - Error occurs
            jest.spyOn(gameModel, 'findById').mockImplementationOnce(() => {
                throw new Error('Database error');
            });
            // Act
            const result3 = await service.checkIfGameExists(mockGameId);
            // Assert
            expect(result3).toBe(false);
        });
    });

    describe('getGameMaxPlayer', () => {
        it('should return max players based on game size or handle errors', async () => {
            // Arrange - Valid game
            const mockQueryResult: MockQuery = {
                lean: jest.fn().mockReturnValueOnce({ size: GameSize.Medium }),
            };

            jest.spyOn(gameModel, 'findById').mockReturnValueOnce(mockQueryResult as any);
            const expectedMaxPlayers = GAME_SIZE_TO_MAX_PLAYERS[GameSize.Medium];
            // Act
            const result = await service.getGameMaxPlayer(mockGameId);
            // Assert
            expect(result).toBe(expectedMaxPlayers);

            // Reset mocks for the game not found case
            jest.clearAllMocks();

            // Arrange - Game not found
            const mockQueryResult2: MockQuery = {
                lean: jest.fn().mockReturnValueOnce(null),
            };

            jest.spyOn(gameModel, 'findById').mockReturnValueOnce(mockQueryResult2 as any);
            // Act & Assert
            await expect(service.getGameMaxPlayer(mockGameId)).rejects.toThrow(NotFoundException);

            // Reset mocks for the invalid ID case
            jest.clearAllMocks();

            // Arrange - Invalid ID
            const invalidId = 'invalid-id';
            jest.spyOn(Types.ObjectId, 'isValid').mockReturnValueOnce(false);
            // Act & Assert
            await expect(service.getGameMaxPlayer(invalidId)).rejects.toThrow(BadRequestException);
        });
    });
});

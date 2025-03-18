import { getProjection } from '@app/module-utils/mongo.utils';
import { GAME_SIZE_TO_MAX_PLAYERS } from '@app/modules/game/constants/game-size-capacity.constants';
import { Game, GameDocument } from '@app/modules/game/models/game.schema';
import { CreateGameDto, UpdateGameDto } from '@common/dtos/game.dto';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { Visibility } from '@common/enums/visibility.enum';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Model, Types } from 'mongoose';
import { GameService } from './game.service';
import { ImageService } from './image.service';

describe('GameService', () => {
    let service: GameService;
    let imageService: jest.Mocked<ImageService>;
    let gameModel: jest.Mocked<Model<GameDocument>>;

    // Mock data
    const gameId = '507f1f77bcf86cd799439011'; // Valid 24-character hex string for ObjectId
    const objectId = new Types.ObjectId(gameId);
    const mockGame = {
        _id: objectId,
        name: 'Test Game',
        description: 'Test Description',
        mode: GameMode.Classic,
        size: GameSize.Small,
        visibility: true,
        mapImageUrl: 'test-image.png',
        tiles: [],
        items: [],
    };
    const mockGameDto = {
        id: '507f1f77bcf86cd799439011',
        name: 'Test Game',
        description: 'Test Description',
        mode: 'classic',
        size: 'small',
        tiles: [],
        items: [],
        mapImageUrl: 'test-image.png',
        visibility: true,
    };
    const mockUpdateGameDto: UpdateGameDto = {
        name: 'Updated Game',
        description: 'Updated Description',
        mode: GameMode.Classic,
        size: GameSize.Medium,
        tiles: [],
        items: [],
        image: 'data:image/png;base64,base64string',
    };

    beforeEach(async () => {
        // Create mock implementations
        gameModel = {
            create: jest.fn(),
            findById: jest.fn(),
            find: jest.fn(),
            deleteOne: jest.fn(),
            findByIdAndUpdate: jest.fn(),
            lean: jest.fn(),
        } as unknown as jest.Mocked<Model<GameDocument>>;

        imageService = {
            getImageUrl: jest.fn(),
            saveImage: jest.fn(),
            deleteImage: jest.fn(),
        } as unknown as jest.Mocked<ImageService>;

        // Configure mocks
        gameModel.findById.mockReturnValue({
            lean: jest.fn().mockReturnValue(mockGame),
        } as any);
        gameModel.find.mockReturnValue({
            lean: jest.fn().mockReturnValue([mockGame]),
        } as any);
        imageService.getImageUrl.mockImplementation((url) => `http://localhost:3000/uploads/images/${url}`);

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                GameService,
                {
                    provide: getModelToken(Game.name),
                    useValue: gameModel,
                },
                {
                    provide: ImageService,
                    useValue: imageService,
                },
            ],
        }).compile();

        service = module.get<GameService>(GameService);
    });

    describe('createGame', () => {
        it('should create a new game', async () => {
            const createGameDto: CreateGameDto = {
                name: 'New Game',
                description: 'New Description',
                mode: GameMode.Classic,
                size: GameSize.Small,
                tiles: [],
                items: [],
                image: 'data:image/png;base64,newbase64image',
            };

            await service.createGame(createGameDto);

            expect(gameModel.create).toHaveBeenCalledWith(createGameDto);
        });
    });

    describe('getGame', () => {
        it('should retrieve a game by ID', async () => {
            const game = await service.getGame(gameId);

            expect(gameModel.findById).toHaveBeenCalledWith(gameId, getProjection('gameDto'));
            expect(game).toEqual(mockGameDto);
        });

        it('should throw NotFoundException when game is not found', async () => {
            gameModel.findById.mockReturnValueOnce({
                lean: jest.fn().mockReturnValue(null),
            } as any);

            await expect(service.getGame(gameId)).rejects.toThrow(NotFoundException);
        });
    });

    describe('getGamesDisplay', () => {
        it('should retrieve all games for display', async () => {
            const expectedDisplayDto = {
                id: '507f1f77bcf86cd799439011',
                name: 'Test Game',
                description: 'Test Description',
                mode: 'classic',
                size: 'small',
                tiles: [],
                items: [],
                mapImageUrl: 'http://localhost:3000/uploads/images/test-image.png',
                visibility: true,
            };

            const games = await service.getGamesDisplay();

            expect(gameModel.find).toHaveBeenCalledWith({}, getProjection('displayGameDto'));
            expect(games).toEqual([expectedDisplayDto]);
            expect(imageService.getImageUrl).toHaveBeenCalledWith('test-image.png');
        });

        it('should filter games by visibility when specified', async () => {
            await service.getGamesDisplay(Visibility.User);

            expect(gameModel.find).toHaveBeenCalledWith({ visibility: true }, getProjection('displayGameDto'));
        });
    });

    describe('deleteGame', () => {
        it('should delete a game and its image', async () => {
            gameModel.deleteOne.mockResolvedValueOnce({ deletedCount: 1 } as any);

            const result = await service.deleteGame(gameId);

            expect(gameModel.findById).toHaveBeenCalledWith(gameId, { mapImageUrl: 1 });
            expect(gameModel.deleteOne).toHaveBeenCalledWith({ _id: gameId });
            expect(imageService.deleteImage).toHaveBeenCalledWith('test-image.png');
            expect(result).toBe(true);
        });

        it('should return false if game not found', async () => {
            gameModel.findById.mockReturnValueOnce({
                lean: jest.fn().mockReturnValue(null),
            } as any);

            const result = await service.deleteGame(gameId);

            expect(result).toBe(false);
            expect(imageService.deleteImage).not.toHaveBeenCalled();
        });

        it('should return false if delete operation failed', async () => {
            gameModel.deleteOne.mockResolvedValueOnce({ deletedCount: 0 } as any);

            const result = await service.deleteGame(gameId);

            expect(result).toBe(false);
            expect(imageService.deleteImage).not.toHaveBeenCalled();
        });
    });

    describe('updateGame', () => {
        it('should update a game and its image', async () => {
            gameModel.findById.mockReturnValueOnce(mockGame as any);
            imageService.saveImage.mockResolvedValueOnce('updated-image.png');

            await service.updateGame(gameId, mockUpdateGameDto);

            expect(gameModel.findById).toHaveBeenCalledWith(gameId);
            expect(imageService.saveImage).toHaveBeenCalledWith(mockUpdateGameDto.image, mockGame.mapImageUrl);
            expect(gameModel.findByIdAndUpdate).toHaveBeenCalledWith(gameId, { ...mockUpdateGameDto, mapImageUrl: 'updated-image.png' });
        });

        it('should throw NotFoundException if game is not found', async () => {
            gameModel.findById.mockReturnValueOnce(null as any);

            await expect(service.updateGame(gameId, mockUpdateGameDto)).rejects.toThrow(NotFoundException);
            expect(imageService.saveImage).not.toHaveBeenCalled();
        });
    });

    describe('getGameVisibility', () => {
        it('should return game visibility', async () => {
            const visibility = await service.getGameVisibility(gameId);

            expect(gameModel.findById).toHaveBeenCalledWith(gameId, getProjection('visibilityDto'));
            expect(visibility).toEqual({ visibility: true });
        });

        it('should throw NotFoundException if game is not found', async () => {
            gameModel.findById.mockReturnValueOnce({
                lean: jest.fn().mockReturnValue(null),
            } as any);

            await expect(service.getGameVisibility(gameId)).rejects.toThrow(NotFoundException);
        });
    });

    describe('toggleVisibility', () => {
        it('should toggle visibility from true to false', async () => {
            gameModel.findByIdAndUpdate.mockReturnValueOnce({
                lean: jest.fn().mockReturnValue({ visibility: false }),
            } as any);

            const result = await service.toggleVisibility(gameId, true);

            expect(gameModel.findById).toHaveBeenCalledWith(gameId, getProjection('visibilityDto'));
            expect(gameModel.findByIdAndUpdate).toHaveBeenCalledWith(
                gameId,
                { $set: { visibility: false } },
                { new: true, projection: getProjection('visibilityDto') },
            );
            expect(result).toEqual({ visibility: false });
        });

        it('should throw ConflictException if current visibility does not match', async () => {
            gameModel.findById.mockReturnValueOnce({
                lean: jest.fn().mockReturnValue({ visibility: false }),
            } as any);

            await expect(service.toggleVisibility(gameId, true)).rejects.toThrow(ConflictException);
            expect(gameModel.findByIdAndUpdate).not.toHaveBeenCalled();
        });

        it('should throw NotFoundException if game is not found', async () => {
            gameModel.findById.mockReturnValueOnce({
                lean: jest.fn().mockReturnValue(null),
            } as any);

            await expect(service.toggleVisibility(gameId, true)).rejects.toThrow(NotFoundException);
        });
    });

    describe('checkIfGameExists', () => {
        it('should return true if game exists', async () => {
            const result = await service.checkIfGameExists(gameId);

            expect(gameModel.findById).toHaveBeenCalledWith(gameId, { _id: 1 });
            expect(result).toBe(true);
        });

        it('should return false if game does not exist', async () => {
            gameModel.findById.mockReturnValueOnce({
                lean: jest.fn().mockReturnValue(null),
            } as any);

            const result = await service.checkIfGameExists(gameId);

            expect(result).toBe(false);
        });

        it('should handle exceptions and return false', async () => {
            gameModel.findById.mockImplementationOnce(() => {
                throw new Error('Database error');
            });

            const result = await service.checkIfGameExists(gameId);

            expect(result).toBe(false);
        });
    });

    describe('getGameMaxPlayer', () => {
        it('should return max players based on game size', async () => {
            const result = await service.getGameMaxPlayer(gameId);

            expect(gameModel.findById).toHaveBeenCalledWith(gameId, { size: 1 });
            expect(result).toBe(GAME_SIZE_TO_MAX_PLAYERS[mockGame.size]);
        });

        it('should throw BadRequestException for invalid game ID', async () => {
            await expect(service.getGameMaxPlayer('')).rejects.toThrow(BadRequestException);
        });

        it('should throw NotFoundException if game is not found', async () => {
            gameModel.findById.mockReturnValueOnce({
                lean: jest.fn().mockReturnValue(null),
            } as any);

            await expect(service.getGameMaxPlayer(gameId)).rejects.toThrow(NotFoundException);
        });
    });
});

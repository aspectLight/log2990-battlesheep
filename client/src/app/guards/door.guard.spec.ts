import { CanvasTile } from '@app/interfaces/game/terrain.interface';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { isDoor, isDoorWithState, isOpenDoor } from './door.guard';

fdescribe('Door Guards', () => {
    const createTile = (type: TileType, doorState?: DoorState): CanvasTile => ({
        position: { row: 0, col: 0 },
        type,
        doorState,
    });

    describe('isDoor', () => {
        it('should return true when tile is a door', () => {
            // Arrange
            const tile = createTile(TileType.Door, DoorState.Closed);

            // Act
            const result = isDoor(tile);

            // Assert
            expect(result).toBeTruthy();
        });

        it('should return false when tile is not a door', () => {
            // Arrange
            const tileTypes = [TileType.Grass, TileType.Ice, TileType.Wall, TileType.Water];

            // Act & Assert
            tileTypes.forEach((tileType) => {
                const tile = createTile(tileType);
                expect(isDoor(tile)).toBeFalsy();
            });
        });

        it('should return false for undefined tile', () => {
            // Arrange
            const tile = undefined as unknown as CanvasTile;

            // Act
            const result = isDoor(tile);

            // Assert
            expect(result).toBeFalsy();
        });
    });

    describe('isDoorWithState', () => {
        it('should return true when tile is a door with specified state', () => {
            // Arrange
            const openDoor = createTile(TileType.Door, DoorState.Open);
            const closedDoor = createTile(TileType.Door, DoorState.Closed);

            // Act & Assert
            expect(isDoorWithState(openDoor, DoorState.Open)).toBeTruthy();
            expect(isDoorWithState(closedDoor, DoorState.Closed)).toBeTruthy();
        });

        it('should return false when tile is a door with different state', () => {
            // Arrange
            const openDoor = createTile(TileType.Door, DoorState.Open);
            const closedDoor = createTile(TileType.Door, DoorState.Closed);

            // Act & Assert
            expect(isDoorWithState(openDoor, DoorState.Closed)).toBeFalsy();
            expect(isDoorWithState(closedDoor, DoorState.Open)).toBeFalsy();
        });

        it('should return false when tile is not a door', () => {
            // Arrange
            const nonDoorTile = createTile(TileType.Grass);

            // Act & Assert
            expect(isDoorWithState(nonDoorTile, DoorState.Open)).toBeFalsy();
            expect(isDoorWithState(nonDoorTile, DoorState.Closed)).toBeFalsy();
        });

        it('should return false for undefined tile', () => {
            // Arrange
            const tile = undefined as unknown as CanvasTile;

            // Act & Assert
            expect(isDoorWithState(tile, DoorState.Open)).toBeFalsy();
            expect(isDoorWithState(tile, DoorState.Closed)).toBeFalsy();
        });
    });

    describe('isOpenDoor', () => {
        it('should return true when tile is an open door', () => {
            // Arrange
            const openDoor = createTile(TileType.Door, DoorState.Open);

            // Act
            const result = isOpenDoor(openDoor);

            // Assert
            expect(result).toBeTruthy();
        });

        it('should return false when tile is a closed door', () => {
            // Arrange
            const closedDoor = createTile(TileType.Door, DoorState.Closed);

            // Act
            const result = isOpenDoor(closedDoor);

            // Assert
            expect(result).toBeFalsy();
        });

        it('should return false when tile is not a door', () => {
            // Arrange
            const nonDoorTile = createTile(TileType.Grass);

            // Act
            const result = isOpenDoor(nonDoorTile);

            // Assert
            expect(result).toBeFalsy();
        });

        it('should return false for undefined tile', () => {
            // Arrange
            const tile = undefined as unknown as CanvasTile;

            // Act
            const result = isOpenDoor(tile);

            // Assert
            expect(result).toBeFalsy();
        });
    });
});

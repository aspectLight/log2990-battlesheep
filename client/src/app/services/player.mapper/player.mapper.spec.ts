// import { TestBed } from '@angular/core/testing';
// import { Position } from '@app/interfaces/game.interface';
// import { Player } from '@app/interfaces/player.interface';
// import { GridCoordinateDto } from '@common/dtos/board-event.dto';
// import { SessionParticipantDto } from '@common/dtos/game-event.dto';
// import { PlayerPositionEventDto, PositionUpdateType } from '@common/dtos/player-event.dto';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { PlayerMapper } from './player.mapper';

// describe('PlayerMapper', () => {
//     let service: PlayerMapper;

//     const TEST_ROW = 3;
//     const TEST_COL = 4;
//     const TEST_POSITION_ROW = 5;
//     const TEST_POSITION_COL = 6;
//     const TEST_COMBATS_WON = 3;
//     const TEST_ACTIONS_PER_ROUND = 2;

//     const TEST_GRID_COORDINATE: GridCoordinateDto = { row: TEST_ROW, col: TEST_COL };

//     const TEST_PLAYER_ID = 'player-123';
//     const TEST_PLAYER_NAME = 'TestPlayer';

//     const TEST_ATTRIBUTES: Record<Attribute, number> = {
//         [Attribute.Health]: 100,
//         [Attribute.Attack]: 20,
//         [Attribute.Defense]: 15,
//         [Attribute.Speed]: 5,
//     };

//     const TEST_MAX_ATTRIBUTES: Record<Attribute, number> = {
//         [Attribute.Health]: 120,
//         [Attribute.Attack]: 30,
//         [Attribute.Defense]: 25,
//         [Attribute.Speed]: 7,
//     };

//     const TEST_PARTICIPANT: SessionParticipantDto = {
//         id: TEST_PLAYER_ID,
//         name: TEST_PLAYER_NAME,
//         avatar: Avatar.BlueWarrior,
//         spawnPoint: TEST_GRID_COORDINATE,
//         attributeModifier: Attribute.Attack,
//         attributes: TEST_ATTRIBUTES,
//         maxAttributes: TEST_MAX_ATTRIBUTES,
//         combatsWon: TEST_COMBATS_WON,
//         hasAbandoned: false,
//         actionsPerRound: TEST_ACTIONS_PER_ROUND,
//     };

//     const TEST_POSITION_EVENT: PlayerPositionEventDto = {
//         channelId: 'channel-123',
//         playerId: TEST_PLAYER_ID,
//         positionUpdate: { row: TEST_POSITION_ROW, col: TEST_POSITION_COL },
//         updateType: PositionUpdateType.Movement,
//     };

//     beforeEach(() => {
//         TestBed.configureTestingModule({
//             providers: [PlayerMapper],
//         });
//         service = TestBed.inject(PlayerMapper);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('mapParticipantToPlayer', () => {
//         it('should correctly map a session participant to a player', () => {
//             const result: Player = service.mapParticipantToPlayer(TEST_PARTICIPANT);

//             expect(result).toBeTruthy();
//             expect(result.id).toBe(TEST_PLAYER_ID);
//             expect(result.name).toBe(TEST_PLAYER_NAME);
//             expect(result.avatar).toBe(Avatar.BlueWarrior);
//             expect(result.attributeModifier).toBe(Attribute.Attack);
//             expect(result.attributes).toEqual(TEST_ATTRIBUTES);
//             expect(result.maxAttributes).toEqual(TEST_MAX_ATTRIBUTES);
//             expect(result.combatsWon).toBe(TEST_COMBATS_WON);
//             expect(result.hasAbandoned).toBeFalse();
//             expect(result.actionsPerRound).toBe(TEST_ACTIONS_PER_ROUND);

//             expect(result.spawnPoint).toEqual({ row: TEST_ROW, col: TEST_COL });
//             expect(result.position).toEqual({ row: TEST_ROW, col: TEST_COL });
//         });

//         it('should set position equal to spawnPoint initially', () => {
//             const result: Player = service.mapParticipantToPlayer(TEST_PARTICIPANT);

//             expect(result.position).toEqual(result.spawnPoint);
//             expect(result.position).not.toBe(result.spawnPoint);
//         });

//         it('should handle null or undefined attribute values', () => {
//             const participantWithNulls = {
//                 ...TEST_PARTICIPANT,
//                 attributeModifier: null,
//                 attributes: {
//                     [Attribute.Health]: null,
//                     [Attribute.Attack]: undefined,
//                     [Attribute.Defense]: 0,
//                     [Attribute.Speed]: 5,
//                 },
//             } as unknown as SessionParticipantDto;

//             const result: Player = service.mapParticipantToPlayer(participantWithNulls);

//             expect(result.attributeModifier).toBeNull();
//             expect(result.attributes[Attribute.Health]).toBeNull();
//             expect(result.attributes[Attribute.Attack]).toBeUndefined();
//             expect(result.attributes[Attribute.Defense]).toBe(0);
//         });
//     });

//     describe('mapPositionEventToPosition', () => {
//         it('should correctly map a position event to a position', () => {
//             const result: Position = service.mapPositionEventToPosition(TEST_POSITION_EVENT);

//             expect(result).toBeTruthy();
//             expect(result.row).toBe(TEST_POSITION_ROW);
//             expect(result.col).toBe(TEST_POSITION_COL);
//         });
//     });

//     describe('mapGridCoordinateToPosition (private)', () => {
//         it('should map grid coordinate to position', () => {
//             const result: Position = (service as any).mapGridCoordinateToPosition(TEST_GRID_COORDINATE);

//             expect(result).toBeTruthy();
//             expect(result.row).toBe(TEST_ROW);
//             expect(result.col).toBe(TEST_COL);
//         });

//         it('should create a new object and not return the input object', () => {
//             const result: Position = (service as any).mapGridCoordinateToPosition(TEST_GRID_COORDINATE);

//             expect(result).not.toBe(TEST_GRID_COORDINATE);
//             expect(result).toEqual({ row: TEST_ROW, col: TEST_COL });
//         });

//         it('should handle zero values correctly', () => {
//             const zeroCoordinate = { row: 0, col: 0 };

//             const result: Position = (service as any).mapGridCoordinateToPosition(zeroCoordinate);

//             expect(result.row).toBe(0);
//             expect(result.col).toBe(0);
//         });
//     });
// });

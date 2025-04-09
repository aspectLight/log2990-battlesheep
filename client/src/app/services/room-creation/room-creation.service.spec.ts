/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-explicit-any */

import { provideZoneChangeDetection } from '@angular/core';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { CHARACTER_ERROR_MESSAGES } from '@app/constants/character-errors.constants';
import { CharacterSessionBuilder } from '@app/interfaces/player/character.interface';
import { LobbyCreationParams } from '@app/interfaces/session/lobby.interface';
import { CharacterBuilderService } from '@app/services/character-builder/character-builder.service';
import { GameSelectionService } from '@app/services/game-selection/game-selection.service';
import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';
import { SessionStateService } from '@app/services/session-state/session-state.service';
import { RoomFailureReason } from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { of, throwError } from 'rxjs';
import { RoomCreationService } from './room-creation.service';

fdescribe('RoomCreationService', () => {
    let service: RoomCreationService;
    let mockCharacterBuilderService: jasmine.SpyObj<CharacterBuilderService>;
    let mockLobbyFacadeService: jasmine.SpyObj<LobbyFacadeService>;
    let mockGameSelectionService: jasmine.SpyObj<GameSelectionService>;
    let mockSessionStateService: jasmine.SpyObj<SessionStateService>;

    const validCharacterData: CharacterSessionBuilder = {
        name: 'TestPlayer',
        avatar: Avatar.BlueArcher,
        attributeModifier: Attribute.Attack,
        attributes: {
            [Attribute.Health]: 100,
            [Attribute.Attack]: 50,
            [Attribute.Defense]: 70,
            [Attribute.Speed]: 80,
        },
    };

    const validSocketId = 'socket-123';
    const validGameTemplateId = 'game-template-123';

    beforeEach(() => {
        mockCharacterBuilderService = jasmine.createSpyObj('CharacterBuilderService', ['getCurrentCharacter']);
        mockLobbyFacadeService = jasmine.createSpyObj('LobbyFacadeService', ['currentPlayerId', 'createRoom']);
        mockGameSelectionService = jasmine.createSpyObj('GameSelectionService', ['getSelectedGameId']);
        mockSessionStateService = jasmine.createSpyObj('SessionStateService', [
            'setSessionLoading',
            'setSessionError',
            'setErrorReason',
            'processErrorReason',
        ]);

        // Default configuration for successful test cases
        mockCharacterBuilderService.getCurrentCharacter.and.returnValue(validCharacterData);
        mockLobbyFacadeService.currentPlayerId.and.returnValue(validSocketId);
        mockGameSelectionService.getSelectedGameId.and.returnValue(validGameTemplateId);

        // Return value should match the actual implementation's return type
        mockLobbyFacadeService.createRoom.and.returnValue(of(undefined));

        TestBed.configureTestingModule({
            providers: [
                RoomCreationService,
                { provide: CharacterBuilderService, useValue: mockCharacterBuilderService },
                { provide: LobbyFacadeService, useValue: mockLobbyFacadeService },
                { provide: GameSelectionService, useValue: mockGameSelectionService },
                { provide: SessionStateService, useValue: mockSessionStateService },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        });

        service = TestBed.inject(RoomCreationService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('createRoomWithCharacter', () => {
        it('should successfully create room when all data is valid', fakeAsync(() => {
            const result = service.createRoomWithCharacter();

            let success = false;
            result.subscribe((isSuccess) => {
                success = isSuccess;
            });

            tick();

            expect(mockSessionStateService.setSessionLoading).toHaveBeenCalledWith(true);
            expect(mockSessionStateService.setSessionError).toHaveBeenCalledWith(null);
            expect(mockSessionStateService.setErrorReason).toHaveBeenCalledWith(null);
            expect(mockLobbyFacadeService.createRoom).toHaveBeenCalled();
            expect(mockSessionStateService.setSessionLoading).toHaveBeenCalledWith(false);
            expect(success).toBeTrue();
        }));

        it('should handle errors during room creation', fakeAsync(() => {
            const errorMessage = 'Failed to create room';
            mockLobbyFacadeService.createRoom.and.returnValue(throwError(() => new Error(errorMessage)));

            let failed = false;
            service.createRoomWithCharacter().subscribe(
                () => {
                    fail('Should not succeed');
                },
                () => {
                    failed = true;
                },
            );

            tick();

            expect(mockSessionStateService.setSessionLoading).toHaveBeenCalledWith(false);
            expect(mockSessionStateService.setSessionError).toHaveBeenCalledWith(errorMessage);
            expect(mockSessionStateService.processErrorReason).toHaveBeenCalledWith(errorMessage);
            expect(failed).toBeTrue();
        }));

        it('should throw error when no character data is available', () => {
            mockCharacterBuilderService.getCurrentCharacter.and.returnValue(null as unknown as CharacterSessionBuilder);

            expect(() => service.createRoomWithCharacter()).toThrowError(CHARACTER_ERROR_MESSAGES.missingData);
            expect(mockSessionStateService.setSessionLoading).toHaveBeenCalledWith(true);
        });

        it('should throw error when no avatar is selected', () => {
            const characterWithNoAvatar: CharacterSessionBuilder = {
                ...validCharacterData,
                avatar: null,
            };
            mockCharacterBuilderService.getCurrentCharacter.and.returnValue(characterWithNoAvatar);

            expect(() => service.createRoomWithCharacter()).toThrowError(CHARACTER_ERROR_MESSAGES.noAvatarSelected);
        });

        it('should throw error when socket ID is missing', () => {
            mockLobbyFacadeService.currentPlayerId.and.returnValue(null);

            expect(() => service.createRoomWithCharacter()).toThrowError(CHARACTER_ERROR_MESSAGES.socketIdMissing);
        });
    });

    describe('initializeSessionState', () => {
        it('should call session state methods with correct params', () => {
            (service as any).initializeSessionState();

            expect(mockSessionStateService.setSessionLoading).toHaveBeenCalledWith(true);
            expect(mockSessionStateService.setSessionError).toHaveBeenCalledWith(null);
            expect(mockSessionStateService.setErrorReason).toHaveBeenCalledWith(null);
        });
    });

    describe('validateCharacterData', () => {
        it('should not throw error with valid data', () => {
            expect(() => (service as any).validateCharacterData()).not.toThrow();
        });

        it('should throw error when character is null', () => {
            mockCharacterBuilderService.getCurrentCharacter.and.returnValue(null as unknown as CharacterSessionBuilder);

            expect(() => (service as any).validateCharacterData()).toThrowError(CHARACTER_ERROR_MESSAGES.missingData);
        });

        it('should throw error when avatar is missing', () => {
            const characterWithNoAvatar: CharacterSessionBuilder = {
                ...validCharacterData,
                avatar: null,
            };
            mockCharacterBuilderService.getCurrentCharacter.and.returnValue(characterWithNoAvatar);

            expect(() => (service as any).validateCharacterData()).toThrowError(CHARACTER_ERROR_MESSAGES.noAvatarSelected);
        });

        it('should throw error when socket ID is missing', () => {
            mockLobbyFacadeService.currentPlayerId.and.returnValue(null);

            expect(() => (service as any).validateCharacterData()).toThrowError(CHARACTER_ERROR_MESSAGES.socketIdMissing);
        });
    });

    describe('buildLobbyParams', () => {
        it('should return correctly structured lobby params', () => {
            const params = (service as any).buildLobbyParams();

            const expectedParams: LobbyCreationParams = {
                gameTemplateId: validGameTemplateId,
                participant: {
                    id: validSocketId,
                    name: validCharacterData.name,
                    avatar: validCharacterData.avatar as Avatar,
                    attributeModifier: validCharacterData.attributeModifier as Attribute,
                    attributes: validCharacterData.attributes,
                },
            };

            expect(params).toEqual(expectedParams);
        });

        it('should use Health as default attribute modifier if not specified', () => {
            const characterWithNoModifier: CharacterSessionBuilder = {
                ...validCharacterData,
                attributeModifier: null,
            };
            mockCharacterBuilderService.getCurrentCharacter.and.returnValue(characterWithNoModifier);

            const params = (service as any).buildLobbyParams();
            expect(params.participant.attributeModifier).toBe(Attribute.Health);
        });

        it('should throw error if character or socketId is missing', () => {
            mockCharacterBuilderService.getCurrentCharacter.and.returnValue(null as unknown as CharacterSessionBuilder);
            expect(() => (service as any).buildLobbyParams()).toThrowError(CHARACTER_ERROR_MESSAGES.missingData);

            mockCharacterBuilderService.getCurrentCharacter.and.returnValue(validCharacterData);
            mockLobbyFacadeService.currentPlayerId.and.returnValue(null);
            expect(() => (service as any).buildLobbyParams()).toThrowError(CHARACTER_ERROR_MESSAGES.missingData);
        });
    });

    describe('performRoomCreation', () => {
        // Ensure avatar is non-null for the test
        const lobbyParams: LobbyCreationParams = {
            gameTemplateId: validGameTemplateId,
            participant: {
                id: validSocketId,
                name: validCharacterData.name,
                avatar: validCharacterData.avatar as Avatar, // Assert as Avatar to ensure non-null
                attributeModifier: validCharacterData.attributeModifier as Attribute,
                attributes: validCharacterData.attributes,
            },
        };

        it('should call lobbyFacade.createRoom with correct params', fakeAsync(() => {
            const result = (service as any).performRoomCreation(lobbyParams);

            let success = false;
            result.subscribe((isSuccess: boolean) => {
                success = isSuccess;
            });

            tick();

            expect(mockLobbyFacadeService.createRoom).toHaveBeenCalledWith(lobbyParams);
            expect(mockSessionStateService.setSessionLoading).toHaveBeenCalledWith(false);
            expect(success).toBeTrue();
        }));

        it('should handle errors and update session state', fakeAsync(() => {
            const errorMessage = 'Failed to create room';
            const error = new Error(errorMessage);
            mockLobbyFacadeService.createRoom.and.returnValue(throwError(() => error));

            let errorCaught = false;
            (service as any).performRoomCreation(lobbyParams).subscribe(
                () => {
                    fail('Should not succeed');
                },
                () => {
                    errorCaught = true;
                },
            );

            tick();

            expect(mockSessionStateService.setSessionLoading).toHaveBeenCalledWith(false);
            expect(mockSessionStateService.setSessionError).toHaveBeenCalledWith(errorMessage);
            expect(mockSessionStateService.processErrorReason).toHaveBeenCalledWith(errorMessage);
            expect(errorCaught).toBeTrue();
        }));

        it('should process error reason correctly for known error types', fakeAsync(() => {
            const errorMessage = `Error: ${RoomFailureReason.RoomFull}`;
            const error = new Error(errorMessage);
            mockLobbyFacadeService.createRoom.and.returnValue(throwError(() => error));

            (service as any).performRoomCreation(lobbyParams).subscribe(
                () => {
                    fail('Should not succeed');
                },
                () => {
                    // Error handler
                },
            );

            tick();

            expect(mockSessionStateService.processErrorReason).toHaveBeenCalledWith(errorMessage);
        }));
    });
});

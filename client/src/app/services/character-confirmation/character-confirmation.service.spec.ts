import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AttributeMap, CharacterCreationParams, CharacterSessionBuilder } from '@app/interfaces/player/character.interface';
import { AvatarAvailabilityService } from '@app/services/avatar-availability/avatar-availability.service';
import { CharacterBuilderService } from '@app/services/character-builder/character-builder.service';
import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { CharacterConfirmationService } from './character-confirmation.service';

const TIMEOUT = 100;
/* eslint-disable max-lines */
fdescribe('CharacterConfirmationService', () => {
    let service: CharacterConfirmationService;
    let characterBuilderSpy: jasmine.SpyObj<CharacterBuilderService>;
    let lobbyFacadeSpy: jasmine.SpyObj<LobbyFacadeService>;
    let avatarAvailabilitySpy: jasmine.SpyObj<AvatarAvailabilityService>;

    // Mock signal values for CharacterBuilderService
    const isCharacterLockedSignal = signal(false);
    const isCharacterValidSignal = signal(true);

    // Mock roomId for LobbyFacadeService
    const roomIdSignal = signal<string | null>('room-123');

    // Mock attribute data
    const mockAttributes: AttributeMap = {
        [Attribute.Health]: 5,
        [Attribute.Speed]: 5,
        [Attribute.Attack]: 5,
        [Attribute.Defense]: 5,
    };

    beforeEach(() => {
        const characterBuilder = jasmine.createSpyObj('CharacterBuilderService', [
            'isCharacterLocked',
            'isCharacterValid',
            'getCurrentCharacter',
            'lockCharacter',
            'getCharacterCreationParams',
        ]);

        characterBuilder.isCharacterLocked.and.returnValue(isCharacterLockedSignal());
        characterBuilder.isCharacterValid.and.returnValue(isCharacterValidSignal());

        const lobbyFacade = jasmine.createSpyObj('LobbyFacadeService', ['roomId']);
        lobbyFacade.roomId.and.returnValue(roomIdSignal());

        const avatarAvailability = jasmine.createSpyObj('AvatarAvailabilityService', ['claimAvatar']);

        TestBed.configureTestingModule({
            providers: [
                CharacterConfirmationService,
                { provide: CharacterBuilderService, useValue: characterBuilder },
                { provide: LobbyFacadeService, useValue: lobbyFacade },
                { provide: AvatarAvailabilityService, useValue: avatarAvailability },
            ],
        });

        service = TestBed.inject(CharacterConfirmationService);
        characterBuilderSpy = TestBed.inject(CharacterBuilderService) as jasmine.SpyObj<CharacterBuilderService>;
        lobbyFacadeSpy = TestBed.inject(LobbyFacadeService) as jasmine.SpyObj<LobbyFacadeService>;
        avatarAvailabilitySpy = TestBed.inject(AvatarAvailabilityService) as jasmine.SpyObj<AvatarAvailabilityService>;
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('confirmCharacter', () => {
        it('should return false when roomId is null', async () => {
            lobbyFacadeSpy.roomId.and.returnValue(null);

            // Create a result object to capture changes
            let completed = false;
            let result: boolean | undefined;

            // Use toPromise and await to handle the async result
            service.confirmCharacter().subscribe({
                next: (value) => {
                    result = value;
                    completed = true;
                },
                error: () => {
                    completed = true;
                },
            });

            // Wait for the async operation to complete
            await new Promise((resolve) => setTimeout(resolve, 0));

            expect(completed).toBe(true);
            expect(result).toBe(false);
            expect(service.errorMessage()).toBeTruthy();
            expect(service.errorMessage()).toContain('Informations de salle manquantes');
        });

        it('should return false when avatar is missing', async () => {
            const mockCharacter: CharacterSessionBuilder = {
                name: 'Test Character',
                avatar: null,
                attributes: mockAttributes,
                attributeModifier: Attribute.Health,
            };

            characterBuilderSpy.getCurrentCharacter.and.returnValue(mockCharacter);

            // Create a result object to capture changes
            let completed = false;
            let result: boolean | undefined;

            // Use toPromise and await to handle the async result
            service.confirmCharacter().subscribe({
                next: (value) => {
                    result = value;
                    completed = true;
                },
                error: () => {
                    completed = true;
                },
            });

            // Wait for the async operation to complete
            await new Promise((resolve) => setTimeout(resolve, 0));

            expect(completed).toBe(true);
            expect(result).toBe(false);
            expect(service.errorMessage()).toBeTruthy();
            expect(service.errorMessage()).toContain('Aucun avatar');
        });

        it('should attempt to claim avatar and return true when successful', async () => {
            const roomId = 'room-123';
            const avatar = Avatar.BlueArcher;

            const mockCharacter: CharacterSessionBuilder = {
                name: 'Test Character',
                avatar,
                attributes: mockAttributes,
                attributeModifier: Attribute.Health,
            };

            characterBuilderSpy.getCurrentCharacter.and.returnValue(mockCharacter);
            avatarAvailabilitySpy.claimAvatar.and.returnValue(Promise.resolve(true));

            // Create a result object to capture changes
            let completed = false;
            let result: boolean | undefined;

            // Use toPromise and await to handle the async result
            service.confirmCharacter().subscribe({
                next: (value) => {
                    result = value;
                    completed = true;
                },
                error: () => {
                    completed = true;
                },
            });

            // Wait for the async operation to complete
            await new Promise((resolve) => setTimeout(resolve, TIMEOUT));

            expect(completed).toBe(true);
            expect(result).toBe(true);
            expect(avatarAvailabilitySpy.claimAvatar).toHaveBeenCalledWith(roomId, avatar);
            expect(characterBuilderSpy.lockCharacter).toHaveBeenCalled();
            expect(service.isCharacterConfirmed()).toBe(true);
        });

        it('should set avatar as taken when claim fails', async () => {
            const roomId = 'room-123';
            const avatar = Avatar.BlueArcher;

            const mockCharacter: CharacterSessionBuilder = {
                name: 'Test Character',
                avatar,
                attributes: mockAttributes,
                attributeModifier: Attribute.Health,
            };

            characterBuilderSpy.getCurrentCharacter.and.returnValue(mockCharacter);
            avatarAvailabilitySpy.claimAvatar.and.returnValue(Promise.resolve(false));

            // Create a result object to capture changes
            let completed = false;
            let result: boolean | undefined;

            // Use toPromise and await to handle the async result
            service.confirmCharacter().subscribe({
                next: (value) => {
                    result = value;
                    completed = true;
                },
                error: () => {
                    completed = true;
                },
            });

            // Wait for the async operation to complete
            await new Promise((resolve) => setTimeout(resolve, TIMEOUT));

            expect(completed).toBe(true);
            expect(result).toBe(false);
            expect(avatarAvailabilitySpy.claimAvatar).toHaveBeenCalledWith(roomId, avatar);
            expect(service.isAvatarTaken()).toBe(true);
            expect(service.errorMessage()).toBeTruthy();
            expect(service.errorMessage()).toContain('Échec de la réclamation');
        });

        it('should handle errors during avatar claim', async () => {
            const errorMessage = 'Network error';
            const avatar = Avatar.BlueArcher;

            const mockCharacter: CharacterSessionBuilder = {
                name: 'Test Character',
                avatar,
                attributes: mockAttributes,
                attributeModifier: Attribute.Health,
            };

            characterBuilderSpy.getCurrentCharacter.and.returnValue(mockCharacter);
            avatarAvailabilitySpy.claimAvatar.and.returnValue(Promise.reject(new Error(errorMessage)));

            // Create a result object to capture changes
            let completed = false;
            let result: boolean | undefined;

            // Use toPromise and await to handle the async result
            service.confirmCharacter().subscribe({
                next: (value) => {
                    result = value;
                    completed = true;
                },
                error: () => {
                    completed = true;
                },
            });

            // Wait for the async operation to complete
            await new Promise((resolve) => setTimeout(resolve, TIMEOUT));

            expect(completed).toBe(true);
            expect(result).toBe(false);
            expect(service.errorMessage()).toBeTruthy();
            expect(service.errorMessage()).toContain(errorMessage);
        });
    });

    describe('lockCharacter', () => {
        it('should lock character and set confirmed flag', () => {
            service.lockCharacter();

            expect(characterBuilderSpy.lockCharacter).toHaveBeenCalled();
            expect(service.isCharacterConfirmed()).toBe(true);
        });
    });

    describe('resetState', () => {
        it('should reset all state signals', () => {
            // First set some state
            service.lockCharacter();

            // Then reset
            service.resetState();

            expect(service.errorMessage()).toBeNull();
            expect(service.isLoading()).toBe(false);
            expect(service.isAvatarTaken()).toBe(false);
            expect(service.isCharacterConfirmed()).toBe(false);
        });
    });

    describe('getCharacterCreationParams', () => {
        it('should delegate to characterBuilderService', () => {
            const mockParams: CharacterCreationParams = {
                playerId: 'test-id',
                name: 'Test',
                avatar: Avatar.BlueArcher,
                attributeModifier: Attribute.Health,
                attributes: mockAttributes,
            };

            characterBuilderSpy.getCharacterCreationParams.and.returnValue(mockParams);

            const result = service.getCharacterCreationParams('test-id');

            expect(characterBuilderSpy.getCharacterCreationParams).toHaveBeenCalledWith('test-id');
            expect(result).toBe(mockParams);
        });
    });

    describe('getCurrentCharacter', () => {
        it('should delegate to characterBuilderService', () => {
            const mockCharacter: CharacterSessionBuilder = {
                name: 'Test Character',
                avatar: Avatar.BlueArcher,
                attributes: mockAttributes,
                attributeModifier: null,
            };

            characterBuilderSpy.getCurrentCharacter.and.returnValue(mockCharacter);

            const result = service.getCurrentCharacter();

            expect(characterBuilderSpy.getCurrentCharacter).toHaveBeenCalled();
            expect(result).toBe(mockCharacter);
        });
    });
});

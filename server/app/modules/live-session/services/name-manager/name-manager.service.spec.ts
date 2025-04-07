import { MAX_NAME_SUGGESTION_ATTEMPTS } from '@app/modules/live-session/constants/name-manager.constants';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { SessionRegistryService } from '../session-registry/session-registry.service';
import { NameManagerService } from './name-manager.service';

// Mock the SessionRegistryService
jest.mock('../session-registry/session-registry.service');

describe('NameManagerService', () => {
    let service: NameManagerService;
    let sessionRegistryService: jest.Mocked<SessionRegistryService>;
    let loggerSpy: jest.SpyInstance;
    let warnSpy: jest.SpyInstance;

    const mockSessionId = 'session123';
    const mockPlayerName = 'TestPlayer';

    beforeEach(async () => {
        jest.clearAllMocks();
        
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                NameManagerService,
                SessionRegistryService,
            ],
        }).compile();

        service = module.get<NameManagerService>(NameManagerService);
        sessionRegistryService = module.get(SessionRegistryService) as jest.Mocked<SessionRegistryService>;
        
        // Default mock implementation - make sessionExists return true by default
        sessionRegistryService.sessionExists.mockReturnValue(true);

        // Spy on the logger
        loggerSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation();
        warnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('isNameAvailable', () => {
        it('should return true if session does not exist in the map', () => {
            const result = service.isNameAvailable(mockSessionId, mockPlayerName);
            expect(result).toBe(true);
        });

        it('should return true if name is not used in the session', () => {
            // First reserve a different name
            service.reserveName(mockSessionId, 'OtherPlayer');

            const result = service.isNameAvailable(mockSessionId, mockPlayerName);
            expect(result).toBe(true);
        });

        it('should return false if name is already used in the session', () => {
            // First reserve the name
            service.reserveName(mockSessionId, mockPlayerName);

            const result = service.isNameAvailable(mockSessionId, mockPlayerName);
            expect(result).toBe(false);
        });

        it('should be case insensitive when checking name availability', () => {
            // Reserve with lowercase
            service.reserveName(mockSessionId, mockPlayerName.toLowerCase());

            // Check with uppercase
            const result = service.isNameAvailable(mockSessionId, mockPlayerName.toUpperCase());
            expect(result).toBe(false);
        });
    });

    describe('reserveName', () => {
        it('should return false if session does not exist', () => {
            sessionRegistryService.sessionExists.mockReturnValueOnce(false);

            const result = service.reserveName(mockSessionId, mockPlayerName);

            expect(result).toBe(false);
        });

        it('should return true and reserve name if session exists and name is available', () => {
            const result = service.reserveName(mockSessionId, mockPlayerName);

            expect(result).toBe(true);
            expect(service.isNameAvailable(mockSessionId, mockPlayerName)).toBe(false);
        });

        it('should return false if name is already reserved', () => {
            // First reservation
            service.reserveName(mockSessionId, mockPlayerName);

            // Second attempt with same name
            const result = service.reserveName(mockSessionId, mockPlayerName);

            expect(result).toBe(false);
        });

        it('should be case insensitive when reserving names', () => {
            // First reservation with lowercase
            service.reserveName(mockSessionId, mockPlayerName.toLowerCase());

            // Second attempt with uppercase
            const result = service.reserveName(mockSessionId, mockPlayerName.toUpperCase());

            expect(result).toBe(false);
        });
    });

    describe('releaseName', () => {
        it('should return false if session does not exist in the map', () => {
            const result = service.releaseName(mockSessionId, mockPlayerName);
            expect(result).toBe(false);
        });

        it('should return false if name is not reserved', () => {
            // Reserve a different name first to create the session
            service.reserveName(mockSessionId, 'OtherPlayer');

            const result = service.releaseName(mockSessionId, mockPlayerName);
            expect(result).toBe(false);
        });

        it('should return true and release name if it was reserved', () => {
            // First reserve the name
            service.reserveName(mockSessionId, mockPlayerName);

            const result = service.releaseName(mockSessionId, mockPlayerName);

            expect(result).toBe(true);
            expect(service.isNameAvailable(mockSessionId, mockPlayerName)).toBe(true);
        });

        it('should remove session from map if last name is released', () => {
            // First reserve the name
            service.reserveName(mockSessionId, mockPlayerName);

            // Then release it
            service.releaseName(mockSessionId, mockPlayerName);

            // Session should be removed from the map
            const result = service.isNameAvailable(mockSessionId, 'AnyName');
            expect(result).toBe(true);
        });

        it('should be case insensitive when releasing names', () => {
            // Reserve with lowercase
            service.reserveName(mockSessionId, mockPlayerName.toLowerCase());

            // Release with uppercase
            const result = service.releaseName(mockSessionId, mockPlayerName.toUpperCase());

            expect(result).toBe(true);
        });
    });

    describe('suggestUniqueName', () => {
        it('should return original name if it is available', () => {
            const result = service.suggestUniqueName(mockSessionId, mockPlayerName);

            expect(result).toBe(mockPlayerName);
        });

        it('should append a number to make name unique if original is taken', () => {
            // First reserve the original name
            service.reserveName(mockSessionId, mockPlayerName);

            const result = service.suggestUniqueName(mockSessionId, mockPlayerName);

            expect(result).toBe(`${mockPlayerName}-1`);
        });

        it('should increment the number until finding an available name', () => {
            // Reserve original name and first suggestion
            service.reserveName(mockSessionId, mockPlayerName);
            service.reserveName(mockSessionId, `${mockPlayerName}-1`);

            const result = service.suggestUniqueName(mockSessionId, mockPlayerName);

            expect(result).toBe(`${mockPlayerName}-2`);
        });

        it('should try up to MAX_NAME_SUGGESTION_ATTEMPTS', () => {
            // Mock implementation to always return false for isNameAvailable
            jest.spyOn(service, 'isNameAvailable').mockImplementation(() => false);

            const result = service.suggestUniqueName(mockSessionId, mockPlayerName);

            expect(result).toBe(`${mockPlayerName}-${MAX_NAME_SUGGESTION_ATTEMPTS}`);
        });
    });

    describe('clearSessionNames', () => {
        it('should do nothing if session does not exist in the map', () => {
            // This should not throw any error
            service.clearSessionNames('nonExistentSession');
            expect(true).toBe(true);
        });

        it('should clear all names for the session', () => {
            // First reserve a name
            service.reserveName(mockSessionId, mockPlayerName);
            expect(service.isNameAvailable(mockSessionId, mockPlayerName)).toBe(false);

            // Then clear the session
            service.clearSessionNames(mockSessionId);

            // The name should now be available again
            expect(service.isNameAvailable(mockSessionId, mockPlayerName)).toBe(true);
        });
    });

    describe('admin/test', () => {
        it('should perform a smoke test of the service', () => {
            // Test initial name availability
            expect(service.isNameAvailable(mockSessionId, mockPlayerName)).toBe(true);

            // Test reserving a name
            expect(service.reserveName(mockSessionId, mockPlayerName)).toBe(true); 
            expect(service.isNameAvailable(mockSessionId, mockPlayerName)).toBe(false);

            // Test reserving a name that's already taken
            expect(service.reserveName(mockSessionId, mockPlayerName)).toBe(false);

            // Test suggesting a unique name
            const uniqueName = service.suggestUniqueName(mockSessionId, mockPlayerName);
            expect(uniqueName).toBe(`${mockPlayerName}-1`);

            // Test releasing a name
            expect(service.releaseName(mockSessionId, mockPlayerName)).toBe(true);
            expect(service.isNameAvailable(mockSessionId, mockPlayerName)).toBe(true);

            // Test clearing all session names
            service.reserveName(mockSessionId, mockPlayerName);
            service.clearSessionNames(mockSessionId);
            expect(service.isNameAvailable(mockSessionId, mockPlayerName)).toBe(true);
        });
    });
});

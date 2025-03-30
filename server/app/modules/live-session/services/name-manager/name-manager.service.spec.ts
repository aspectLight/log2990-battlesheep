// import { MAX_NAME_SUGGESTION_ATTEMPTS } from '@app/modules/live-session/constants/name-manager.constants';
// import { Logger } from '@nestjs/common';
// import { Test, TestingModule } from '@nestjs/testing';
// import { NameManagerService } from './name-manager.service';
// import { SessionRegistryService } from './session-registry.service';

// describe('NameManagerService', () => {
//     let service: NameManagerService;
//     let sessionRegistryService: SessionRegistryService;
//     let loggerSpy: jest.SpyInstance;
//     let warnSpy: jest.SpyInstance;

//     const mockSessionId = 'session123';
//     const mockPlayerName = 'TestPlayer';

//     beforeEach(async () => {
//         const module: TestingModule = await Test.createTestingModule({
//             providers: [
//                 NameManagerService,
//                 {
//                     provide: SessionRegistryService,
//                     useValue: {
//                         sessionExists: jest.fn().mockReturnValue(true),
//                     },
//                 },
//             ],
//         }).compile();

//         service = module.get<NameManagerService>(NameManagerService);
//         sessionRegistryService = module.get<SessionRegistryService>(SessionRegistryService);

//         // Spy on the logger
//         loggerSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation();
//         warnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
//     });

//     afterEach(() => {
//         jest.clearAllMocks();
//     });

//     it('should be defined', () => {
//         expect(service).toBeDefined();
//     });

//     describe('isNameAvailable', () => {
//         it('should return true if session does not exist in the map', () => {
//             const result = service.isNameAvailable(mockSessionId, mockPlayerName);
//             expect(result).toBe(true);
//         });

//         it('should return true if name is not used in the session', () => {
//             // First reserve a different name
//             service.reserveName(mockSessionId, 'OtherPlayer');

//             const result = service.isNameAvailable(mockSessionId, mockPlayerName);
//             expect(result).toBe(true);
//         });

//         it('should return false if name is already used in the session', () => {
//             // First reserve the name
//             service.reserveName(mockSessionId, mockPlayerName);

//             const result = service.isNameAvailable(mockSessionId, mockPlayerName);
//             expect(result).toBe(false);
//         });

//         it('should be case insensitive when checking name availability', () => {
//             // Reserve with lowercase
//             service.reserveName(mockSessionId, mockPlayerName.toLowerCase());

//             // Check with uppercase
//             const result = service.isNameAvailable(mockSessionId, mockPlayerName.toUpperCase());
//             expect(result).toBe(false);
//         });
//     });

//     describe('reserveName', () => {
//         it('should return false if session does not exist', () => {
//             jest.spyOn(sessionRegistryService, 'sessionExists').mockReturnValueOnce(false);

//             const result = service.reserveName(mockSessionId, mockPlayerName);

//             expect(result).toBe(false);
//             expect(warnSpy).toHaveBeenCalledWith(`Cannot reserve name: session ${mockSessionId} not found`);
//         });

//         it('should return true and reserve name if session exists and name is available', () => {
//             const result = service.reserveName(mockSessionId, mockPlayerName);

//             expect(result).toBe(true);
//             expect(loggerSpy).toHaveBeenCalledWith(`Reserved name '${mockPlayerName}' in session ${mockSessionId}`);
//             expect(service.isNameAvailable(mockSessionId, mockPlayerName)).toBe(false);
//         });

//         it('should return false if name is already reserved', () => {
//             // First reservation
//             service.reserveName(mockSessionId, mockPlayerName);

//             // Second attempt with same name
//             const result = service.reserveName(mockSessionId, mockPlayerName);

//             expect(result).toBe(false);
//             expect(warnSpy).toHaveBeenCalledWith(`Name '${mockPlayerName}' is already in use in session ${mockSessionId}`);
//         });

//         it('should be case insensitive when reserving names', () => {
//             // First reservation with lowercase
//             service.reserveName(mockSessionId, mockPlayerName.toLowerCase());

//             // Second attempt with uppercase
//             const result = service.reserveName(mockSessionId, mockPlayerName.toUpperCase());

//             expect(result).toBe(false);
//         });
//     });

//     describe('releaseName', () => {
//         it('should return false if session does not exist in the map', () => {
//             const result = service.releaseName(mockSessionId, mockPlayerName);
//             expect(result).toBe(false);
//         });

//         it('should return false if name is not reserved', () => {
//             // Reserve a different name first to create the session
//             service.reserveName(mockSessionId, 'OtherPlayer');

//             const result = service.releaseName(mockSessionId, mockPlayerName);
//             expect(result).toBe(false);
//         });

//         it('should return true and release name if it was reserved', () => {
//             // First reserve the name
//             service.reserveName(mockSessionId, mockPlayerName);

//             const result = service.releaseName(mockSessionId, mockPlayerName);

//             expect(result).toBe(true);
//             expect(loggerSpy).toHaveBeenCalledWith(`Released name '${mockPlayerName}' in session ${mockSessionId}`);
//             expect(service.isNameAvailable(mockSessionId, mockPlayerName)).toBe(true);
//         });

//         it('should remove session from map if last name is released', () => {
//             // First reserve the name
//             service.reserveName(mockSessionId, mockPlayerName);

//             // Then release it
//             service.releaseName(mockSessionId, mockPlayerName);

//             // Session should be removed from the map
//             const result = service.isNameAvailable(mockSessionId, 'AnyName');
//             expect(result).toBe(true);
//         });

//         it('should be case insensitive when releasing names', () => {
//             // Reserve with lowercase
//             service.reserveName(mockSessionId, mockPlayerName.toLowerCase());

//             // Release with uppercase
//             const result = service.releaseName(mockSessionId, mockPlayerName.toUpperCase());

//             expect(result).toBe(true);
//         });
//     });

//     describe('suggestUniqueName', () => {
//         it('should return original name if it is available', () => {
//             const result = service.suggestUniqueName(mockSessionId, mockPlayerName);

//             expect(result).toBe(mockPlayerName);
//         });

//         it('should append a number to make name unique if original is taken', () => {
//             // First reserve the original name
//             service.reserveName(mockSessionId, mockPlayerName);

//             const result = service.suggestUniqueName(mockSessionId, mockPlayerName);

//             expect(result).toBe(`${mockPlayerName}1`);
//             expect(loggerSpy).toHaveBeenCalledWith(`Suggested unique name '${mockPlayerName}1' for original name '${mockPlayerName}'`);
//         });

//         it('should increment the number until finding an available name', () => {
//             // Reserve original name and first suggestion
//             service.reserveName(mockSessionId, mockPlayerName);
//             service.reserveName(mockSessionId, `${mockPlayerName}1`);

//             const result = service.suggestUniqueName(mockSessionId, mockPlayerName);

//             expect(result).toBe(`${mockPlayerName}2`);
//         });

//         it('should try up to MAX_NAME_SUGGESTION_ATTEMPTS', () => {
//             // Mock implementation to always return false for isNameAvailable
//             jest.spyOn(service, 'isNameAvailable').mockImplementation((sessionId, name) => {
//                 return name === `${mockPlayerName}${MAX_NAME_SUGGESTION_ATTEMPTS}`; // Only the last attempt is available
//             });

//             const result = service.suggestUniqueName(mockSessionId, mockPlayerName);

//             expect(result).toBe(`${mockPlayerName}${MAX_NAME_SUGGESTION_ATTEMPTS}`);
//         });
//     });

//     describe('clearSessionNames', () => {
//         it('should do nothing if session does not exist in the map', () => {
//             // Reset the logger spy to clear any previous calls
//             loggerSpy.mockReset();

//             service.clearSessionNames('nonexistent-session');

//             // No error should be thrown and no log should be made
//             expect(loggerSpy).not.toHaveBeenCalled();
//         });

//         it('should clear all names for the session', () => {
//             // Reserve some names
//             service.reserveName(mockSessionId, mockPlayerName);
//             service.reserveName(mockSessionId, 'OtherPlayer');

//             // Reset the logger spy to clear previous calls
//             loggerSpy.mockReset();

//             service.clearSessionNames(mockSessionId);

//             expect(loggerSpy).toHaveBeenCalledWith(`Cleared all names for session ${mockSessionId}`);
//             expect(service.isNameAvailable(mockSessionId, mockPlayerName)).toBe(true);
//             expect(service.isNameAvailable(mockSessionId, 'OtherPlayer')).toBe(true);
//         });
//     });
// });

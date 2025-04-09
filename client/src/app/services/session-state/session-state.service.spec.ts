/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-explicit-any */

import { provideZoneChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ROUTES } from '@app/constants/routes.constants';
import { UserRole } from '@app/enums/session.enum';
import { NavigationRequest } from '@app/interfaces/player/player-state.interface';
import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';
import { UserRoleService } from '@app/services/user-role/user-role.service';
import { RoomFailureReason } from '@common/dtos/room-event.dto';
import { Subject } from 'rxjs';
import { SessionStateService } from './session-state.service';

fdescribe('SessionStateService', () => {
    let service: SessionStateService;
    let mockLobbyFacade: any;
    let mockUserRoleService: jasmine.SpyObj<UserRoleService>;
    let navigationRequestsSubject: Subject<NavigationRequest>;

    beforeEach(() => {
        // Create a simpler mock with just the properties needed
        mockLobbyFacade = {
            roomId: jasmine.createSpy('roomId').and.returnValue(null),
            currentPlayerId: jasmine.createSpy('currentPlayerId').and.returnValue(null),
        };

        mockUserRoleService = jasmine.createSpyObj('UserRoleService', ['isCreator', 'isParticipant']);

        TestBed.configureTestingModule({
            providers: [
                SessionStateService,
                { provide: LobbyFacadeService, useValue: mockLobbyFacade },
                { provide: UserRoleService, useValue: mockUserRoleService },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        });

        service = TestBed.inject(SessionStateService);
        navigationRequestsSubject = (service as any).navigationRequest;
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('hasRoom signal', () => {
        it('should be false when roomId is null', () => {
            mockLobbyFacade.roomId.and.returnValue(null);
            expect(service.hasRoom()).toBeFalse();
        });

        it('should be true when roomId exists', () => {
            mockLobbyFacade.roomId.and.returnValue('room-123');
            expect(service.hasRoom()).toBeTrue();
        });
    });

    describe('userRole signal', () => {
        it('should return UserRole.Creator when user is creator', () => {
            mockUserRoleService.isCreator.and.returnValue(true);
            expect(service.userRole()).toBe(UserRole.Creator);
        });

        it('should return UserRole.Participant when user is not creator', () => {
            mockUserRoleService.isCreator.and.returnValue(false);
            expect(service.userRole()).toBe(UserRole.Participant);
        });
    });

    describe('getNavigationRequests', () => {
        it('should return an observable of navigation requests', (done) => {
            const testRequest: NavigationRequest = { route: '/test-route' };

            service.getNavigationRequests().subscribe((request) => {
                expect(request).toEqual(testRequest);
                done();
            });

            navigationRequestsSubject.next(testRequest);
        });
    });

    describe('getReturnRoute', () => {
        it('should return games route when user is creator', () => {
            mockUserRoleService.isCreator.and.returnValue(true);

            expect(service.getReturnRoute()).toBe(ROUTES.games);
        });

        it('should return join session route when user is participant', () => {
            mockUserRoleService.isCreator.and.returnValue(false);

            expect(service.getReturnRoute()).toBe(ROUTES.joinSession);
        });
    });

    describe('getWaitingRoomRoute', () => {
        it('should return the waiting room route', () => {
            expect(service.getWaitingRoomRoute()).toBe(ROUTES.waitingRoom);
        });
    });

    describe('getRoomId', () => {
        it('should return null when no room id exists', () => {
            mockLobbyFacade.roomId.and.returnValue(null);

            expect(service.getRoomId()).toBeNull();
        });

        it('should return the room id when it exists', () => {
            const testRoomId = 'room-123';
            mockLobbyFacade.roomId.and.returnValue(testRoomId);

            expect(service.getRoomId()).toBe(testRoomId);
        });
    });

    describe('getCurrentPlayerId', () => {
        it('should return null when no player id exists', () => {
            mockLobbyFacade.currentPlayerId.and.returnValue(null);

            expect(service.getCurrentPlayerId()).toBeNull();
        });

        it('should return the player id when it exists', () => {
            const testPlayerId = 'player-123';
            mockLobbyFacade.currentPlayerId.and.returnValue(testPlayerId);

            expect(service.getCurrentPlayerId()).toBe(testPlayerId);
        });
    });

    describe('setSessionLoading', () => {
        it('should update the loading signal when set to true', () => {
            service.setSessionLoading(true);

            expect(service.sessionLoading()).toBeTrue();
        });

        it('should update the loading signal when set to false', () => {
            service.setSessionLoading(true);
            service.setSessionLoading(false);

            expect(service.sessionLoading()).toBeFalse();
        });
    });

    describe('setSessionError', () => {
        it('should set the error message when provided', () => {
            const errorMessage = 'Test error message';

            service.setSessionError(errorMessage);

            expect(service.sessionErrorMessage()).toBe(errorMessage);
        });

        it('should clear the error message when null is provided', () => {
            service.setSessionError('Test error message');
            service.setSessionError(null);

            expect(service.sessionErrorMessage()).toBeNull();
        });
    });

    describe('setErrorReason', () => {
        it('should set the error reason when provided', () => {
            const reason = RoomFailureReason.RoomFull;

            service.setErrorReason(reason);

            expect(service.errorReason()).toBe(reason);
        });

        it('should clear the error reason when null is provided', () => {
            service.setErrorReason(RoomFailureReason.RoomFull);
            service.setErrorReason(null);

            expect(service.errorReason()).toBeNull();
        });
    });

    describe('processErrorReason', () => {
        it('should set RoomFull reason when error message contains RoomFull', () => {
            const errorMessage = `Error: ${RoomFailureReason.RoomFull}`;

            service.processErrorReason(errorMessage);

            expect(service.errorReason()).toBe(RoomFailureReason.RoomFull);
        });

        it('should set RoomLocked reason when error message contains RoomLocked', () => {
            const errorMessage = `Error: ${RoomFailureReason.RoomLocked}`;

            service.processErrorReason(errorMessage);

            expect(service.errorReason()).toBe(RoomFailureReason.RoomLocked);
        });

        it('should set null reason when error message does not match any specific reason', () => {
            const errorMessage = 'Generic error message';

            service.processErrorReason(errorMessage);

            expect(service.errorReason()).toBeNull();
        });
    });

    describe('resetState', () => {
        it('should reset all state signals to their initial values', () => {
            // Set all signals to non-default values
            service.setSessionLoading(true);
            service.setSessionError('Test error');
            service.setErrorReason(RoomFailureReason.RoomFull);

            // Reset the state
            service.resetState();

            // Verify all signals are reset
            expect(service.sessionLoading()).toBeFalse();
            expect(service.sessionErrorMessage()).toBeNull();
            expect(service.errorReason()).toBeNull();
        });
    });

    describe('getTargetRouteBasedOnRole (private method)', () => {
        it('should return games route when user is creator', () => {
            mockUserRoleService.isCreator.and.returnValue(true);

            const result = (service as any).getTargetRouteBasedOnRole();

            expect(result).toBe(ROUTES.games);
        });

        it('should return join session route when user is participant', () => {
            mockUserRoleService.isCreator.and.returnValue(false);

            const result = (service as any).getTargetRouteBasedOnRole();

            expect(result).toBe(ROUTES.joinSession);
        });
    });

    describe('ngOnDestroy', () => {
        it('should complete the destroy subject', () => {
            const destroySubject = (service as any).destroy$;
            const completeSpy = spyOn(destroySubject, 'complete');
            const nextSpy = spyOn(destroySubject, 'next');

            service.ngOnDestroy();

            expect(nextSpy).toHaveBeenCalled();
            expect(completeSpy).toHaveBeenCalled();
        });
    });
});

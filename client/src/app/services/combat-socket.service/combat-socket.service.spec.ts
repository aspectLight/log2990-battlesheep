import { TestBed } from '@angular/core/testing';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import {
    CombatCompletedEventDto,
    CombatInitializeRequestDto,
    CombatInitializeResponseDto,
    CombatResponseStatus,
    CombatSocketEvent,
} from '@common/dtos/combat-event.dto';
import { Subject, of } from 'rxjs';
import { CombatSocketService } from './combat-socket.service';

describe('CombatSocketService', () => {
    let service: CombatSocketService;
    let mockSocketClientService: jasmine.SpyObj<SocketClientService>;

    beforeEach(() => {
        mockSocketClientService = jasmine.createSpyObj('SocketClientService', ['sendObservable', 'on']);

        TestBed.configureTestingModule({
            providers: [CombatSocketService, { provide: SocketClientService, useValue: mockSocketClientService }],
        });

        service = TestBed.inject(CombatSocketService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('initiateCombat', () => {
        it('should call socketClient.sendObservable with correct parameters', () => {
            const defenderId = 'defender123';
            const channelId = 'channel456';
            const payload: CombatInitializeRequestDto = { defenderId, channelId };
            const mockResponse: CombatInitializeResponseDto = {
                status: CombatResponseStatus.Success,
                defenderId,
            };

            mockSocketClientService.sendObservable.and.returnValue(of(mockResponse));

            const result = service.initiateCombat(defenderId, channelId);

            expect(mockSocketClientService.sendObservable).toHaveBeenCalledWith(CombatSocketEvent.Initialize, payload, jasmine.any(Subject));

            result.subscribe((response) => {
                expect(response).toEqual(mockResponse);
            });
        });
    });

    describe('onCombatCompleted', () => {
        it('should return an Observable that emits when combat completed events occur', () => {
            const mockEventData: CombatCompletedEventDto = {
                channelId: 'channel456',
                winnerId: 'player1',
                loserId: 'player2',
            };

            mockSocketClientService.on.and.callFake((event, handler) => {
                if (event === CombatSocketEvent.Completed) {
                    (handler as any)(mockEventData);
                }
            });

            service.onCombatCompleted().subscribe((data) => {
                expect(data).toEqual(mockEventData);
                expect(mockSocketClientService.on).toHaveBeenCalledWith(CombatSocketEvent.Completed, jasmine.any(Function));
            });
        });
    });

    describe('onCombatResponse', () => {
        it('should return an Observable that emits when combat response events occur', () => {
            const mockResponseData: CombatInitializeResponseDto = {
                status: CombatResponseStatus.Success,
                defenderId: 'defender123',
            };

            mockSocketClientService.on.and.callFake((event, handler) => {
                if (event === CombatSocketEvent.Response) {
                    (handler as any)(mockResponseData);
                }
            });

            service.onCombatResponse().subscribe((data) => {
                expect(data).toEqual(mockResponseData);
                expect(mockSocketClientService.on).toHaveBeenCalledWith(CombatSocketEvent.Response, jasmine.any(Function));
            });
        });
    });

    describe('isCombatSuccessful', () => {
        it('should return true when response status is Success', () => {
            const successResponse: CombatInitializeResponseDto = {
                status: CombatResponseStatus.Success,
                defenderId: 'defender123',
            };

            const result = service.isCombatSuccessful(successResponse);

            expect(result).toBe(true);
        });

        it('should return false when response status is not Success', () => {
            const errorResponse: CombatInitializeResponseDto = {
                status: CombatResponseStatus.PlayerNotFound,
                defenderId: 'defender123',
            };

            const result = service.isCombatSuccessful(errorResponse);

            expect(result).toBe(false);
        });
    });

    describe('ngOnDestroy', () => {
        it('should complete the destroy$ subject', () => {
            spyOn((service as any).destroy$, 'next');
            spyOn((service as any).destroy$, 'complete');

            service.ngOnDestroy();

            expect((service as any).destroy$.next).toHaveBeenCalled();
            expect((service as any).destroy$.complete).toHaveBeenCalled();
        });
    });
});

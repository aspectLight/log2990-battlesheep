/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-explicit-any */

import { provideZoneChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RoomStatusType } from '@app/enums/session.enum';
import { RoomStatusService } from './room-status.service';

fdescribe('RoomStatusService', () => {
    let service: RoomStatusService;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [RoomStatusService, provideZoneChangeDetection({ eventCoalescing: false })],
        });

        service = TestBed.inject(RoomStatusService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('initial state', () => {
        it('should have roomStatusType set to null initially', () => {
            expect((service as any).roomStatusTypeSignal()).toBeNull();
        });

        it('should have isRoomFull set to false initially', () => {
            expect(service.isRoomFull()).toBeFalse();
        });

        it('should have isRoomLocked set to false initially', () => {
            expect(service.isRoomLocked()).toBeFalse();
        });

        it('should have isRoomAvailable set to true initially', () => {
            expect(service.isRoomAvailable()).toBeTrue();
        });
    });

    describe('setRoomStatus', () => {
        it('should update roomStatusType to Full when set to Full', () => {
            service.setRoomStatus(RoomStatusType.Full);

            expect((service as any).roomStatusTypeSignal()).toBe(RoomStatusType.Full);
            expect(service.isRoomFull()).toBeTrue();
            expect(service.isRoomLocked()).toBeFalse();
            expect(service.isRoomAvailable()).toBeFalse();
        });

        it('should update roomStatusType to Locked when set to Locked', () => {
            service.setRoomStatus(RoomStatusType.Locked);

            expect((service as any).roomStatusTypeSignal()).toBe(RoomStatusType.Locked);
            expect(service.isRoomFull()).toBeFalse();
            expect(service.isRoomLocked()).toBeTrue();
            expect(service.isRoomAvailable()).toBeFalse();
        });

        it('should update roomStatusType to null when set to null', () => {
            // First set to a non-null value
            service.setRoomStatus(RoomStatusType.Full);
            // Then set to null
            service.setRoomStatus(null);

            expect((service as any).roomStatusTypeSignal()).toBeNull();
            expect(service.isRoomFull()).toBeFalse();
            expect(service.isRoomLocked()).toBeFalse();
            expect(service.isRoomAvailable()).toBeTrue();
        });

        it('should not update to Locked when room is already Full', () => {
            // First set to Full
            service.setRoomStatus(RoomStatusType.Full);

            // Then try to set to Locked (should have no effect)
            service.setRoomStatus(RoomStatusType.Locked);

            // Status should remain Full
            expect((service as any).roomStatusTypeSignal()).toBe(RoomStatusType.Full);
            expect(service.isRoomFull()).toBeTrue();
            expect(service.isRoomLocked()).toBeFalse();
            expect(service.isRoomAvailable()).toBeFalse();
        });

        it('should allow changing from Locked to Full', () => {
            // First set to Locked
            service.setRoomStatus(RoomStatusType.Locked);

            // Then set to Full
            service.setRoomStatus(RoomStatusType.Full);

            // Status should be Full
            expect((service as any).roomStatusTypeSignal()).toBe(RoomStatusType.Full);
            expect(service.isRoomFull()).toBeTrue();
            expect(service.isRoomLocked()).toBeFalse();
            expect(service.isRoomAvailable()).toBeFalse();
        });
    });

    describe('clearRoomStatus', () => {
        it('should set roomStatusType to null', () => {
            // First set to a non-null value
            service.setRoomStatus(RoomStatusType.Full);

            // Then clear the status
            service.clearRoomStatus();

            expect((service as any).roomStatusTypeSignal()).toBeNull();
            expect(service.isRoomFull()).toBeFalse();
            expect(service.isRoomLocked()).toBeFalse();
            expect(service.isRoomAvailable()).toBeTrue();
        });
    });

    describe('accessing private roomStatusTypeSignal', () => {
        it('should be able to set and retrieve roomStatusTypeSignal via public methods', () => {
            // Set status using public method
            service.setRoomStatus(RoomStatusType.Locked);

            // Access status using private signal
            expect((service as any).roomStatusTypeSignal()).toBe(RoomStatusType.Locked);

            // Clear using public method
            service.clearRoomStatus();

            // Confirm cleared through private signal
            expect((service as any).roomStatusTypeSignal()).toBeNull();
        });
    });
});

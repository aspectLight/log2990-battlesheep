/* eslint-disable @typescript-eslint/no-explicit-any */
import { TestBed } from '@angular/core/testing';
import { COMBAT_NOTIFICATION, NOTIFICATION_TIMING } from '@app/constants/notification.constants';
import { CombatSocketService } from '@app/services/combat-socket/combat-socket.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { NotificationService } from '@app/services/notification/notification.service';
import { CombatCompletedEventDto, CombatEndReasonType } from '@common/dtos/combat-event.dto';
import { Subject } from 'rxjs';
import { CombatNotificationService } from './combat-notification.service';

fdescribe('CombatNotificationService', () => {
    let service: CombatNotificationService;
    let combatSocketServiceSpy: jasmine.SpyObj<CombatSocketService>;
    let notificationServiceSpy: jasmine.SpyObj<NotificationService>;
    let gameStateServiceSpy: jasmine.SpyObj<GameStateService>;
    let combatCompletedSubject: Subject<CombatCompletedEventDto>;

    beforeEach(() => {
        // Create mock observables
        combatCompletedSubject = new Subject<CombatCompletedEventDto>();

        // Create jasmine spy objects for dependencies
        combatSocketServiceSpy = jasmine.createSpyObj('CombatSocketService', ['onCombatCompleted']);
        notificationServiceSpy = jasmine.createSpyObj('NotificationService', ['showNotification', 'clearNotification']);
        gameStateServiceSpy = jasmine.createSpyObj('GameStateService', [], {
            myPlayerId: jasmine.createSpy('myPlayerId').and.returnValue('player-123'),
        });

        // Configure the spy behaviors
        combatSocketServiceSpy.onCombatCompleted.and.returnValue(combatCompletedSubject.asObservable());

        // Set up the TestBed
        TestBed.configureTestingModule({
            providers: [
                CombatNotificationService,
                { provide: CombatSocketService, useValue: combatSocketServiceSpy },
                { provide: NotificationService, useValue: notificationServiceSpy },
                { provide: GameStateService, useValue: gameStateServiceSpy },
            ],
        });

        // Get instance of service
        service = TestBed.inject(CombatNotificationService);

        // Mark service as initialized to prevent actual initialization
        (service as any).initialized = true;

        // Reset mocks
        jasmine.clock().install();
    });

    afterEach(() => {
        jasmine.clock().uninstall();
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should subscribe to combat completed events on initialization', () => {
        // Arrange
        // Spy on the private setupCombatCompletedNotification method
        spyOn<any>(service, 'setupCombatCompletedNotification');

        // Reset initialized state
        (service as any).initialized = false;

        // Act
        service.initialize();

        // Assert
        expect((service as any).initialized).toBe(true);
        expect((service as any).setupCombatCompletedNotification).toHaveBeenCalled();
    });

    describe('combat notification handling', () => {
        it('should show victory notification when player wins', () => {
            // Arrange
            const eventData: CombatCompletedEventDto = {
                channelId: 'channel-123',
                winnerId: 'player-123',
                loserId: 'opponent-456',
                endReason: CombatEndReasonType.PlayerVictory,
                attackerId: 'player-123',
                defenderId: 'opponent-456',
            };

            // Act - directly call the private method using any type
            (service as any).showCombatCompletionNotification(eventData);

            // Assert
            expect(notificationServiceSpy.showNotification).toHaveBeenCalledWith(COMBAT_NOTIFICATION.victory);
        });

        it('should show defeat notification when player loses', () => {
            // Arrange
            const eventData: CombatCompletedEventDto = {
                channelId: 'channel-123',
                winnerId: 'opponent-456',
                loserId: 'player-123',
                endReason: CombatEndReasonType.PlayerVictory,
                attackerId: 'opponent-456',
                defenderId: 'player-123',
            };

            // Act - directly call the private method using any type
            (service as any).showCombatCompletionNotification(eventData);

            // Assert
            expect(notificationServiceSpy.showNotification).toHaveBeenCalledWith(COMBAT_NOTIFICATION.defeat);
        });

        it('should show abandonment notification when combat ends due to abandonment', () => {
            // Arrange
            const eventData: CombatCompletedEventDto = {
                channelId: 'channel-123',
                winnerId: 'player-123',
                loserId: 'opponent-456',
                endReason: CombatEndReasonType.PlayerAbandonment,
                attackerId: 'player-123',
                defenderId: 'opponent-456',
            };

            // Act - directly call the private method using any type
            (service as any).showCombatCompletionNotification(eventData);

            // Assert
            expect(notificationServiceSpy.showNotification).toHaveBeenCalledWith(COMBAT_NOTIFICATION.abandonment);
        });

        it('should not show notification for unknown end reason', () => {
            // Arrange
            const eventData: CombatCompletedEventDto = {
                channelId: 'channel-123',
                winnerId: 'player-123',
                loserId: 'opponent-456',
                endReason: 'UNKNOWN_REASON' as CombatEndReasonType,
                attackerId: 'player-123',
                defenderId: 'opponent-456',
            };

            // Act - directly call the private method using any type
            (service as any).showCombatCompletionNotification(eventData);

            // Assert
            expect(notificationServiceSpy.showNotification).not.toHaveBeenCalled();
        });

        it('should auto-dismiss notification after timeout', () => {
            // Arrange
            const eventData: CombatCompletedEventDto = {
                channelId: 'channel-123',
                winnerId: 'player-123',
                loserId: 'opponent-456',
                endReason: CombatEndReasonType.PlayerVictory,
                attackerId: 'player-123',
                defenderId: 'opponent-456',
            };

            // Act - directly call the private method using any type
            (service as any).showCombatCompletionNotification(eventData);

            // Reset call count before checking timeout
            notificationServiceSpy.clearNotification.calls.reset();

            // Advance clock to trigger timeout
            jasmine.clock().tick(NOTIFICATION_TIMING.combatCompletionTimeout);

            // Assert
            expect(notificationServiceSpy.clearNotification).toHaveBeenCalled();
        });

        it('should not show notification if player ID is not available', () => {
            // Arrange - mock player ID to be null
            (gameStateServiceSpy.myPlayerId as jasmine.Spy).and.returnValue(null);

            const eventData: CombatCompletedEventDto = {
                channelId: 'channel-123',
                winnerId: 'player-123',
                loserId: 'opponent-456',
                endReason: CombatEndReasonType.PlayerVictory,
                attackerId: 'player-123',
                defenderId: 'opponent-456',
            };

            // Act - directly call the private method using any type
            (service as any).showCombatCompletionNotification(eventData);

            // Assert
            expect(notificationServiceSpy.showNotification).not.toHaveBeenCalled();
        });
    });
});

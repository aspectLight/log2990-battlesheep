/* eslint-disable max-lines */
/* eslint-disable max-classes-per-file */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, Input } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { MatIconModule } from '@angular/material/icon';
import { By } from '@angular/platform-browser';
import { CommunicationTab } from '@app/enums/journal.enum';
import { JournalEntry } from '@app/interfaces/communication/journal.interface';
import { ChatRoomService } from '@app/services/chat-room/chat-room.service';
import { GameJournalService } from '@app/services/game-journal/game-journal.service';
import { MessageType } from '@app/types/chat.type';
import { Subject } from 'rxjs';
import { GameCommunicationComponent } from './game-communication.component';

// Constants for test
const UNREAD_CHAT_COUNT = 3;
const UNREAD_JOURNAL_COUNT = 5;
const SCROLL_TIMEOUT = 10;
const INITIAL_CHAT_COUNT = 2;
const INITIAL_JOURNAL_COUNT = 0;
const UPDATED_CHAT_COUNT = 3;

// Chat Room Component Mock
@Component({
    selector: 'app-chat-room',
    template: '<div>Chat Room Mock</div>',
    standalone: true,
})
class ChatRoomMockComponent {
    scrollToBottom = jasmine.createSpy('scrollToBottom');
}

// Game Journal Component Mock
@Component({
    selector: 'app-game-journal',
    template: '<div>Game Journal Mock</div>',
    standalone: true,
})
class GameJournalMockComponent {
    scrollToBottom = jasmine.createSpy('scrollToBottom');
}

// Error Message Component Mock
@Component({
    selector: 'app-error-message',
    template: '<div>{{ message() }}</div>',
    standalone: true,
})
class ErrorMessageMockComponent {
    @Input() message: any;
}

describe('GameCommunicationComponent', () => {
    let component: GameCommunicationComponent;
    let fixture: ComponentFixture<GameCommunicationComponent>;
    let chatServiceSpy: jasmine.SpyObj<ChatRoomService>;
    let journalServiceSpy: jasmine.SpyObj<GameJournalService>;
    let entriesSubject: Subject<JournalEntry[]>;
    let journalEntries: JournalEntry[];
    let chatMessages: MessageType[];
    let chatComponent: ChatRoomMockComponent;
    let journalComponent: GameJournalMockComponent;

    beforeEach(async () => {
        // Create journal entries
        journalEntries = [
            {
                id: '1',
                message: 'Journal entry 1',
                timestamp: new Date(),
                type: 1 as any,
            },
            {
                id: '2',
                message: 'Journal entry 2',
                timestamp: new Date(),
                type: 1 as any,
            },
        ];

        // Create chat messages
        chatMessages = [
            {
                id: '1',
                content: 'Message 1',
                timestamp: new Date(),
                senderId: 'user1',
            },
            {
                id: '2',
                content: 'Message 2',
                timestamp: new Date(),
                senderId: 'user2',
            },
        ];

        // Create spies
        entriesSubject = new Subject<JournalEntry[]>();
        journalServiceSpy = jasmine.createSpyObj('GameJournalService', ['getEntries', 'clear']);
        journalServiceSpy.getEntries.and.returnValue(entriesSubject.asObservable());

        // Create ChatRoomService spy with messages as a function
        chatServiceSpy = jasmine.createSpyObj('ChatRoomService', ['messages']);
        chatServiceSpy.messages.and.returnValue(chatMessages);

        await TestBed.configureTestingModule({
            imports: [MatIconModule, GameCommunicationComponent, ChatRoomMockComponent, GameJournalMockComponent, ErrorMessageMockComponent],
            providers: [
                { provide: ChatRoomService, useValue: chatServiceSpy },
                { provide: GameJournalService, useValue: journalServiceSpy },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(GameCommunicationComponent);
        component = fixture.componentInstance;

        // Override the effect directly
        (component as any).chatCountEffect = jasmine.createSpy('chatCountEffect');
        // Instead manually call updateChatUnreadCount with initial message count
        component['updateChatUnreadCount'](chatMessages.length);

        // Create mock components for tests that need them
        chatComponent = TestBed.createComponent(ChatRoomMockComponent).componentInstance;
        journalComponent = TestBed.createComponent(GameJournalMockComponent).componentInstance;

        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should initialize with Chat tab active', () => {
        // Test internal state
        expect(component['activeTab']()).toBe(CommunicationTab.Chat);

        // Test UI state
        const chatTab = fixture.debugElement.query(By.css('.tab:first-child'));
        const journalTab = fixture.debugElement.query(By.css('.tab:last-child'));

        expect(chatTab.classes['active']).toBeTrue();
        expect(journalTab.classes['active']).toBeFalsy();
    });

    it('should clear journal entries in ngAfterViewInit', () => {
        // Arrange
        journalServiceSpy.clear.calls.reset();

        // Act
        component.ngAfterViewInit();

        // Assert
        expect(journalServiceSpy.clear).toHaveBeenCalledTimes(1);
    });

    it('should set active tab and reset unread count on tab change', () => {
        // Arrange - set some unread messages
        component.unreadJournalEntries.set(UNREAD_JOURNAL_COUNT);

        // Act - change to Journal tab
        const journalTab = fixture.debugElement.query(By.css('.tab:last-child'));
        journalTab.nativeElement.click();
        fixture.detectChanges();

        // Assert
        expect(component['activeTab']()).toBe(CommunicationTab.Journal);
        expect(component.unreadJournalEntries()).toBe(0);

        // Check UI
        const chatTabEl = fixture.debugElement.query(By.css('.tab:first-child'));
        const journalTabEl = fixture.debugElement.query(By.css('.tab:last-child'));

        expect(chatTabEl.classes['active']).toBeFalsy();
        expect(journalTabEl.classes['active']).toBeTrue();

        // Change back to Chat
        component.unreadChatMessages.set(UNREAD_CHAT_COUNT);
        chatTabEl.nativeElement.click();
        fixture.detectChanges();

        expect(component['activeTab']()).toBe(CommunicationTab.Chat);
        expect(component.unreadChatMessages()).toBe(0);
    });

    it('should correctly check if a tab is active', () => {
        expect(component.isActiveTab(CommunicationTab.Chat)).toBeTrue();
        expect(component.isActiveTab(CommunicationTab.Journal)).toBeFalse();

        // Change to Journal tab
        component['activeTab'].set(CommunicationTab.Journal);

        expect(component.isActiveTab(CommunicationTab.Chat)).toBeFalse();
        expect(component.isActiveTab(CommunicationTab.Journal)).toBeTrue();
    });

    it('should update unread chat count when chat messages change', fakeAsync(() => {
        // Arrange
        component['activeTab'].set(CommunicationTab.Journal); // Switch to Journal tab
        component['lastSeenChatCount'] = INITIAL_CHAT_COUNT; // Initial count

        // Act - simulate new messages
        chatMessages.push({
            id: '3',
            content: 'New message',
            timestamp: new Date(),
            senderId: 'user3',
        });

        // Trigger the effect manually (simulating change detection)
        component['updateChatUnreadCount'](chatMessages.length);
        fixture.detectChanges();

        // Assert
        expect(component.unreadChatMessages()).toBe(1); // One new message
        expect(component['lastSeenChatCount']).toBe(UPDATED_CHAT_COUNT); // Updated seen count

        // Now switch to chat tab
        component.setActiveTab(CommunicationTab.Chat);
        tick(SCROLL_TIMEOUT); // Allow for setTimeout

        // Assert unread count should reset
        expect(component.unreadChatMessages()).toBe(0);
    }));

    it('should update unread journal count when entries change', () => {
        // Arrange
        component['activeTab'].set(CommunicationTab.Chat); // Switch to Chat tab
        component['lastSeenJournalCount'] = INITIAL_JOURNAL_COUNT; // Initial count

        // Act - emit journal entries
        entriesSubject.next(journalEntries);
        fixture.detectChanges();

        // Assert
        expect(component.unreadJournalEntries()).toBe(2); // Two new entries
        expect(component['lastSeenJournalCount']).toBe(2); // Updated seen count

        // Now switch to journal tab
        component.setActiveTab(CommunicationTab.Journal);
        fixture.detectChanges();

        // Assert unread count should reset
        expect(component.unreadJournalEntries()).toBe(0);
    });

    it('should scroll to bottom when changing tabs', fakeAsync(() => {
        // Make the private properties accessible using any type
        (component as any).chatComponent = chatComponent;
        (component as any).journalComponent = journalComponent;

        // Change to Chat tab
        component.setActiveTab(CommunicationTab.Chat);
        tick(SCROLL_TIMEOUT); // Allow for setTimeout
        expect(chatComponent.scrollToBottom).toHaveBeenCalled();

        // Reset the spy call count
        chatComponent.scrollToBottom.calls.reset();

        // Change to Journal tab
        component.setActiveTab(CommunicationTab.Journal);
        tick(SCROLL_TIMEOUT); // Allow for setTimeout
        expect(journalComponent.scrollToBottom).toHaveBeenCalled();
    }));

    it('should not increment unread journal entries when journal tab is active', () => {
        // Arrange
        component.setActiveTab(CommunicationTab.Journal);
        fixture.detectChanges();

        // Act - emit new journal entries
        entriesSubject.next(journalEntries);
        fixture.detectChanges();

        // Assert - should not increase unread count
        expect(component.unreadJournalEntries()).toBe(0);
    });

    it('should not increment unread chat messages when chat tab is active', () => {
        // Arrange
        component.setActiveTab(CommunicationTab.Chat);
        component['lastSeenChatCount'] = 1;

        // Act - simulate message increase
        chatMessages.push({
            id: '3',
            content: 'New message',
            timestamp: new Date(),
            senderId: 'user3',
        });
        component['updateChatUnreadCount'](chatMessages.length);

        // Assert - should not increase unread count
        expect(component.unreadChatMessages()).toBe(0);
    });

    it('should handle empty journal entries correctly', () => {
        // Arrange
        component['lastSeenJournalCount'] = 2;
        component.unreadJournalEntries.set(UNREAD_CHAT_COUNT);

        // Act - emit empty array
        entriesSubject.next([]);

        // Assert
        expect(component.unreadJournalEntries()).toBe(0);
        expect(component['lastSeenJournalCount']).toBe(0);
    });

    it('should handle empty chat messages correctly', () => {
        // Arrange
        component['lastSeenChatCount'] = 2;
        component.unreadChatMessages.set(UNREAD_CHAT_COUNT);

        // Act - simulate empty messages
        chatMessages.length = 0;
        component['updateChatUnreadCount'](0);

        // Assert
        expect(component.unreadChatMessages()).toBe(0);
        expect(component['lastSeenChatCount']).toBe(0);
    });

    it('should display notification badge with correct count', () => {
        // Arrange
        component.unreadChatMessages.set(UNREAD_CHAT_COUNT);
        component.unreadJournalEntries.set(UNREAD_JOURNAL_COUNT);
        fixture.detectChanges();

        // Assert
        const chatBadge = fixture.debugElement.query(By.css('.tab:first-child .notification-badge'));
        const journalBadge = fixture.debugElement.query(By.css('.tab:last-child .notification-badge'));

        expect(chatBadge.nativeElement.textContent.trim()).toBe(UNREAD_CHAT_COUNT.toString());
        expect(journalBadge.nativeElement.textContent.trim()).toBe(UNREAD_JOURNAL_COUNT.toString());
    });

    it('should not display notification badge when count is zero', () => {
        // Arrange - ensure counts are zero
        component.unreadChatMessages.set(0);
        component.unreadJournalEntries.set(0);
        fixture.detectChanges();

        // Assert
        const chatBadge = fixture.debugElement.query(By.css('.tab:first-child .notification-badge'));
        const journalBadge = fixture.debugElement.query(By.css('.tab:last-child .notification-badge'));

        expect(chatBadge).toBeFalsy();
        expect(journalBadge).toBeFalsy();
    });

    it('should destroy subscriptions on component destroy', () => {
        // Arrange
        spyOn(component['destroy$'], 'next');
        spyOn(component['destroy$'], 'complete');

        // Act
        component.ngOnDestroy();

        // Assert
        expect(component['destroy$'].next).toHaveBeenCalled();
        expect(component['destroy$'].complete).toHaveBeenCalled();
    });

    it('should render the correct tab content based on active tab', () => {
        // Assert Chat tab content is visible
        expect(fixture.debugElement.query(By.css('app-chat-room'))).toBeTruthy();
        expect(fixture.debugElement.query(By.css('app-game-journal'))).toBeFalsy();

        // Change to Journal tab
        component.setActiveTab(CommunicationTab.Journal);
        fixture.detectChanges();

        // Assert Journal tab content is visible
        expect(fixture.debugElement.query(By.css('app-chat-room'))).toBeFalsy();
        expect(fixture.debugElement.query(By.css('app-game-journal'))).toBeTruthy();
    });
});

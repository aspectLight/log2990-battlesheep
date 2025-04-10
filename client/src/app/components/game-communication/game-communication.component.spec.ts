/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* import { CommonModule } from '@angular/common';
import { provideZoneChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { CommunicationTab } from '@app/enums/game.enum';
import { JournalEntry } from '@app/interfaces/journal.interface';
import { ChatRoomService } from '@app/services/chat-room/chat-room.service';
import { GameJournalService } from '@app/services/game-journal/game-journal.service';
import { Subject } from 'rxjs';
import { GameCommunicationComponent } from './game-communication.component';

// Test constants
const TEST_UNREAD_MESSAGES = 5;
const TEST_UNREAD_ENTRIES = 3;
const ZERO_UNREAD = 0;
const TIMEOUT_TICK = 0;
const TAB_COUNT = 2;
const FIRST_TAB_INDEX = 0;
const SECOND_TAB_INDEX = 1;
const TEST_CHAT_MESSAGES = [
    { id: '1', content: 'Test message 1', senderId: 'user1', senderName: 'User 1', timestamp: new Date(), isSystemMessage: false },
    { id: '2', content: 'Test message 2', senderId: 'user2', senderName: 'User 2', timestamp: new Date(), isSystemMessage: false },
];

const TEST_JOURNAL_ENTRIES: JournalEntry[] = [
    { type: 'GAME_CREATED' as any, message: 'Journal entry 1', timestamp: new Date() },
    { type: 'GAME_CREATED' as any, message: 'Journal entry 2', timestamp: new Date() },
];

fdescribe('GameCommunicationComponent', () => {
    let component: GameCommunicationComponent;
    let fixture: ComponentFixture<GameCommunicationComponent>;
    let chatServiceMock: jasmine.SpyObj<ChatRoomService>;
    let journalServiceMock: jasmine.SpyObj<GameJournalService>;
    let mockJournalSubject: Subject<JournalEntry[]>;

    beforeEach(async () => {
        // Create mock for chat service with messages signal
        chatServiceMock = jasmine.createSpyObj('ChatRoomService', [], {
            messages: jasmine.createSpy('messages').and.returnValue(TEST_CHAT_MESSAGES),
        });

        // Create mock for journal service with getEntries method
        mockJournalSubject = new Subject<JournalEntry[]>();
        journalServiceMock = jasmine.createSpyObj('GameJournalService', ['getEntries']);
        journalServiceMock.getEntries.and.returnValue(mockJournalSubject.asObservable());

        await TestBed.configureTestingModule({
            imports: [GameCommunicationComponent, CommonModule],
            providers: [
                { provide: ChatRoomService, useValue: chatServiceMock },
                { provide: GameJournalService, useValue: journalServiceMock },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(GameCommunicationComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should initialize with Chat tab active', () => {
        expect(component.activeTab()).toBe(CommunicationTab.Chat);
    });

    it('should have zero unread messages initially', () => {
        expect(component.unreadChatMessages()).toBe(ZERO_UNREAD);
        expect(component.unreadJournalEntries()).toBe(ZERO_UNREAD);
    });

    it('should correctly identify active tab', () => {
        expect(component.isActiveTab(CommunicationTab.Chat)).toBeTrue();
        expect(component.isActiveTab(CommunicationTab.Journal)).toBeFalse();
    });

    it('should switch to Journal tab when setActiveTab is called', () => {
        component.setActiveTab(CommunicationTab.Journal);
        expect(component.activeTab()).toBe(CommunicationTab.Journal);
        expect(component.isActiveTab(CommunicationTab.Journal)).toBeTrue();
        expect(component.isActiveTab(CommunicationTab.Chat)).toBeFalse();
    });

    it('should reset unread chat messages when switching to Chat tab', () => {
        // Set some unread messages first
        (component as any).unreadChatMessages.set(TEST_UNREAD_MESSAGES);

        // Switch to Chat tab
        component.setActiveTab(CommunicationTab.Chat);

        // Verify unread count is reset
        expect(component.unreadChatMessages()).toBe(ZERO_UNREAD);
    });

    it('should reset unread journal entries when switching to Journal tab', () => {
        // Set some unread entries first
        (component as any).unreadJournalEntries.set(TEST_UNREAD_ENTRIES);

        // Switch to Journal tab
        component.setActiveTab(CommunicationTab.Journal);

        // Verify unread count is reset
        expect(component.unreadJournalEntries()).toBe(ZERO_UNREAD);
    });

    it('should update unread chat message count when new messages arrive and chat tab is not active', fakeAsync(() => {
        // Switch to Journal tab so chat messages are counted as unread
        component.setActiveTab(CommunicationTab.Journal);
        expect(component.unreadChatMessages()).toBe(ZERO_UNREAD);

        // Update the mock chat messages with more messages
        const updatedMessages = [
            ...TEST_CHAT_MESSAGES,
            { id: '3', content: 'New message', senderId: 'user3', senderName: 'User 3', timestamp: new Date(), isSystemMessage: false },
        ];

        (chatServiceMock.messages as jasmine.Spy).and.returnValue(updatedMessages);

        // Trigger the effect by running it manually since we're in a test
        (component as any).chatEffectRef.run();
        tick();

        // Should have 1 unread message
        expect(component.unreadChatMessages()).toBe(1);
    }));

    it('should update unread journal entries when new entries arrive and journal tab is not active', fakeAsync(() => {
        // Ensure we're on Chat tab to count journal entries as unread
        component.setActiveTab(CommunicationTab.Chat);
        expect(component.unreadJournalEntries()).toBe(ZERO_UNREAD);

        // Emit new journal entries
        mockJournalSubject.next(TEST_JOURNAL_ENTRIES);
        tick();

        // Should have entries.length unread entries
        expect(component.unreadJournalEntries()).toBe(TEST_JOURNAL_ENTRIES.length);
    }));

    it('should not increment unread chat messages when on Chat tab', fakeAsync(() => {
        // Make sure we're on Chat tab
        component.setActiveTab(CommunicationTab.Chat);

        // Update the mock chat messages with more messages
        const updatedMessages = [
            ...TEST_CHAT_MESSAGES,
            { id: '3', content: 'New message', senderId: 'user3', senderName: 'User 3', timestamp: new Date(), isSystemMessage: false },
        ];

        (chatServiceMock.messages as jasmine.Spy).and.returnValue(updatedMessages);

        // Trigger the effect
        (component as any).chatEffectRef.run();
        tick();

        // Should still have 0 unread messages since we're on Chat tab
        expect(component.unreadChatMessages()).toBe(ZERO_UNREAD);
    }));

    it('should not increment unread journal entries when on Journal tab', fakeAsync(() => {
        // Switch to Journal tab
        component.setActiveTab(CommunicationTab.Journal);

        // Emit new journal entries
        mockJournalSubject.next(TEST_JOURNAL_ENTRIES);
        tick();

        // Should have 0 unread entries since we're on Journal tab
        expect(component.unreadJournalEntries()).toBe(ZERO_UNREAD);
    }));

    it('should render tabs with correct labels', () => {
        const tabs = fixture.debugElement.queryAll(By.css('.tab'));
        expect(tabs.length).toBe(TAB_COUNT);

        const chatTab = tabs[FIRST_TAB_INDEX].nativeElement;
        const journalTab = tabs[SECOND_TAB_INDEX].nativeElement;

        expect(chatTab.textContent).toContain('Chat');
        expect(journalTab.textContent).toContain('Journal');
    });

    it('should show unread indicator when there are unread messages', () => {
        // Set unread count
        (component as any).unreadChatMessages.set(TEST_UNREAD_ENTRIES);
        fixture.detectChanges();

        const chatTab = fixture.debugElement.queryAll(By.css('.tab'))[FIRST_TAB_INDEX];
        const unreadIndicator = chatTab.query(By.css('.unread-indicator'));

        expect(unreadIndicator).toBeTruthy();
        expect(unreadIndicator.nativeElement.textContent).toContain(TEST_UNREAD_ENTRIES.toString());
    });

    it('should not show unread indicator when there are no unread messages', () => {
        const chatTab = fixture.debugElement.queryAll(By.css('.tab'))[FIRST_TAB_INDEX];
        const unreadIndicator = chatTab.query(By.css('.unread-indicator'));

        expect(unreadIndicator).toBeFalsy();
    });

    it('should show chat component when chat tab is active', () => {
        component.setActiveTab(CommunicationTab.Chat);
        fixture.detectChanges();

        const chatComponent = fixture.debugElement.query(By.css('app-chat-room'));
        const journalComponent = fixture.debugElement.query(By.css('app-game-journal'));

        expect(chatComponent).toBeTruthy();
        expect(journalComponent).toBeFalsy();
    });

    it('should show journal component when journal tab is active', () => {
        component.setActiveTab(CommunicationTab.Journal);
        fixture.detectChanges();

        const chatComponent = fixture.debugElement.query(By.css('app-chat-room'));
        const journalComponent = fixture.debugElement.query(By.css('app-game-journal'));

        expect(chatComponent).toBeFalsy();
        expect(journalComponent).toBeTruthy();
    });

    it('should scroll to bottom when switching tabs', fakeAsync(() => {
        // Mock chat and journal components
        const mockChatComponent = jasmine.createSpyObj('ChatRoomComponent', ['scrollToBottom']);
        const mockJournalComponent = jasmine.createSpyObj('GameJournalComponent', ['scrollToBottom']);

        // Set the mocked components
        (component as any).chatComponent = mockChatComponent;
        (component as any).journalComponent = mockJournalComponent;

        // Switch to Chat tab
        component.setActiveTab(CommunicationTab.Chat);
        tick(TIMEOUT_TICK);

        // Should call scrollToBottom on chat component
        expect(mockChatComponent.scrollToBottom).toHaveBeenCalled();

        // Switch to Journal tab
        component.setActiveTab(CommunicationTab.Journal);
        tick(TIMEOUT_TICK);

        // Should call scrollToBottom on journal component
        expect(mockJournalComponent.scrollToBottom).toHaveBeenCalled();
    }));

    it('should highlight active tab with active class', () => {
        // Make sure Chat tab is active
        component.setActiveTab(CommunicationTab.Chat);
        fixture.detectChanges();

        const tabs = fixture.debugElement.queryAll(By.css('.tab'));

        expect(tabs[FIRST_TAB_INDEX].nativeElement.classList.contains('active')).toBeTrue();
        expect(tabs[SECOND_TAB_INDEX].nativeElement.classList.contains('active')).toBeFalse();

        // Switch to Journal tab
        component.setActiveTab(CommunicationTab.Journal);
        fixture.detectChanges();

        expect(tabs[FIRST_TAB_INDEX].nativeElement.classList.contains('active')).toBeFalse();
        expect(tabs[SECOND_TAB_INDEX].nativeElement.classList.contains('active')).toBeTrue();
    });

    it('should handle tab click to switch tabs', () => {
        spyOn(component, 'setActiveTab');

        const tabs = fixture.debugElement.queryAll(By.css('.tab'));
        const journalTab = tabs[SECOND_TAB_INDEX].nativeElement;

        journalTab.click();

        expect(component.setActiveTab).toHaveBeenCalledWith(CommunicationTab.Journal);
    });

    it('should clean up subscription on destroy', () => {
        const destroySpy = spyOn((component as any).destroy$, 'complete');

        fixture.destroy();

        expect(destroySpy).toHaveBeenCalled();
    });
});
*/

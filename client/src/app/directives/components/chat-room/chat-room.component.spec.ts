import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MOCK_CHAT_MESSAGES } from '@app/constants/chat.constants';
import { ChatRoomComponent } from './chat-room.component';

// Constants for test dates
const YEAR = 2023;
const MONTH = 5; // June (0-indexed)
const DAY = 15;
const HOUR_AFTERNOON = 14;
const MINUTES_HALF = 30;
const HOUR_MORNING = 9;
const MINUTES_FIVE = 5;

describe('ChatRoomComponent', () => {
    let component: ChatRoomComponent;
    let fixture: ComponentFixture<ChatRoomComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [ChatRoomComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(ChatRoomComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should have messages initialized from constants', () => {
        expect(component.messages).toEqual(MOCK_CHAT_MESSAGES);
    });

    it('should format time correctly', () => {
        // Test with a specific time
        const testDate = new Date(YEAR, MONTH, DAY, HOUR_AFTERNOON, MINUTES_HALF);
        const formattedTime = component.formattedTime(testDate);

        // Expected format is HH:MM in 24-hour format (fr-FR locale)
        expect(formattedTime).toBe('14:30');
    });

    it('should format time with leading zeros', () => {
        // Test with a time that needs leading zeros
        const testDate = new Date(YEAR, MONTH, DAY, HOUR_MORNING, MINUTES_FIVE);
        const formattedTime = component.formattedTime(testDate);

        // Expected format is HH:MM in 24-hour format with leading zeros
        expect(formattedTime).toBe('09:05');
    });
});

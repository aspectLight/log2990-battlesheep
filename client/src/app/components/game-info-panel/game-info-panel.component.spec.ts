// import { signal } from '@angular/core';
// import { ComponentFixture, TestBed } from '@angular/core/testing';
// import { By } from '@angular/platform-browser';
// import { GameStateService } from '@app/services/game-state.service';
// import { GameSize } from '@common/enums/game-size.enum';
// import { GameInfoPanelComponent } from './game-info-panel.component';

// describe('GameInfoPanelComponent', () => {
//     let component: GameInfoPanelComponent;
//     let fixture: ComponentFixture<GameInfoPanelComponent>;
//     let gameStateServiceMock: jasmine.SpyObj<GameStateService>;
//     // Create writable signal references for testing
//     let currentPlayerIdSignal: ReturnType<typeof signal<string | undefined>>;
//     let playerCountSignal: ReturnType<typeof signal<number>>;
//     let currentPlayerNameSignal: ReturnType<typeof signal<string>>;
//     let gameSizeSignal: ReturnType<typeof signal<GameSize | undefined>>;

//     const TEST_PLAYER_COUNT = 3;
//     const UPDATED_PLAYER_COUNT = 2;
//     const FINAL_PLAYER_COUNT = 4;

//     beforeEach(() => {
//         // Create signal spies that properly support set method
//         currentPlayerIdSignal = signal<string | undefined>(undefined);
//         playerCountSignal = signal<number>(0);
//         currentPlayerNameSignal = signal<string>('—');
//         gameSizeSignal = signal<GameSize | undefined>(undefined);

//         gameStateServiceMock = jasmine.createSpyObj('GameStateService', [], {
//             currentPlayerId: currentPlayerIdSignal,
//             playerCount: playerCountSignal,
//             currentPlayerName: currentPlayerNameSignal,
//             gameSize: gameSizeSignal,
//         });

//         TestBed.configureTestingModule({
//             imports: [GameInfoPanelComponent],
//             providers: [{ provide: GameStateService, useValue: gameStateServiceMock }],
//         });

//         fixture = TestBed.createComponent(GameInfoPanelComponent);
//         component = fixture.componentInstance;
//         fixture.detectChanges();
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     it('should display "Aucune information de partie disponible" when hasGameInfo is false', () => {
//         // Default state is no game info
//         const infoContent = fixture.debugElement.query(By.css('.info-content'));
//         expect(infoContent).toBeTruthy();
//         expect(infoContent.nativeElement.textContent).toContain('Aucune information de partie disponible');
//         expect(fixture.debugElement.query(By.css('.info-list'))).toBeFalsy();
//     });

//     it('should display game information when hasGameInfo is true', () => {
//         // Set currentPlayerId to simulate game info being available
//         currentPlayerIdSignal.set('player1');
//         fixture.detectChanges();

//         const infoList = fixture.debugElement.query(By.css('.info-list'));
//         expect(infoList).toBeTruthy();
//         expect(fixture.debugElement.query(By.css('.info-content'))).toBeFalsy();
//     });

//     it('should display correct game size', () => {
//         currentPlayerIdSignal.set('player1');
//         fixture.detectChanges();

//         const gameSizeElement = fixture.debugElement.query(By.css('.info-item:nth-child(1) .value'));
//         expect(gameSizeElement.nativeElement.textContent.trim()).toBe('—');
//     });

//     it('should display correct player count', () => {
//         currentPlayerIdSignal.set('player1');
//         playerCountSignal.set(TEST_PLAYER_COUNT);
//         fixture.detectChanges();

//         const playerCountElement = fixture.debugElement.query(By.css('.info-item:nth-child(2) .value'));
//         expect(playerCountElement.nativeElement.textContent.trim()).toBe(TEST_PLAYER_COUNT.toString());
//     });

//     it('should display correct current player name', () => {
//         currentPlayerIdSignal.set('player1');
//         currentPlayerNameSignal.set('Player One');
//         fixture.detectChanges();

//         const currentPlayerElement = fixture.debugElement.query(By.css('.info-item:nth-child(3) .value'));
//         expect(currentPlayerElement.nativeElement.textContent.trim()).toBe('Player One');
//     });

//     it('should update display when game state changes', () => {
//         // Initial state - no game info
//         expect(fixture.debugElement.query(By.css('.info-content'))).toBeTruthy();

//         // Update to have game info
//         currentPlayerIdSignal.set('player1');
//         playerCountSignal.set(UPDATED_PLAYER_COUNT);
//         currentPlayerNameSignal.set('Player One');
//         fixture.detectChanges();

//         // Should now show game info
//         expect(fixture.debugElement.query(By.css('.info-list'))).toBeTruthy();
//         expect(fixture.debugElement.query(By.css('.info-item:nth-child(2) .value')).nativeElement.textContent.trim()).toBe(
//             UPDATED_PLAYER_COUNT.toString(),
//         );
//         expect(fixture.debugElement.query(By.css('.info-item:nth-child(3) .value')).nativeElement.textContent.trim()).toBe('Player One');

//         // Update values
//         playerCountSignal.set(FINAL_PLAYER_COUNT);
//         currentPlayerNameSignal.set('Player Two');
//         fixture.detectChanges();

//         // Should reflect updated values
//         expect(fixture.debugElement.query(By.css('.info-item:nth-child(2) .value')).nativeElement.textContent.trim()).toBe(
//             FINAL_PLAYER_COUNT.toString(),
//         );
//         expect(fixture.debugElement.query(By.css('.info-item:nth-child(3) .value')).nativeElement.textContent.trim()).toBe('Player Two');
//     });
// });

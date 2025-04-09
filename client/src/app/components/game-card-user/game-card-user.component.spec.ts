// import { Component } from '@angular/core';
// import { ComponentFixture, TestBed } from '@angular/core/testing';
// import { By } from '@angular/platform-browser';
// import { GAME_CARD_ERROR_MESSAGES } from '@app/constants/game-state.constants';
// import { GameError } from '@app/enums/game.enum';
// import { GameDisplay } from '@app/interfaces/game.interface';
// import { GameMode } from '@common/enums/game-mode.enum';
// import { GameSize } from '@common/enums/game-size.enum';
// import { GameCardUserComponent } from './game-card-user.component';

// @Component({
//     template: ' <app-game-card-user [gameDisplay]="gameDisplay" [error]="error" (createSession)="onCreateSession($event)"></app-game-card-user> ',
//     imports: [GameCardUserComponent],
//     standalone: true,
// })
// class TestHostComponent {
//     gameDisplay: GameDisplay = {
//         id: 'test-id',
//         name: 'Test Game',
//         mode: GameMode.Classic,
//         size: GameSize.Small,
//         description: 'Test description',
//         mapImageUrl: 'test-url',
//         lastModified: new Date('2023-01-01'),
//         visibility: true,
//     };
//     error: GameError | undefined;

//     // eslint-disable-next-line @typescript-eslint/no-empty-function, no-unused-vars
//     onCreateSession(gameId: string): void {}
// }

// describe('GameCardUserComponent', () => {
//     let hostComponent: TestHostComponent;
//     let component: GameCardUserComponent;
//     let fixture: ComponentFixture<TestHostComponent>;
//     let createSessionSpy: jasmine.Spy;

//     beforeEach(async () => {
//         await TestBed.configureTestingModule({
//             imports: [TestHostComponent],
//         }).compileComponents();

//         fixture = TestBed.createComponent(TestHostComponent);
//         hostComponent = fixture.componentInstance;
//         component = fixture.debugElement.children[0].componentInstance;

//         // Set up spy on the host component method
//         createSessionSpy = spyOn(hostComponent, 'onCreateSession');

//         fixture.detectChanges();
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     it('should receive gameDisplay input', () => {
//         expect(component.gameDisplay()).toEqual(hostComponent.gameDisplay);
//     });

//     it('should receive error input with default value', () => {
//         expect(component.error()).toBeUndefined();
//     });

//     it('should compute errorMessage based on error', () => {
//         expect(component.errorMessage()).toBeUndefined();

//         hostComponent.error = GameError.Error;
//         fixture.detectChanges();

//         expect(component.errorMessage()).toBe(GAME_CARD_ERROR_MESSAGES.user[GameError.Error]);
//     });

//     it('should compute isButtonDisabled based on error', () => {
//         expect(component.isButtonDisabled()).toBeFalse();

//         hostComponent.error = GameError.Error;
//         fixture.detectChanges();

//         expect(component.isButtonDisabled()).toBeTrue();
//     });

//     it('should emit createSession event when onCreateSession is called', () => {
//         component.onCreateSession();

//         expect(createSessionSpy).toHaveBeenCalledWith(hostComponent.gameDisplay.id);
//     });

//     // Template rendering tests
//     it('should render the game card component', () => {
//         const gameCard = fixture.debugElement.query(By.css('app-game-card'));
//         expect(gameCard).toBeTruthy();
//     });

//     it('should pass gameDisplay to the game card component', () => {
//         const gameCard = fixture.debugElement.query(By.css('app-game-card'));
//         expect(gameCard.componentInstance.gameDisplay()).toEqual(hostComponent.gameDisplay);
//     });

//     it('should render create session button', () => {
//         const button = fixture.debugElement.query(By.css('.create-session-button'));
//         expect(button).toBeTruthy();
//     });

//     it('should trigger onCreateSession when button is clicked', () => {
//         const button = fixture.debugElement.query(By.css('.create-session-button'));
//         button.nativeElement.click();

//         expect(createSessionSpy).toHaveBeenCalledWith(hostComponent.gameDisplay.id);
//     });

//     it('should disable button when error is present', () => {
//         hostComponent.error = GameError.Error;
//         fixture.detectChanges();

//         const button = fixture.debugElement.query(By.css('.create-session-button'));
//         expect(button.nativeElement.disabled).toBeTrue();
//     });

//     it('should display error message when error is present', () => {
//         hostComponent.error = GameError.Error;
//         fixture.detectChanges();

//         const errorMessage = fixture.debugElement.query(By.css('app-error-message'));
//         expect(errorMessage).toBeTruthy();
//     });

//     it('should not display error message when no error is present', () => {
//         const errorMessage = fixture.debugElement.query(By.css('app-error-message'));
//         expect(errorMessage).toBeFalsy();
//     });
// });

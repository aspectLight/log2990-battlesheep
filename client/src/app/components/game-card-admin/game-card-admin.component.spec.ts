// import { provideHttpClientTesting } from '@angular/common/http/testing';
// import { Component } from '@angular/core';
// import { ComponentFixture, TestBed } from '@angular/core/testing';
// import { MatIconModule } from '@angular/material/icon';
// import { By } from '@angular/platform-browser';
// import { GAME_CARD_ERROR_MESSAGES } from '@app/constants/game-state.constants';
// import { VISIBILITY_ICON } from '@app/constants/images.constants';
// import { GameError } from '@app/enums/game.enum';
// import { GameDisplay, GameVisibilityAction } from '@app/interfaces/game.interface';
// import { GameMode } from '@common/enums/game-mode.enum';
// import { GameSize } from '@common/enums/game-size.enum';
// import { GameCardAdminComponent } from './game-card-admin.component';

// // Constants
// const BUTTON_COUNT = 3;

// @Component({
//     template: `
//         <app-game-card-admin
//             [gameDisplay]="gameDisplay"
//             [error]="error"
//             (delete)="onDelete($event)"
//             (edit)="onEdit($event)"
//             (toggleVisibility)="onToggleVisibility($event)"
//         ></app-game-card-admin>
//     `,
//     imports: [GameCardAdminComponent],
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
//     onDelete(gameId: string): void {}
//     // eslint-disable-next-line @typescript-eslint/no-empty-function, no-unused-vars
//     onEdit(gameId: string): void {}
//     // eslint-disable-next-line @typescript-eslint/no-empty-function, no-unused-vars
//     onToggleVisibility(action: GameVisibilityAction): void {}
// }

// describe('GameCardAdminComponent', () => {
//     let hostComponent: TestHostComponent;
//     let component: GameCardAdminComponent;
//     let fixture: ComponentFixture<TestHostComponent>;
//     let deleteSpy: jasmine.Spy;
//     let editSpy: jasmine.Spy;
//     let toggleVisibilitySpy: jasmine.Spy;

//     beforeEach(async () => {
//         await TestBed.configureTestingModule({
//             imports: [TestHostComponent, MatIconModule],
//             providers: [provideHttpClientTesting()],
//         }).compileComponents();

//         fixture = TestBed.createComponent(TestHostComponent);
//         hostComponent = fixture.componentInstance;
//         component = fixture.debugElement.children[0].componentInstance;

//         // Set up spies on the host component methods
//         deleteSpy = spyOn(hostComponent, 'onDelete');
//         editSpy = spyOn(hostComponent, 'onEdit');
//         toggleVisibilitySpy = spyOn(hostComponent, 'onToggleVisibility');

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

//     it('should compute isButtonsDisabled based on error', () => {
//         expect(component.isButtonsDisabled()).toBeFalse();

//         hostComponent.error = GameError.Error;
//         fixture.detectChanges();

//         expect(component.isButtonsDisabled()).toBeTrue();
//     });

//     it('should compute isVisible based on gameDisplay visibility', () => {
//         expect(component.isVisible()).toBeTrue();

//         hostComponent.gameDisplay = {
//             ...hostComponent.gameDisplay,
//             visibility: false,
//         };
//         fixture.detectChanges();

//         expect(component.isVisible()).toBeFalse();
//     });

//     it('should compute visibilityIcon based on isVisible', () => {
//         expect(component.visibilityIcon()).toBe(VISIBILITY_ICON.visible);

//         hostComponent.gameDisplay = {
//             ...hostComponent.gameDisplay,
//             visibility: false,
//         };
//         fixture.detectChanges();

//         expect(component.visibilityIcon()).toBe(VISIBILITY_ICON.hidden);
//     });

//     it('should compute errorMessage based on error', () => {
//         expect(component.errorMessage()).toBeUndefined();

//         hostComponent.error = GameError.Error;
//         fixture.detectChanges();

//         expect(component.errorMessage()).toBe(GAME_CARD_ERROR_MESSAGES.admin[GameError.Error]);
//     });

//     it('should emit delete event when onDeleteGame is called', () => {
//         component.onDeleteGame();

//         expect(deleteSpy).toHaveBeenCalledWith(hostComponent.gameDisplay.id);
//     });

//     it('should emit edit event when onEditGame is called', () => {
//         component.onEditGame();

//         expect(editSpy).toHaveBeenCalledWith(hostComponent.gameDisplay.id);
//     });

//     it('should emit toggleVisibility event when onToggleVisibility is called', () => {
//         component.onToggleVisibility();

//         expect(toggleVisibilitySpy).toHaveBeenCalledWith({
//             gameId: hostComponent.gameDisplay.id,
//             currentVisibility: hostComponent.gameDisplay.visibility,
//         });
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

//     it('should render action buttons', () => {
//         const actionButtons = fixture.debugElement.queryAll(By.css('.action-button'));
//         expect(actionButtons.length).toBe(BUTTON_COUNT);
//     });

//     it('should render edit button with correct icon', () => {
//         const editButton = fixture.debugElement.queryAll(By.css('.action-button'))[0];
//         const icon = editButton.query(By.css('mat-icon'));
//         expect(icon.nativeElement.textContent).toBe('edit');
//     });

//     it('should render visibility button with correct icon', () => {
//         const visibilityButton = fixture.debugElement.queryAll(By.css('.action-button'))[1];
//         const icon = visibilityButton.query(By.css('mat-icon'));
//         expect(icon.nativeElement.textContent).toBe(VISIBILITY_ICON.visible);
//     });

//     it('should render delete button with correct icon', () => {
//         const deleteButton = fixture.debugElement.queryAll(By.css('.action-button'))[2];
//         const icon = deleteButton.query(By.css('mat-icon'));
//         expect(icon.nativeElement.textContent).toBe('delete');
//     });

//     it('should trigger onEditGame when edit button is clicked', () => {
//         const editButton = fixture.debugElement.queryAll(By.css('.action-button'))[0];
//         editButton.nativeElement.click();

//         expect(editSpy).toHaveBeenCalledWith(hostComponent.gameDisplay.id);
//     });

//     it('should trigger onToggleVisibility when visibility button is clicked', () => {
//         const visibilityButton = fixture.debugElement.queryAll(By.css('.action-button'))[1];
//         visibilityButton.nativeElement.click();

//         expect(toggleVisibilitySpy).toHaveBeenCalledWith({
//             gameId: hostComponent.gameDisplay.id,
//             currentVisibility: hostComponent.gameDisplay.visibility,
//         });
//     });

//     it('should trigger onDeleteGame when delete button is clicked', () => {
//         const deleteButton = fixture.debugElement.queryAll(By.css('.action-button'))[2];
//         deleteButton.nativeElement.click();

//         expect(deleteSpy).toHaveBeenCalledWith(hostComponent.gameDisplay.id);
//     });

//     it('should disable buttons when error is present', () => {
//         hostComponent.error = GameError.Error;
//         fixture.detectChanges();

//         const actionButtons = fixture.debugElement.queryAll(By.css('.action-button'));
//         actionButtons.forEach((button) => {
//             expect(button.nativeElement.disabled).toBeTrue();
//         });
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

//     it('should update visibility icon when visibility changes', () => {
//         hostComponent.gameDisplay = {
//             ...hostComponent.gameDisplay,
//             visibility: false,
//         };
//         fixture.detectChanges();

//         const visibilityButton = fixture.debugElement.queryAll(By.css('.action-button'))[1];
//         const icon = visibilityButton.query(By.css('mat-icon'));
//         expect(icon.nativeElement.textContent).toBe(VISIBILITY_ICON.hidden);
//     });
// });

// import { computed, signal } from '@angular/core';
// import { ComponentFixture, TestBed } from '@angular/core/testing';
// import { GameplayAction } from '@app/interfaces/gameplay-action.interface';
// import { GameplayActionService } from '@app/services/gameplay-action/gameplay-action.service';
// import { GameplayActionType } from '@common/dtos/gameplay-action.dto';
// import { GameplayActionsComponent } from './gameplay-actions.component';

// describe('GameplayActionsComponent', () => {
//     let component: GameplayActionsComponent;
//     let fixture: ComponentFixture<GameplayActionsComponent>;
//     let mockGameplayActionService: jasmine.SpyObj<GameplayActionService>;

//     const mockActions: GameplayAction[] = [
//         {
//             type: GameplayActionType.AttackPlayer,
//             targetPosition: { row: 1, col: 2 },
//         },
//         {
//             type: GameplayActionType.ToggleDoor,
//             targetPosition: { row: 3, col: 4 },
//         },
//     ];

//     beforeEach(async () => {
//         mockGameplayActionService = jasmine.createSpyObj('GameplayActionService', ['performAction'], {
//             availableActions: signal(mockActions),
//             actionInProgress: signal(false),
//             hasAvailableActions: computed(() => mockActions.length > 0),
//         });

//         await TestBed.configureTestingModule({
//             imports: [GameplayActionsComponent],
//             providers: [{ provide: GameplayActionService, useValue: mockGameplayActionService }],
//         }).compileComponents();

//         fixture = TestBed.createComponent(GameplayActionsComponent);
//         component = fixture.componentInstance;
//         fixture.detectChanges();
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     it('should call performAction with correct parameters when onActionClick is called', () => {
//         // Arrange
//         const mockAction = mockActions[0];
//         const mockParams = { type: mockAction.type, targetPosition: mockAction.targetPosition };

//         // Act
//         component.onActionClick(mockAction);

//         // Assert
//         expect(mockGameplayActionService.performAction).toHaveBeenCalledWith(mockParams);
//     });

//     it('should correctly filter attack actions', () => {
//         // Arrange
//         const expectedAttackActions = [mockActions[0]];

//         // Act
//         const result = component.attackActions();

//         // Assert
//         expect(result).toEqual(expectedAttackActions);
//     });

//     it('should correctly filter door actions', () => {
//         // Arrange
//         const expectedDoorActions = [mockActions[1]];

//         // Act
//         const result = component.doorActions();

//         // Assert
//         expect(result).toEqual(expectedDoorActions);
//     });

//     it('should return correct icon for action type', () => {
//         // Arrange
//         const attackAction = mockActions[0];
//         const doorAction = mockActions[1];
//         const expectedAttackIcon = 'sword-icon';
//         const expectedDoorIcon = 'door-open-icon';

//         // Act
//         const attackIcon = component.getActionIcon(attackAction);
//         const doorIcon = component.getActionIcon(doorAction);

//         // Assert
//         expect(attackIcon).toBe(expectedAttackIcon);
//         expect(doorIcon).toBe(expectedDoorIcon);
//     });

//     it('should return default icon when action type has no mapped icon', () => {
//         // Arrange
//         const actionWithNoIcon: GameplayAction = {
//             type: 'UNKNOWN_TYPE' as GameplayActionType,
//             targetPosition: { row: 5, col: 6 },
//         };

//         // Act
//         const result = component.getActionIcon(actionWithNoIcon);

//         // Assert
//         expect(result).toBe('default-icon');
//     });
// });

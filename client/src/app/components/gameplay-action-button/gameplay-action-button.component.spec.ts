import { CommonModule } from '@angular/common';
import { provideZoneChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatIconModule } from '@angular/material/icon';
import { By } from '@angular/platform-browser';
import { ACTION_MATERIAL_ICONS } from '@app/constants/gameplay-action-icons.constants';
import { DISABLED_TOOLTIPS } from '@app/constants/gameplay-action-tooltips.constants';
import { ACTION_LABELS, DOOR_ACTION_LABELS, DOOR_STATE_ICONS } from '@app/constants/gameplay-actions.constants';
import { DisabledReason } from '@app/enums/gameplay.enum';
import { GameplayAction } from '@app/interfaces/action/gameplay-action.interface';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { EdgeHighlightRendererService } from '@app/services/edge-highlight-renderer/edge-highlight-renderer.service';
import { GameplayActionType } from '@common/dtos/gameplay-action.dto';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { GameplayActionButtonComponent } from './gameplay-action-button.component';

/* eslint-disable max-lines */
fdescribe('GameplayActionButtonComponent', () => {
    let component: GameplayActionButtonComponent;
    let fixture: ComponentFixture<GameplayActionButtonComponent>;
    let boardServiceSpy: jasmine.SpyObj<BoardStateService>;
    let edgeHighlightRendererSpy: jasmine.SpyObj<EdgeHighlightRendererService>;

    // Mock action data
    const mockAttackAction: GameplayAction = {
        type: GameplayActionType.AttackPlayer,
        targetPosition: { row: 1, col: 1 },
    };

    const mockDoorAction: GameplayAction = {
        type: GameplayActionType.ToggleDoor,
        targetPosition: { row: 2, col: 2 },
    };

    const mockOpenDoorTile = {
        type: TileType.Door,
        position: { row: 2, col: 2 },
        doorState: DoorState.Open,
    };

    const mockClosedDoorTile = {
        type: TileType.Door,
        position: { row: 2, col: 2 },
        doorState: DoorState.Closed,
    };

    beforeEach(async () => {
        // Create spy objects for dependencies
        boardServiceSpy = jasmine.createSpyObj('BoardStateService', ['getTileAt']);
        boardServiceSpy.getTileAt.and.returnValue(mockClosedDoorTile);

        edgeHighlightRendererSpy = jasmine.createSpyObj('EdgeHighlightRendererService', ['highlightPosition', 'clear']);

        await TestBed.configureTestingModule({
            imports: [CommonModule, MatIconModule, GameplayActionButtonComponent],
            providers: [
                provideZoneChangeDetection({ eventCoalescing: false }),
                { provide: BoardStateService, useValue: boardServiceSpy },
                { provide: EdgeHighlightRendererService, useValue: edgeHighlightRendererSpy },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(GameplayActionButtonComponent);
        component = fixture.componentInstance;

        // Set inputs using TestBed's setInput method
        fixture.componentRef.setInput('action', mockAttackAction);
        fixture.componentRef.setInput('disabled', false);
        fixture.componentRef.setInput('disabledReason', DisabledReason.None);

        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    describe('Input handling', () => {
        it('should accept required action input', () => {
            expect(component.action()).toEqual(mockAttackAction);
        });

        it('should accept disabled input with default value', () => {
            // Reset component
            fixture = TestBed.createComponent(GameplayActionButtonComponent);
            component = fixture.componentInstance;

            // Only set required input
            fixture.componentRef.setInput('action', mockAttackAction);
            fixture.detectChanges();

            expect(component.disabled()).toBeFalse();
        });

        it('should accept disabledReason input with default value', () => {
            // Reset component
            fixture = TestBed.createComponent(GameplayActionButtonComponent);
            component = fixture.componentInstance;

            // Only set required input
            fixture.componentRef.setInput('action', mockAttackAction);
            fixture.detectChanges();

            expect(component.disabledReason()).toBe(DisabledReason.None);
        });
    });

    describe('Output events', () => {
        it('should emit actionClick event when button is clicked and not disabled', () => {
            // Arrange
            const actionClickSpy = spyOn(component.actionClick, 'emit');
            fixture.componentRef.setInput('disabled', false);
            fixture.detectChanges();

            // Act
            const button = fixture.debugElement.query(By.css('button'));
            button.nativeElement.click();

            // Assert
            expect(actionClickSpy).toHaveBeenCalledWith(mockAttackAction);
        });

        it('should not emit actionClick event when button is clicked and disabled', () => {
            // Arrange
            const actionClickSpy = spyOn(component.actionClick, 'emit');
            fixture.componentRef.setInput('disabled', true);
            fixture.detectChanges();

            // Act
            const button = fixture.debugElement.query(By.css('button'));
            button.nativeElement.click();

            // Assert
            expect(actionClickSpy).not.toHaveBeenCalled();
        });

        it('should directly call onButtonClick method when disabled to cover line 82', () => {
            // Arrange
            const actionClickSpy = spyOn(component.actionClick, 'emit');
            fixture.componentRef.setInput('disabled', true);
            fixture.detectChanges();

            // Act - directly call the method
            component.onButtonClick();

            // Assert
            expect(actionClickSpy).not.toHaveBeenCalled();
        });
    });

    describe('Mouse events', () => {
        it('should call highlightPosition on mouseenter', () => {
            // Arrange
            edgeHighlightRendererSpy.highlightPosition.calls.reset();

            // Act - trigger on the host component element, not the button
            const hostElement = fixture.debugElement;
            hostElement.triggerEventHandler('mouseenter', null);

            // Assert
            expect(edgeHighlightRendererSpy.highlightPosition).toHaveBeenCalledWith(mockAttackAction.targetPosition);
        });

        it('should call clear on mouseleave', () => {
            // Arrange
            edgeHighlightRendererSpy.clear.calls.reset();

            // Act - trigger on the host component element, not the button
            const hostElement = fixture.debugElement;
            hostElement.triggerEventHandler('mouseleave', null);

            // Assert
            expect(edgeHighlightRendererSpy.clear).toHaveBeenCalled();
        });
    });

    describe('Lifecycle methods', () => {
        it('should clear highlights on destroy', () => {
            // Arrange
            edgeHighlightRendererSpy.clear.calls.reset();

            // Act
            fixture.destroy();

            // Assert
            expect(edgeHighlightRendererSpy.clear).toHaveBeenCalled();
        });
    });

    describe('Helper methods', () => {
        it('should return correct action icon for attack action', () => {
            // Arrange
            fixture.componentRef.setInput('action', mockAttackAction);
            fixture.detectChanges();

            // Act
            const icon = component.getActionIcon();

            // Assert
            expect(icon).toBe(ACTION_MATERIAL_ICONS[GameplayActionType.AttackPlayer]);
        });

        it('should return correct action icon for open door', () => {
            // Arrange
            fixture.componentRef.setInput('action', mockDoorAction);
            boardServiceSpy.getTileAt.and.returnValue(mockOpenDoorTile);
            fixture.detectChanges();

            // Act
            const icon = component.getActionIcon();

            // Assert
            expect(icon).toBe(DOOR_STATE_ICONS[DoorState.Open]);
        });

        it('should return correct action icon for closed door', () => {
            // Arrange
            fixture.componentRef.setInput('action', mockDoorAction);
            boardServiceSpy.getTileAt.and.returnValue(mockClosedDoorTile);
            fixture.detectChanges();

            // Act
            const icon = component.getActionIcon();

            // Assert
            expect(icon).toBe(DOOR_STATE_ICONS[DoorState.Closed]);
        });

        it('should return correct action label for attack action', () => {
            // Arrange
            fixture.componentRef.setInput('action', mockAttackAction);
            fixture.detectChanges();

            // Act
            const label = component.getActionLabel();

            // Assert
            expect(label).toBe(ACTION_LABELS[GameplayActionType.AttackPlayer]);
        });

        it('should return correct action label for open door (close action)', () => {
            // Arrange
            fixture.componentRef.setInput('action', mockDoorAction);
            boardServiceSpy.getTileAt.and.returnValue(mockOpenDoorTile);
            fixture.detectChanges();

            // Act
            const label = component.getActionLabel();

            // Assert
            expect(label).toBe(DOOR_ACTION_LABELS.close);
        });

        it('should return correct action label for closed door (open action)', () => {
            // Arrange
            fixture.componentRef.setInput('action', mockDoorAction);
            boardServiceSpy.getTileAt.and.returnValue(mockClosedDoorTile);
            fixture.detectChanges();

            // Act
            const label = component.getActionLabel();

            // Assert
            expect(label).toBe(DOOR_ACTION_LABELS.open);
        });

        it('should return correct disabled tooltip', () => {
            // Arrange
            fixture.componentRef.setInput('disabledReason', DisabledReason.NoActionsRemaining);
            fixture.detectChanges();

            // Act
            const tooltip = component.getDisabledTooltip();

            // Assert
            expect(tooltip).toBe(DISABLED_TOOLTIPS[DisabledReason.NoActionsRemaining]);
        });
    });

    describe('Template rendering', () => {
        it('should add attack-action class for attack actions', () => {
            // Arrange
            fixture.componentRef.setInput('action', mockAttackAction);
            fixture.detectChanges();

            // Assert
            const button = fixture.debugElement.query(By.css('button'));
            expect(button.nativeElement.classList.contains('attack-action')).toBeTrue();
        });

        it('should add door-action class for door actions', () => {
            // Arrange
            fixture.componentRef.setInput('action', mockDoorAction);
            fixture.detectChanges();

            // Assert
            const button = fixture.debugElement.query(By.css('button'));
            expect(button.nativeElement.classList.contains('door-action')).toBeTrue();
        });

        it('should add disabled class when disabled', () => {
            // Arrange
            fixture.componentRef.setInput('disabled', true);
            fixture.detectChanges();

            // Assert
            const button = fixture.debugElement.query(By.css('button'));
            expect(button.nativeElement.classList.contains('disabled')).toBeTrue();
            expect(button.nativeElement.disabled).toBeTrue();
        });

        it('should add reason-specific classes based on disabled reason', () => {
            // Arrange
            fixture.componentRef.setInput('disabled', true);
            fixture.componentRef.setInput('disabledReason', DisabledReason.NotYourTurn);
            fixture.detectChanges();

            // Assert
            const button = fixture.debugElement.query(By.css('button'));
            expect(button.nativeElement.classList.contains('not-your-turn')).toBeTrue();
        });

        it('should display correct icon in template', () => {
            // Arrange
            fixture.componentRef.setInput('action', mockAttackAction);
            fixture.detectChanges();

            // Assert
            const icon = fixture.debugElement.query(By.css('.action-icon i'));
            expect(icon.nativeElement.textContent).toBe(ACTION_MATERIAL_ICONS[GameplayActionType.AttackPlayer]);
        });

        it('should display correct label in template', () => {
            // Arrange
            fixture.componentRef.setInput('action', mockAttackAction);
            fixture.detectChanges();

            // Assert
            const label = fixture.debugElement.query(By.css('.action-label'));
            expect(label.nativeElement.textContent).toBe(ACTION_LABELS[GameplayActionType.AttackPlayer]);
        });

        it('should set correct tooltip when disabled', () => {
            // Arrange
            fixture.componentRef.setInput('disabled', true);
            fixture.componentRef.setInput('disabledReason', DisabledReason.NotYourTurn);
            fixture.detectChanges();

            // Assert
            const button = fixture.debugElement.query(By.css('button'));
            expect(button.nativeElement.title).toBe(DISABLED_TOOLTIPS[DisabledReason.NotYourTurn]);
        });

        it('should set correct aria-label attribute', () => {
            // Arrange
            fixture.componentRef.setInput('action', mockAttackAction);
            fixture.detectChanges();

            // Assert
            const button = fixture.debugElement.query(By.css('button'));
            expect(button.nativeElement.getAttribute('aria-label')).toBe(ACTION_LABELS[GameplayActionType.AttackPlayer]);
        });
    });

    describe('Private methods', () => {
        it('should correctly determine if door is open', () => {
            // Setup: We need to test a private method
            boardServiceSpy.getTileAt.and.returnValue(mockOpenDoorTile);

            // Act and assert (need to access private method via any casting)
            expect((component as any).isDoorOpen()).toBeTrue();

            boardServiceSpy.getTileAt.and.returnValue(mockClosedDoorTile);
            expect((component as any).isDoorOpen()).toBeFalse();
        });

        it('should correctly get door state', () => {
            // Setup: We need to test a private method
            boardServiceSpy.getTileAt.and.returnValue(mockOpenDoorTile);

            // Act and assert (need to access private method via any casting)
            expect((component as any).getDoorState()).toBe(DoorState.Open);

            boardServiceSpy.getTileAt.and.returnValue(mockClosedDoorTile);
            expect((component as any).getDoorState()).toBe(DoorState.Closed);
        });
    });
});

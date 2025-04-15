import { computed, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActionPanelState, DisabledReason, PlayerMovementState } from '@app/enums/gameplay.enum';
import { GameplayAction } from '@app/interfaces/action/gameplay-action.interface';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { Player } from '@app/interfaces/player/player-state.interface';
import { BaseRenderer } from '@app/services/base-renderer/base-renderer.service';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { EdgeHighlightRendererService } from '@app/services/edge-highlight-renderer/edge-highlight-renderer.service';
import { GameCanvasControllerService } from '@app/services/game-canvas-controller/game-canvas-controller.service';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { GameplayActionService } from '@app/services/gameplay-action/gameplay-action.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { GameplayActionType } from '@common/dtos/gameplay-action.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { TileType } from '@common/enums/tile.enum';
import { GameplayActionsComponent } from './gameplay-actions.component';

const DEFAULT_TIMER_VALUE = 10;

fdescribe('GameplayActionsComponent', () => {
    let component: GameplayActionsComponent;
    let fixture: ComponentFixture<GameplayActionsComponent>;
    let mockGameplayActionService: jasmine.SpyObj<GameplayActionService>;
    let mockGameStateService: jasmine.SpyObj<GameStateService>;
    let mockCanvasControllerService: jasmine.SpyObj<GameCanvasControllerService>;
    let mockPlayerService: jasmine.SpyObj<GamePlayerService>;
    let mockSocketClientService: jasmine.SpyObj<SocketClientService>;
    let mockBoardStateService: jasmine.SpyObj<BoardStateService>;
    let mockBaseRenderer: jasmine.SpyObj<BaseRenderer>;
    let mockEdgeHighlightRenderer: jasmine.SpyObj<EdgeHighlightRendererService>;

    const mockActions: GameplayAction[] = [
        {
            type: GameplayActionType.AttackPlayer,
            targetPosition: { row: 1, col: 2 },
        },
        {
            type: GameplayActionType.ToggleDoor,
            targetPosition: { row: 3, col: 4 },
        },
    ];

    const mockPosition: Position = { row: 0, col: 0 };
    const mockAttributes: Record<Attribute, number> = {
        [Attribute.Health]: 100,
        [Attribute.Speed]: 10,
        [Attribute.Attack]: 20,
        [Attribute.Defense]: 15,
    };

    const mockPlayers: Player[] = [
        {
            id: 'player1',
            name: 'Test Player',
            avatar: Avatar.BlueWarrior,
            hasAbandoned: false,
            spawnPoint: mockPosition,
            attributeModifier: Attribute.Health,
            attributes: mockAttributes,
            maxAttributes: mockAttributes,
            combatsWon: 0,
            position: mockPosition,
            actionsPerRound: 3,
        },
    ];

    beforeEach(async () => {
        mockGameplayActionService = jasmine.createSpyObj('GameplayActionService', ['performAction'], {
            availableActions: signal(mockActions),
            actionInProgress: signal(false),
            hasAvailableActions: computed(() => mockActions.length > 0),
        });

        mockGameStateService = jasmine.createSpyObj('GameStateService', [], {
            isMyTurn: signal(true),
            timer: signal(DEFAULT_TIMER_VALUE),
        });

        mockCanvasControllerService = jasmine.createSpyObj('GameCanvasControllerService', [], {
            movementState: signal(PlayerMovementState.Idle),
        });

        mockPlayerService = jasmine.createSpyObj('GamePlayerService', ['getPlayers']);
        mockPlayerService.getPlayers.and.returnValue(mockPlayers);

        mockSocketClientService = jasmine.createSpyObj('SocketClientService', ['getSocketId']);
        mockSocketClientService.getSocketId.and.returnValue('player1');

        // Add mock for BoardStateService
        mockBoardStateService = jasmine.createSpyObj('BoardStateService', ['isInitialized', 'getTileAt']);
        mockBoardStateService.isInitialized.and.returnValue(true);
        mockBoardStateService.getTileAt.and.returnValue({
            type: TileType.Grass,
            position: { row: 0, col: 0 },
        });

        // Create BaseRenderer mock
        mockBaseRenderer = jasmine.createSpyObj('BaseRenderer', [
            'initializeCanvas',
            'clearCanvas',
            'validateInitialization',
            'validatePosition',
            'getContext',
            'destroy',
        ]);
        Object.defineProperty(mockBaseRenderer, 'cellSize', { value: 50 });

        // Mock context for BaseRenderer
        const mockContext = jasmine.createSpyObj('CanvasRenderingContext2D', ['beginPath', 'rect', 'stroke', 'clearRect']);
        mockBaseRenderer.getContext.and.returnValue(mockContext);

        // Mock EdgeHighlightRenderer
        mockEdgeHighlightRenderer = jasmine.createSpyObj('EdgeHighlightRendererService', [
            'initializeCanvas',
            'clear',
            'highlightPosition',
            'ngOnDestroy',
        ]);

        await TestBed.configureTestingModule({
            imports: [GameplayActionsComponent],
            providers: [
                { provide: GameplayActionService, useValue: mockGameplayActionService },
                { provide: GameStateService, useValue: mockGameStateService },
                { provide: GameCanvasControllerService, useValue: mockCanvasControllerService },
                { provide: GamePlayerService, useValue: mockPlayerService },
                { provide: SocketClientService, useValue: mockSocketClientService },
                { provide: BoardStateService, useValue: mockBoardStateService },
                { provide: BaseRenderer, useValue: mockBaseRenderer },
                { provide: EdgeHighlightRendererService, useValue: mockEdgeHighlightRenderer },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(GameplayActionsComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should call performAction with correct parameters when onActionClick is called', () => {
        // Arrange
        const mockAction = mockActions[0];
        const mockParams = { type: mockAction.type, targetPosition: mockAction.targetPosition };

        // Act
        component.onActionClick(mockAction);

        // Assert
        expect(mockGameplayActionService.performAction).toHaveBeenCalledWith(mockParams);
    });

    it('should not call performAction when no actions remaining', () => {
        // Arrange - Set up a new component with a player that has no actions
        mockGameplayActionService.performAction.calls.reset();

        // Set up player with no actions
        const playerWithNoActions = { ...mockPlayers[0], actionsPerRound: 0 };
        mockPlayerService.getPlayers.and.returnValue([playerWithNoActions]);

        // Create a new component instance to ensure computed values are recalculated
        fixture = TestBed.createComponent(GameplayActionsComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();

        const mockAction = mockActions[0];

        // Act
        component.onActionClick(mockAction);

        // Assert
        expect(mockGameplayActionService.performAction).not.toHaveBeenCalled();
    });

    it('should not call performAction when not player turn', () => {
        // Arrange
        mockGameplayActionService.performAction.calls.reset();
        const mockAction = mockActions[0];
        (mockGameStateService.isMyTurn as any).set(false);
        fixture.detectChanges();

        // Act
        component.onActionClick(mockAction);

        // Assert
        expect(mockGameplayActionService.performAction).not.toHaveBeenCalled();
    });

    it('should not call performAction when player is moving', () => {
        // Arrange
        mockGameplayActionService.performAction.calls.reset();
        const mockAction = mockActions[0];
        (mockCanvasControllerService.movementState as any).set(PlayerMovementState.Moving);
        fixture.detectChanges();

        // Act
        component.onActionClick(mockAction);

        // Assert
        expect(mockGameplayActionService.performAction).not.toHaveBeenCalled();
    });

    it('should correctly filter attack actions', () => {
        // Arrange
        const expectedAttackActions = [mockActions[0]];

        // Act
        const result = component.attackActions();

        // Assert
        expect(result).toEqual(expectedAttackActions);
    });

    it('should correctly filter door actions', () => {
        // Arrange
        const expectedDoorActions = [mockActions[1]];

        // Act
        const result = component.doorActions();

        // Assert
        expect(result).toEqual(expectedDoorActions);
    });

    it('should return correct icon for action type', () => {
        // Arrange
        const attackAction = mockActions[0];
        const doorAction = mockActions[1];
        const expectedAttackIcon = 'sword-icon';
        const expectedDoorIcon = 'door-open-icon';

        // Act
        const attackIcon = component.getActionIcon(attackAction);
        const doorIcon = component.getActionIcon(doorAction);

        // Assert
        expect(attackIcon).toBe(expectedAttackIcon);
        expect(doorIcon).toBe(expectedDoorIcon);
    });

    it('should return undefined when action type has no mapped icon', () => {
        // Arrange
        const actionWithNoIcon: GameplayAction = {
            type: 'UNKNOWN_TYPE' as GameplayActionType,
            targetPosition: { row: 5, col: 6 },
        };

        // Act
        const result = component.getActionIcon(actionWithNoIcon);

        // Assert
        expect(result).toBeUndefined();
    });

    it('should return actionsRemaining from current player', () => {
        // Arrange
        const expectedActions = mockPlayers[0].actionsPerRound;

        // Act
        const result = component.actionsRemaining();

        // Assert
        expect(result).toBe(expectedActions);
    });

    it('should return 0 actionsRemaining when player not found', () => {
        // Arrange
        // Return empty array to simulate player not found
        mockPlayerService.getPlayers.and.returnValue([]);
        mockSocketClientService.getSocketId.and.returnValue('unknown-player');

        // Recreate component to ensure computeds re-evaluate
        fixture = TestBed.createComponent(GameplayActionsComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();

        // Act
        const result = component.actionsRemaining();

        // Assert
        expect(result).toBe(0);
    });

    it('should return hasAvailableActions from service', () => {
        // Act
        const result = component.hasAvailableActions();

        // Assert
        expect(result).toBe(true);
    });

    describe('actionPanelState', () => {
        it('should return PlayerMoving when player is moving', () => {
            // Arrange
            (mockGameStateService.isMyTurn as any).set(true);
            (mockCanvasControllerService.movementState as any).set(PlayerMovementState.Moving);
            fixture.detectChanges();

            // Act
            const result = component.actionPanelState();

            // Assert
            expect(result).toBe(ActionPanelState.PlayerMoving);
        });

        it('should return NotYourTurn when not player turn', () => {
            // Arrange
            (mockGameStateService.isMyTurn as any).set(false);
            fixture.detectChanges();

            // Act
            const result = component.actionPanelState();

            // Assert
            expect(result).toBe(ActionPanelState.NotYourTurn);
        });

        it('should return NoActionsRemaining when no actions left', () => {
            // Arrange
            // Create a new component to reset computed values
            fixture = TestBed.createComponent(GameplayActionsComponent);
            component = fixture.componentInstance;

            // Set player with 0 actions
            const noActionsPlayer = { ...mockPlayers[0], actionsPerRound: 0 };
            mockPlayerService.getPlayers.and.returnValue([noActionsPlayer]);

            // Make sure other conditions don't trump the "no actions" state
            (mockGameStateService.isMyTurn as any).set(true);
            (mockCanvasControllerService.movementState as any).set(PlayerMovementState.Idle);

            fixture.detectChanges();

            // Act
            const result = component.actionPanelState();

            // Assert
            expect(result).toBe(ActionPanelState.NoActionsRemaining);
        });

        it('should return ActionsAvailable when actions are available', () => {
            // Act
            const result = component.actionPanelState();

            // Assert
            expect(result).toBe(ActionPanelState.ActionsAvailable);
        });

        it('should return ActionPanelState.TurnTransition when timer is 2', () => {
            // Arrange
            (mockGameStateService.timer as any).set(2);
            (mockGameStateService.isMyTurn as any).set(true);

            // Force re-evaluation of computed properties
            fixture = TestBed.createComponent(GameplayActionsComponent);
            component = fixture.componentInstance;
            fixture.detectChanges();

            // Act
            const result = component.actionPanelState();

            // Assert
            expect(result).toBe(ActionPanelState.TurnTransition);
        });

        it('should return ActionPanelState.TurnTransition when timer is less than 2', () => {
            // Arrange
            (mockGameStateService.timer as any).set(1);
            (mockGameStateService.isMyTurn as any).set(true);

            // Force re-evaluation of computed properties
            fixture = TestBed.createComponent(GameplayActionsComponent);
            component = fixture.componentInstance;
            fixture.detectChanges();

            // Act
            const result = component.actionPanelState();

            // Assert
            expect(result).toBe(ActionPanelState.TurnTransition);
        });

        it('should not return ActionPanelState.TurnTransition when timer is 2 but not my turn', () => {
            // Arrange
            (mockGameStateService.timer as any).set(2);
            (mockGameStateService.isMyTurn as any).set(false);

            // Force re-evaluation of computed properties
            fixture = TestBed.createComponent(GameplayActionsComponent);
            component = fixture.componentInstance;
            fixture.detectChanges();

            // Act
            const result = component.actionPanelState();

            // Assert
            expect(result).toBe(ActionPanelState.NotYourTurn);
        });
    });

    describe('isActionDisabled', () => {
        it('should return true when action is blocked', () => {
            // Arrange
            (mockGameplayActionService.actionInProgress as any).set(true);
            fixture.detectChanges();

            // Act
            const result = component.isActionDisabled();

            // Assert
            expect(result).toBe(true);
        });

        it('should return true when action is unavailable', () => {
            // Arrange
            (mockGameStateService.isMyTurn as any).set(false);
            fixture.detectChanges();

            // Act
            const result = component.isActionDisabled();

            // Assert
            expect(result).toBe(true);
        });

        it('should return false when action is available and unblocked', () => {
            // Act
            const result = component.isActionDisabled();

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('getDisabledReason', () => {
        it('should return NotYourTurn when not player turn', () => {
            // Arrange
            (mockGameStateService.isMyTurn as any).set(false);
            fixture.detectChanges();

            // Act
            const result = component.getDisabledReason();

            // Assert
            expect(result).toBe(DisabledReason.NotYourTurn);
        });

        it('should return PlayerMoving when player is moving', () => {
            // Arrange
            (mockGameStateService.isMyTurn as any).set(true);
            (mockCanvasControllerService.movementState as any).set(PlayerMovementState.Moving);
            fixture.detectChanges();

            // Act
            const result = component.getDisabledReason();

            // Assert
            expect(result).toBe(DisabledReason.PlayerMoving);
        });

        it('should return NoActionsRemaining when no actions left', () => {
            // Arrange
            // Create a new component to reset computed values
            fixture = TestBed.createComponent(GameplayActionsComponent);
            component = fixture.componentInstance;

            // Set up conditions for the test
            const noActionsPlayer = { ...mockPlayers[0], actionsPerRound: 0 };
            mockPlayerService.getPlayers.and.returnValue([noActionsPlayer]);

            // Ensure other conditions don't override this test
            (mockGameStateService.isMyTurn as any).set(true);
            (mockCanvasControllerService.movementState as any).set(PlayerMovementState.Idle);
            (mockGameplayActionService.actionInProgress as any).set(false);

            fixture.detectChanges();

            // Act
            const result = component.getDisabledReason();

            // Assert
            expect(result).toBe(DisabledReason.NoActionsRemaining);
        });

        it('should return ActionInProgress when action is in progress', () => {
            // Arrange
            (mockGameplayActionService.actionInProgress as any).set(true);
            fixture.detectChanges();

            // Act
            const result = component.getDisabledReason();

            // Assert
            expect(result).toBe(DisabledReason.ActionInProgress);
        });

        it('should return None when no disable reason applies', () => {
            // Arrange
            (mockGameStateService.isMyTurn as any).set(true);
            (mockCanvasControllerService.movementState as any).set(PlayerMovementState.Idle);
            (mockGameplayActionService.actionInProgress as any).set(false);
            mockPlayerService.getPlayers.and.returnValue(mockPlayers); // Player with actions
            fixture.detectChanges();

            // Act
            const result = component.getDisabledReason();

            // Assert
            expect(result).toBe(DisabledReason.None);
        });

        it('should return DisabledReason.TurnTransition when timer is 2 or less and is my turn', () => {
            // Arrange
            (mockGameStateService.timer as any).set(2);
            (mockGameStateService.isMyTurn as any).set(true);

            // Force re-evaluation of computed properties
            fixture = TestBed.createComponent(GameplayActionsComponent);
            component = fixture.componentInstance;
            fixture.detectChanges();

            // Act
            const result = component.getDisabledReason();

            // Assert
            expect(result).toBe(DisabledReason.TurnTransition);
        });
    });

    describe('blockActions', () => {
        it('should block actions when timer is 2 or less', () => {
            // Arrange
            (mockGameStateService.timer as any).set(2);
            (mockGameStateService.isMyTurn as any).set(true);
            mockGameplayActionService.performAction.calls.reset();
            const mockAction = mockActions[0];

            // Force re-evaluation of computed properties
            fixture = TestBed.createComponent(GameplayActionsComponent);
            component = fixture.componentInstance;
            fixture.detectChanges();

            // Act
            component.onActionClick(mockAction);

            // Assert
            expect(mockGameplayActionService.performAction).not.toHaveBeenCalled();
            expect(component.isActionDisabled()).toBeTrue();
        });
    });
});

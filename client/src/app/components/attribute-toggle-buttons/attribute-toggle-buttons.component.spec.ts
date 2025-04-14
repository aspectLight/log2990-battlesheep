import { DebugElement } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DiceComponent } from '@app/components/dice/dice.component';
import { ATTRIBUTE_BONUS } from '@app/constants/character-config.constants';
import { DiceTypeOverview } from '@app/enums/game.enum';
import { CharacterBuilderService } from '@app/services/character-builder/character-builder.service';
import { Attribute } from '@common/enums/attribute.enum';
import { AttributeToggleButtonsComponent } from './attribute-toggle-buttons.component';

fdescribe('AttributeToggleButtonsComponent', () => {
    let component: AttributeToggleButtonsComponent;
    let fixture: ComponentFixture<AttributeToggleButtonsComponent>;
    let characterBuilderServiceMock: jasmine.SpyObj<CharacterBuilderService>;

    const mockAttributes = {
        [Attribute.Health]: 4,
        [Attribute.Speed]: 4,
        [Attribute.Attack]: 4,
        [Attribute.Defense]: 4,
    };

    /**
     * Create a new component instance with provided mock configuration
     */
    function createComponent(
        options: {
            isCharacterLocked?: boolean;
            attributeModifier?: Attribute | null;
            isVitalityAttributeSelected?: boolean;
        } = {},
    ) {
        // Set default mock behaviors
        characterBuilderServiceMock.isCharacterLocked.and.returnValue(options.isCharacterLocked ?? false);
        characterBuilderServiceMock.attributeModifier.and.returnValue(options.attributeModifier ?? null);
        characterBuilderServiceMock.isVitalityAttributeSelected.and.returnValue(options.isVitalityAttributeSelected ?? false);

        // Reset call counts
        characterBuilderServiceMock.updateAttribute.calls.reset();
        characterBuilderServiceMock.setAttributeModifier.calls.reset();
        characterBuilderServiceMock.setVitalityAttributeSelected.calls.reset();

        // Create the component
        fixture = TestBed.createComponent(AttributeToggleButtonsComponent);
        component = fixture.componentInstance;
        return fixture;
    }

    beforeEach(async () => {
        characterBuilderServiceMock = jasmine.createSpyObj('CharacterBuilderService', [
            'isCharacterLocked',
            'attributeModifier',
            'setAttributeModifier',
            'updateAttribute',
            'attributes',
            'setVitalityAttributeSelected',
            'isVitalityAttributeSelected',
            'healthAttribute',
            'speedAttribute',
            'attackAttribute',
            'defenseAttribute',
        ]);

        characterBuilderServiceMock.attributes.and.returnValue(mockAttributes);
        characterBuilderServiceMock.healthAttribute.and.returnValue(mockAttributes[Attribute.Health]);
        characterBuilderServiceMock.speedAttribute.and.returnValue(mockAttributes[Attribute.Speed]);
        characterBuilderServiceMock.attackAttribute.and.returnValue(mockAttributes[Attribute.Attack]);
        characterBuilderServiceMock.defenseAttribute.and.returnValue(mockAttributes[Attribute.Defense]);

        await TestBed.configureTestingModule({
            imports: [AttributeToggleButtonsComponent, DiceComponent],
            providers: [{ provide: CharacterBuilderService, useValue: characterBuilderServiceMock }],
        }).compileComponents();
    });

    it('should create', () => {
        fixture = createComponent();
        fixture.detectChanges();
        expect(component).toBeTruthy();
    });

    describe('initializeAttributes', () => {
        it('should initialize combat attribute if attributeModifier is set', () => {
            // Create component with a combat attribute modifier
            characterBuilderServiceMock.attributeModifier.and.returnValue(Attribute.Attack);
            fixture = TestBed.createComponent(AttributeToggleButtonsComponent);
            component = fixture.componentInstance;

            // Call the initialization method directly
            (component as any).initializeAttributes();
            fixture.detectChanges();

            expect(component.selectedCombatAttribute()).toBe(Attribute.Attack);
        });

        it('should not initialize combat attribute if attributeModifier is null', () => {
            // Create component with null attribute modifier
            characterBuilderServiceMock.attributeModifier.and.returnValue(null);
            fixture = TestBed.createComponent(AttributeToggleButtonsComponent);
            component = fixture.componentInstance;

            // Spy on the selectCombatAttribute method to prevent default behavior
            spyOn<any>(component, 'selectCombatAttribute').and.callFake(() => {}); // eslint-disable-line @typescript-eslint/no-empty-function

            // Override the default initialization to ensure clean state
            (component as any).selectedCombatAttributeSignal.set(null);

            // Call initialization directly
            (component as any).initializeAttributes();
            fixture.detectChanges();

            expect(component.selectedCombatAttribute()).toBeNull();
        });

        it('should not initialize combat attribute if attributeModifier is not a combat attribute', () => {
            // Create component with non-combat attribute modifier
            characterBuilderServiceMock.attributeModifier.and.returnValue(Attribute.Health);
            fixture = TestBed.createComponent(AttributeToggleButtonsComponent);
            component = fixture.componentInstance;

            // Spy on the selectCombatAttribute method to prevent default behavior
            spyOn<any>(component, 'selectCombatAttribute').and.callFake(() => {}); // eslint-disable-line @typescript-eslint/no-empty-function

            // Override the default selection
            (component as any).selectedCombatAttributeSignal.set(null);

            // Call initialization directly
            (component as any).initializeAttributes();
            fixture.detectChanges();

            expect(component.selectedCombatAttribute()).toBeNull();
        });

        it('should select Health as vitality attribute if none is selected', () => {
            // Create component with no vitality attribute selected
            characterBuilderServiceMock.isVitalityAttributeSelected.and.returnValue(false);
            characterBuilderServiceMock.updateAttribute.calls.reset();

            fixture = TestBed.createComponent(AttributeToggleButtonsComponent);
            component = fixture.componentInstance;
            (component as any).initializeAttributes();

            expect(characterBuilderServiceMock.updateAttribute).toHaveBeenCalledWith(
                Attribute.Health,
                mockAttributes[Attribute.Health] + ATTRIBUTE_BONUS,
            );
        });

        it('should not select vitality attribute if one is already selected', () => {
            // Create component with vitality attribute already selected
            characterBuilderServiceMock.isVitalityAttributeSelected.and.returnValue(true);
            characterBuilderServiceMock.updateAttribute.calls.reset();

            fixture = TestBed.createComponent(AttributeToggleButtonsComponent);
            component = fixture.componentInstance;
            (component as any).initializeAttributes();

            // The update should not be called for the Health attribute
            expect(characterBuilderServiceMock.updateAttribute).not.toHaveBeenCalledWith(
                Attribute.Health,
                mockAttributes[Attribute.Health] + ATTRIBUTE_BONUS,
            );
        });
    });

    describe('toggleVitalityAttribute', () => {
        it('should do nothing if character is locked', () => {
            // Create component without automatic initialization
            fixture = TestBed.createComponent(AttributeToggleButtonsComponent);
            component = fixture.componentInstance;

            // Set up state for this test
            characterBuilderServiceMock.isCharacterLocked.and.returnValue(true);
            characterBuilderServiceMock.updateAttribute.calls.reset();

            // Skip automatic initialization
            spyOn<any>(component, 'initializeAttributes').and.callFake(() => {}); // eslint-disable-line @typescript-eslint/no-empty-function
            fixture.detectChanges();

            // Act
            component.toggleVitalityAttribute(Attribute.Health);

            // Assert
            expect(characterBuilderServiceMock.updateAttribute).not.toHaveBeenCalled();
        });

        it('should do nothing if attribute is not a vitality attribute', () => {
            // Create component without automatic initialization
            fixture = TestBed.createComponent(AttributeToggleButtonsComponent);
            component = fixture.componentInstance;

            // Set up state for this test
            characterBuilderServiceMock.updateAttribute.calls.reset();

            // Skip automatic initialization
            spyOn<any>(component, 'initializeAttributes').and.callFake(() => {}); // eslint-disable-line @typescript-eslint/no-empty-function
            fixture.detectChanges();

            // Act
            component.toggleVitalityAttribute(Attribute.Attack);

            // Assert
            expect(characterBuilderServiceMock.updateAttribute).not.toHaveBeenCalled();
        });

        it('should select a vitality attribute when none is selected', () => {
            // Create component
            fixture = TestBed.createComponent(AttributeToggleButtonsComponent);
            component = fixture.componentInstance;

            // Skip automatic initialization
            spyOn<any>(component, 'initializeAttributes').and.callFake(() => {}); // eslint-disable-line @typescript-eslint/no-empty-function
            fixture.detectChanges();

            // Reset selected attribute and spy calls
            (component as any).selectedVitalityAttributeSignal.set(null);
            characterBuilderServiceMock.updateAttribute.calls.reset();
            characterBuilderServiceMock.setVitalityAttributeSelected.calls.reset();

            // Act
            component.toggleVitalityAttribute(Attribute.Health);

            // Assert
            expect(component.selectedVitalityAttribute()).toBe(Attribute.Health);
            expect(characterBuilderServiceMock.updateAttribute).toHaveBeenCalledWith(
                Attribute.Health,
                mockAttributes[Attribute.Health] + ATTRIBUTE_BONUS,
            );
            expect(characterBuilderServiceMock.setVitalityAttributeSelected).toHaveBeenCalledWith(true);
        });

        it('should deselect a vitality attribute when it is already selected', () => {
            // Create component
            fixture = TestBed.createComponent(AttributeToggleButtonsComponent);
            component = fixture.componentInstance;

            // Skip automatic initialization
            spyOn<any>(component, 'initializeAttributes').and.callFake(() => {}); // eslint-disable-line @typescript-eslint/no-empty-function
            fixture.detectChanges();

            // Set up state
            (component as any).selectedVitalityAttributeSignal.set(Attribute.Health);
            characterBuilderServiceMock.updateAttribute.calls.reset();
            characterBuilderServiceMock.setVitalityAttributeSelected.calls.reset();

            // Act
            component.toggleVitalityAttribute(Attribute.Health);

            // Assert
            expect(component.selectedVitalityAttribute()).toBeNull();
            expect(characterBuilderServiceMock.updateAttribute).toHaveBeenCalledWith(
                Attribute.Health,
                mockAttributes[Attribute.Health] - ATTRIBUTE_BONUS,
            );
            expect(characterBuilderServiceMock.setVitalityAttributeSelected).toHaveBeenCalledWith(false);
        });

        it('should switch from one vitality attribute to another', () => {
            // Create component
            fixture = TestBed.createComponent(AttributeToggleButtonsComponent);
            component = fixture.componentInstance;

            // Skip automatic initialization
            spyOn<any>(component, 'initializeAttributes').and.callFake(() => {}); // eslint-disable-line @typescript-eslint/no-empty-function
            fixture.detectChanges();

            // Set up state
            (component as any).selectedVitalityAttributeSignal.set(Attribute.Health);
            characterBuilderServiceMock.updateAttribute.calls.reset();
            characterBuilderServiceMock.setVitalityAttributeSelected.calls.reset();

            // Act
            component.toggleVitalityAttribute(Attribute.Speed);

            // Assert
            expect(component.selectedVitalityAttribute()).toBe(Attribute.Speed);

            // Should have decreased Health and increased Speed
            expect(characterBuilderServiceMock.updateAttribute).toHaveBeenCalledWith(
                Attribute.Health,
                mockAttributes[Attribute.Health] - ATTRIBUTE_BONUS,
            );
            expect(characterBuilderServiceMock.updateAttribute).toHaveBeenCalledWith(
                Attribute.Speed,
                mockAttributes[Attribute.Speed] + ATTRIBUTE_BONUS,
            );
            expect(characterBuilderServiceMock.setVitalityAttributeSelected).toHaveBeenCalledWith(true);
        });
    });

    describe('toggleCombatAttribute', () => {
        it('should do nothing if character is locked', () => {
            // Create component
            fixture = TestBed.createComponent(AttributeToggleButtonsComponent);
            component = fixture.componentInstance;

            // Skip automatic initialization
            spyOn<any>(component, 'initializeAttributes').and.callFake(() => {}); // eslint-disable-line @typescript-eslint/no-empty-function
            fixture.detectChanges();

            // Set up state
            characterBuilderServiceMock.isCharacterLocked.and.returnValue(true);
            characterBuilderServiceMock.setAttributeModifier.calls.reset();

            // Act
            component.toggleCombatAttribute(Attribute.Attack);

            // Assert
            expect(characterBuilderServiceMock.setAttributeModifier).not.toHaveBeenCalled();
        });

        it('should do nothing if attribute is not a combat attribute', () => {
            // Create component
            fixture = TestBed.createComponent(AttributeToggleButtonsComponent);
            component = fixture.componentInstance;

            // Skip automatic initialization
            spyOn<any>(component, 'initializeAttributes').and.callFake(() => {}); // eslint-disable-line @typescript-eslint/no-empty-function
            fixture.detectChanges();

            // Reset call history
            characterBuilderServiceMock.setAttributeModifier.calls.reset();

            // Act
            component.toggleCombatAttribute(Attribute.Health);

            // Assert
            expect(characterBuilderServiceMock.setAttributeModifier).not.toHaveBeenCalled();
        });

        it('should select a combat attribute when none is selected', () => {
            // Create component
            fixture = TestBed.createComponent(AttributeToggleButtonsComponent);
            component = fixture.componentInstance;

            // Skip automatic initialization
            spyOn<any>(component, 'initializeAttributes').and.callFake(() => {}); // eslint-disable-line @typescript-eslint/no-empty-function
            fixture.detectChanges();

            // Set up state
            (component as any).selectedCombatAttributeSignal.set(null);
            characterBuilderServiceMock.setAttributeModifier.calls.reset();

            // Act
            component.toggleCombatAttribute(Attribute.Attack);

            // Assert
            expect(component.selectedCombatAttribute()).toBe(Attribute.Attack);
            expect(characterBuilderServiceMock.setAttributeModifier).toHaveBeenCalledWith(Attribute.Attack);
        });

        it('should deselect a combat attribute when it is already selected', () => {
            // Create component
            fixture = TestBed.createComponent(AttributeToggleButtonsComponent);
            component = fixture.componentInstance;

            // Skip automatic initialization
            spyOn<any>(component, 'initializeAttributes').and.callFake(() => {}); // eslint-disable-line @typescript-eslint/no-empty-function
            fixture.detectChanges();

            // Set up state
            (component as any).selectedCombatAttributeSignal.set(Attribute.Attack);
            characterBuilderServiceMock.setAttributeModifier.calls.reset();

            // Act
            component.toggleCombatAttribute(Attribute.Attack);

            // Assert
            expect(component.selectedCombatAttribute()).toBeNull();
            expect(characterBuilderServiceMock.setAttributeModifier).toHaveBeenCalledWith(null);
        });

        it('should switch from one combat attribute to another', () => {
            // Create component
            fixture = TestBed.createComponent(AttributeToggleButtonsComponent);
            component = fixture.componentInstance;

            // Skip automatic initialization
            spyOn<any>(component, 'initializeAttributes').and.callFake(() => {}); // eslint-disable-line @typescript-eslint/no-empty-function
            fixture.detectChanges();

            // Set up state
            (component as any).selectedCombatAttributeSignal.set(Attribute.Attack);
            characterBuilderServiceMock.setAttributeModifier.calls.reset();

            // Act
            component.toggleCombatAttribute(Attribute.Defense);

            // Assert
            expect(component.selectedCombatAttribute()).toBe(Attribute.Defense);
            expect(characterBuilderServiceMock.setAttributeModifier).toHaveBeenCalledWith(Attribute.Defense);
        });
    });

    describe('DiceComponent Integration', () => {
        let diceDebugElements: DebugElement[];
        let attackDiceComponent: DiceComponent;
        let defenseDiceComponent: DiceComponent;

        beforeEach(() => {
            // Create component without automatic initialization
            fixture = TestBed.createComponent(AttributeToggleButtonsComponent);
            component = fixture.componentInstance;

            // Skip automatic initialization
            spyOn<any>(component, 'initializeAttributes').and.callFake(() => {}); // eslint-disable-line @typescript-eslint/no-empty-function
            fixture.detectChanges();

            // Reset selected attributes for tests
            (component as any).selectedVitalityAttributeSignal.set(null);
            (component as any).selectedCombatAttributeSignal.set(null);

            // Query dice components after fixture is stable
            diceDebugElements = fixture.debugElement.queryAll(By.directive(DiceComponent));

            // Make sure we got the dice components
            expect(diceDebugElements.length).toBe(2);

            attackDiceComponent = diceDebugElements[0].componentInstance;
            defenseDiceComponent = diceDebugElements[1].componentInstance;
        });

        it('should render D6 for attack and D4 for defense when Attack is selected', () => {
            // Arrange
            component.toggleCombatAttribute(Attribute.Attack);
            fixture.detectChanges(); // Trigger change detection for input update

            // Assert
            expect(attackDiceComponent.type()).toBe(DiceTypeOverview.D6);
            expect(defenseDiceComponent.type()).toBe(DiceTypeOverview.D4);
        });

        it('should render D4 for attack and D6 for defense when Defense is selected', () => {
            // Arrange
            component.toggleCombatAttribute(Attribute.Defense);
            fixture.detectChanges(); // Trigger change detection for input update

            // Assert
            expect(attackDiceComponent.type()).toBe(DiceTypeOverview.D4);
            expect(defenseDiceComponent.type()).toBe(DiceTypeOverview.D6);
        });

        it('should render D4 for both dice when no combat attribute is selected', () => {
            // Arrange - no combat attribute selected
            fixture.detectChanges();

            // Assert
            expect(attackDiceComponent.type()).toBe(DiceTypeOverview.D4);
            expect(defenseDiceComponent.type()).toBe(DiceTypeOverview.D4);
        });
    });
});

// import { DebugElement } from '@angular/core';
// import { ComponentFixture, TestBed } from '@angular/core/testing';
// import { By } from '@angular/platform-browser';
// import { DiceComponent } from '@app/components/dice/dice.component';
// import { ATTRIBUTE_BONUS } from '@app/constants/character-config.constants';
// import { DiceTypeOverview } from '@app/enums/game.enum';
// import { CharacterBuilderService } from '@app/services/character-builder.service';
// import { Attribute } from '@common/enums/attribute.enum';
// import { AttributeToggleButtonsComponent } from './attribute-toggle-buttons.component';

// describe('AttributeToggleButtonsComponent', () => {
//     let component: AttributeToggleButtonsComponent;
//     let fixture: ComponentFixture<AttributeToggleButtonsComponent>;
//     let characterBuilderServiceMock: jasmine.SpyObj<CharacterBuilderService>;

//     const mockAttributes = {
//         [Attribute.Health]: 4,
//         [Attribute.Speed]: 4,
//         [Attribute.Attack]: 4,
//         [Attribute.Defense]: 4,
//     };

//     beforeEach(async () => {
//         characterBuilderServiceMock = jasmine.createSpyObj('CharacterBuilderService', [
//             'isCharacterLocked',
//             'attributeModifier',
//             'setAttributeModifier',
//             'updateAttribute',
//             'attributes',
//             'setVitalityAttributeSelected',
//             'healthAttribute',
//             'speedAttribute',
//             'attackAttribute',
//             'defenseAttribute',
//         ]);

//         characterBuilderServiceMock.isCharacterLocked.and.returnValue(false);
//         characterBuilderServiceMock.attributeModifier.and.returnValue(null);
//         characterBuilderServiceMock.attributes.and.returnValue(mockAttributes);
//         characterBuilderServiceMock.healthAttribute.and.returnValue(mockAttributes[Attribute.Health]);
//         characterBuilderServiceMock.speedAttribute.and.returnValue(mockAttributes[Attribute.Speed]);
//         characterBuilderServiceMock.attackAttribute.and.returnValue(mockAttributes[Attribute.Attack]);
//         characterBuilderServiceMock.defenseAttribute.and.returnValue(mockAttributes[Attribute.Defense]);

//         await TestBed.configureTestingModule({
//             imports: [AttributeToggleButtonsComponent, DiceComponent],
//             providers: [{ provide: CharacterBuilderService, useValue: characterBuilderServiceMock }],
//         }).compileComponents();

//         fixture = TestBed.createComponent(AttributeToggleButtonsComponent);
//         component = fixture.componentInstance;
//         fixture.detectChanges();
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     describe('initializeAttributes', () => {
//         it('should initialize combat attribute if attributeModifier is set', () => {
//             // Setup mock to return a combat attribute
//             characterBuilderServiceMock.attributeModifier.and.returnValue(Attribute.Attack);

//             // Create a new instance of the component
//             const newFixture = TestBed.createComponent(AttributeToggleButtonsComponent);
//             const newComponent = newFixture.componentInstance;

//             // Initialize component
//             newFixture.detectChanges();

//             // Verify the combat attribute was set
//             expect(newComponent.selectedCombatAttribute()).toBe(Attribute.Attack);
//             expect(characterBuilderServiceMock.setAttributeModifier).toHaveBeenCalledWith(Attribute.Attack);
//         });

//         it('should not initialize combat attribute if attributeModifier is null', () => {
//             // Setup mock to return null
//             characterBuilderServiceMock.attributeModifier.and.returnValue(null);

//             // Create a new instance of the component
//             const newFixture = TestBed.createComponent(AttributeToggleButtonsComponent);
//             const newComponent = newFixture.componentInstance;

//             // Initialize component
//             newFixture.detectChanges();

//             // Verify the combat attribute was not set
//             expect(newComponent.selectedCombatAttribute()).toBeNull();
//             expect(characterBuilderServiceMock.setAttributeModifier).not.toHaveBeenCalled();
//         });

//         it('should not initialize combat attribute if attributeModifier is not a combat attribute', () => {
//             // Setup mock to return a non-combat attribute
//             characterBuilderServiceMock.attributeModifier.and.returnValue(Attribute.Health);

//             // Create a new instance of the component
//             const newFixture = TestBed.createComponent(AttributeToggleButtonsComponent);
//             const newComponent = newFixture.componentInstance;

//             // Initialize component
//             newFixture.detectChanges();

//             // Verify the combat attribute was not set
//             expect(newComponent.selectedCombatAttribute()).toBeNull();
//             expect(characterBuilderServiceMock.setAttributeModifier).not.toHaveBeenCalled();
//         });
//     });

//     describe('toggleVitalityAttribute', () => {
//         it('should do nothing if character is locked', () => {
//             characterBuilderServiceMock.isCharacterLocked.and.returnValue(true);

//             component.toggleVitalityAttribute(Attribute.Health);

//             expect(component.selectedVitalityAttribute()).toBeNull();
//             expect(characterBuilderServiceMock.updateAttribute).not.toHaveBeenCalled();
//         });

//         it('should do nothing if attribute is not a vitality attribute', () => {
//             component.toggleVitalityAttribute(Attribute.Attack);

//             expect(component.selectedVitalityAttribute()).toBeNull();
//             expect(characterBuilderServiceMock.updateAttribute).not.toHaveBeenCalled();
//         });

//         it('should select a vitality attribute when none is selected', () => {
//             component.toggleVitalityAttribute(Attribute.Health);

//             expect(component.selectedVitalityAttribute()).toBe(Attribute.Health);
//             expect(characterBuilderServiceMock.updateAttribute).toHaveBeenCalledWith(
//                 Attribute.Health,
//                 mockAttributes[Attribute.Health] + ATTRIBUTE_BONUS,
//             );
//             expect(characterBuilderServiceMock.setVitalityAttributeSelected).toHaveBeenCalledWith(true);
//         });

//         it('should deselect a vitality attribute when it is already selected', () => {
//             // First select the attribute
//             component.toggleVitalityAttribute(Attribute.Health);

//             // Reset the spy call counts
//             characterBuilderServiceMock.updateAttribute.calls.reset();
//             characterBuilderServiceMock.setVitalityAttributeSelected.calls.reset();

//             // Now deselect it
//             component.toggleVitalityAttribute(Attribute.Health);

//             expect(component.selectedVitalityAttribute()).toBeNull();
//             expect(characterBuilderServiceMock.updateAttribute).toHaveBeenCalledWith(
//                 Attribute.Health,
//                 mockAttributes[Attribute.Health] - ATTRIBUTE_BONUS,
//             );
//             expect(characterBuilderServiceMock.setVitalityAttributeSelected).toHaveBeenCalledWith(false);
//         });

//         it('should switch from one vitality attribute to another', () => {
//             // First select Health
//             component.toggleVitalityAttribute(Attribute.Health);

//             // Reset the spy call counts
//             characterBuilderServiceMock.updateAttribute.calls.reset();
//             characterBuilderServiceMock.setVitalityAttributeSelected.calls.reset();

//             // Now switch to Speed
//             component.toggleVitalityAttribute(Attribute.Speed);

//             expect(component.selectedVitalityAttribute()).toBe(Attribute.Speed);

//             // Should have decreased Health and increased Speed
//             expect(characterBuilderServiceMock.updateAttribute).toHaveBeenCalledWith(
//                 Attribute.Health,
//                 mockAttributes[Attribute.Health] - ATTRIBUTE_BONUS,
//             );
//             expect(characterBuilderServiceMock.updateAttribute).toHaveBeenCalledWith(
//                 Attribute.Speed,
//                 mockAttributes[Attribute.Speed] + ATTRIBUTE_BONUS,
//             );
//             expect(characterBuilderServiceMock.setVitalityAttributeSelected).toHaveBeenCalledWith(true);
//         });
//     });

//     describe('toggleCombatAttribute', () => {
//         it('should do nothing if character is locked', () => {
//             characterBuilderServiceMock.isCharacterLocked.and.returnValue(true);

//             component.toggleCombatAttribute(Attribute.Attack);

//             expect(component.selectedCombatAttribute()).toBeNull();
//             expect(characterBuilderServiceMock.setAttributeModifier).not.toHaveBeenCalled();
//         });

//         it('should do nothing if attribute is not a combat attribute', () => {
//             component.toggleCombatAttribute(Attribute.Health);

//             expect(component.selectedCombatAttribute()).toBeNull();
//             expect(characterBuilderServiceMock.setAttributeModifier).not.toHaveBeenCalled();
//         });

//         it('should select a combat attribute when none is selected', () => {
//             component.toggleCombatAttribute(Attribute.Attack);

//             expect(component.selectedCombatAttribute()).toBe(Attribute.Attack);
//             expect(characterBuilderServiceMock.setAttributeModifier).toHaveBeenCalledWith(Attribute.Attack);
//         });

//         it('should deselect a combat attribute when it is already selected', () => {
//             // First select the attribute
//             component.toggleCombatAttribute(Attribute.Attack);

//             // Reset the spy call counts
//             characterBuilderServiceMock.setAttributeModifier.calls.reset();

//             // Now deselect it
//             component.toggleCombatAttribute(Attribute.Attack);

//             expect(component.selectedCombatAttribute()).toBeNull();
//             expect(characterBuilderServiceMock.setAttributeModifier).toHaveBeenCalledWith(null);
//         });

//         it('should switch from one combat attribute to another', () => {
//             // First select Attack
//             component.toggleCombatAttribute(Attribute.Attack);

//             // Reset the spy call counts
//             characterBuilderServiceMock.setAttributeModifier.calls.reset();

//             // Now switch to Defense
//             component.toggleCombatAttribute(Attribute.Defense);

//             expect(component.selectedCombatAttribute()).toBe(Attribute.Defense);
//             expect(characterBuilderServiceMock.setAttributeModifier).toHaveBeenCalledWith(Attribute.Defense);
//         });
//     });

//     describe('isAttributeSelected', () => {
//         it('should return true if the attribute is the selected vitality attribute', () => {
//             // Select a vitality attribute
//             component.toggleVitalityAttribute(Attribute.Health);

//             expect(component.isAttributeSelected(Attribute.Health)).toBeTrue();
//         });

//         it('should return true if the attribute is the selected combat attribute', () => {
//             // Select a combat attribute
//             component.toggleCombatAttribute(Attribute.Attack);

//             expect(component.isAttributeSelected(Attribute.Attack)).toBeTrue();
//         });

//         it('should return false if the attribute is not selected', () => {
//             expect(component.isAttributeSelected(Attribute.Health)).toBeFalse();
//             expect(component.isAttributeSelected(Attribute.Speed)).toBeFalse();
//             expect(component.isAttributeSelected(Attribute.Attack)).toBeFalse();
//             expect(component.isAttributeSelected(Attribute.Defense)).toBeFalse();
//         });
//     });

//     describe('DiceComponent Integration', () => {
//         let diceDebugElements: DebugElement[];
//         let attackDiceInstance: DiceComponent;
//         let defenseDiceInstance: DiceComponent;

//         beforeEach(() => {
//             // Query dice components after fixture is stable
//             diceDebugElements = fixture.debugElement.queryAll(By.directive(DiceComponent));
//             attackDiceInstance = diceDebugElements[0].componentInstance;
//             defenseDiceInstance = diceDebugElements[1].componentInstance;
//         });

//         it('should render D6 for attack and D4 for defense when Attack is selected', () => {
//             component.toggleCombatAttribute(Attribute.Attack);
//             fixture.detectChanges(); // Trigger change detection for input update

//             expect(attackDiceInstance.type()).toBe(DiceTypeOverview.D6);
//             expect(defenseDiceInstance.type()).toBe(DiceTypeOverview.D4);
//         });

//         it('should render D4 for attack and D6 for defense when Defense is selected', () => {
//             component.toggleCombatAttribute(Attribute.Defense);
//             fixture.detectChanges(); // Trigger change detection for input update

//             expect(attackDiceInstance.type()).toBe(DiceTypeOverview.D4);
//             expect(defenseDiceInstance.type()).toBe(DiceTypeOverview.D6);
//         });

//         it('should render D4 for both dice when no combat attribute is selected', () => {
//             // Initial state is checked implicitly by beforeEach and fixture.detectChanges()
//             expect(attackDiceInstance.type()).toBe(DiceTypeOverview.D4);
//             expect(defenseDiceInstance.type()).toBe(DiceTypeOverview.D4);
//         });
//     });
// });

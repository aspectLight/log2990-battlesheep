/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable max-lines */
import { DebugElement } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DiceComponent } from '@app/components/dice/dice.component';
import { ATTRIBUTE_BONUS } from '@app/constants/character-config.constants';
import { CharacterBuilderService } from '@app/services/character-builder/character-builder.service';
import { Attribute } from '@common/enums/attribute.enum';
import { AttributeToggleButtonsComponent } from './attribute-toggle-buttons.component';

describe('AttributeToggleButtonsComponent', () => {
    let component: AttributeToggleButtonsComponent;
    let fixture: ComponentFixture<AttributeToggleButtonsComponent>;
    let characterBuilderServiceMock: jasmine.SpyObj<CharacterBuilderService>;
    let debugElement: DebugElement;

    const mockAttributes = {
        [Attribute.Health]: 4,
        [Attribute.Speed]: 4,
        [Attribute.Attack]: 4,
        [Attribute.Defense]: 4,
    };

    beforeEach(async () => {
        characterBuilderServiceMock = jasmine.createSpyObj('CharacterBuilderService', [
            'isCharacterLocked',
            'attributeModifier',
            'setAttributeModifier',
            'updateAttribute',
            'attributes',
            'setVitalityAttributeSelected',
            'healthAttribute',
            'speedAttribute',
            'attackAttribute',
            'defenseAttribute',
        ]);

        // Setup signal mock returns
        characterBuilderServiceMock.isCharacterLocked.and.returnValue(false);
        characterBuilderServiceMock.attributeModifier.and.returnValue(null);
        characterBuilderServiceMock.attributes.and.returnValue(mockAttributes);
        characterBuilderServiceMock.healthAttribute.and.returnValue(mockAttributes[Attribute.Health]);
        characterBuilderServiceMock.speedAttribute.and.returnValue(mockAttributes[Attribute.Speed]);
        characterBuilderServiceMock.attackAttribute.and.returnValue(mockAttributes[Attribute.Attack]);
        characterBuilderServiceMock.defenseAttribute.and.returnValue(mockAttributes[Attribute.Defense]);

        await TestBed.configureTestingModule({
            imports: [AttributeToggleButtonsComponent, DiceComponent],
            providers: [{ provide: CharacterBuilderService, useValue: characterBuilderServiceMock }],
        }).compileComponents();

        fixture = TestBed.createComponent(AttributeToggleButtonsComponent);
        component = fixture.componentInstance;
        debugElement = fixture.debugElement;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    describe('initializeAttributes', () => {
        it('should initialize combat attribute if attributeModifier is set', () => {
            // Setup mock to return a combat attribute
            characterBuilderServiceMock.attributeModifier.and.returnValue(Attribute.Attack);

            // Create a new instance of the component
            const newFixture = TestBed.createComponent(AttributeToggleButtonsComponent);
            const newComponent = newFixture.componentInstance;

            // Initialize component
            newFixture.detectChanges();

            // Verify the combat attribute was set
            expect(newComponent.selectedCombatAttribute()).toBe(Attribute.Attack);
            expect(characterBuilderServiceMock.setAttributeModifier).toHaveBeenCalledWith(Attribute.Attack);
        });

        it('should not initialize combat attribute if attributeModifier is null', () => {
            // Setup mock to return null
            characterBuilderServiceMock.attributeModifier.and.returnValue(null);

            // Create a new instance of the component
            const newFixture = TestBed.createComponent(AttributeToggleButtonsComponent);
            const newComponent = newFixture.componentInstance;

            // Initialize component
            newFixture.detectChanges();

            // Verify the combat attribute was not set
            expect(newComponent.selectedCombatAttribute()).toBeNull();
            expect(characterBuilderServiceMock.setAttributeModifier).not.toHaveBeenCalled();
        });

        it('should not initialize combat attribute if attributeModifier is not a combat attribute', () => {
            // Setup mock to return a non-combat attribute
            characterBuilderServiceMock.attributeModifier.and.returnValue(Attribute.Health);

            // Create a new instance of the component
            const newFixture = TestBed.createComponent(AttributeToggleButtonsComponent);
            const newComponent = newFixture.componentInstance;

            // Initialize component
            newFixture.detectChanges();

            // Verify the combat attribute was not set
            expect(newComponent.selectedCombatAttribute()).toBeNull();
            expect(characterBuilderServiceMock.setAttributeModifier).not.toHaveBeenCalled();
        });
    });

    describe('toggleVitalityAttribute', () => {
        it('should do nothing if character is locked', () => {
            characterBuilderServiceMock.isCharacterLocked.and.returnValue(true);

            component.toggleVitalityAttribute(Attribute.Health);

            expect(component.selectedVitalityAttribute()).toBeNull();
            expect(characterBuilderServiceMock.updateAttribute).not.toHaveBeenCalled();
        });

        it('should do nothing if attribute is not a vitality attribute', () => {
            component.toggleVitalityAttribute(Attribute.Attack);

            expect(component.selectedVitalityAttribute()).toBeNull();
            expect(characterBuilderServiceMock.updateAttribute).not.toHaveBeenCalled();
        });

        it('should select a vitality attribute when none is selected', () => {
            component.toggleVitalityAttribute(Attribute.Health);

            expect(component.selectedVitalityAttribute()).toBe(Attribute.Health);
            expect(characterBuilderServiceMock.updateAttribute).toHaveBeenCalledWith(
                Attribute.Health,
                mockAttributes[Attribute.Health] + ATTRIBUTE_BONUS,
            );
            expect(characterBuilderServiceMock.setVitalityAttributeSelected).toHaveBeenCalledWith(true);
        });

        it('should deselect a vitality attribute when it is already selected', () => {
            // First select the attribute
            component.toggleVitalityAttribute(Attribute.Health);

            // Reset the spy call counts
            characterBuilderServiceMock.updateAttribute.calls.reset();
            characterBuilderServiceMock.setVitalityAttributeSelected.calls.reset();

            // Now deselect it
            component.toggleVitalityAttribute(Attribute.Health);

            expect(component.selectedVitalityAttribute()).toBeNull();
            expect(characterBuilderServiceMock.updateAttribute).toHaveBeenCalledWith(
                Attribute.Health,
                mockAttributes[Attribute.Health] - ATTRIBUTE_BONUS,
            );
            expect(characterBuilderServiceMock.setVitalityAttributeSelected).toHaveBeenCalledWith(false);
        });

        it('should switch from one vitality attribute to another', () => {
            // First select Health
            component.toggleVitalityAttribute(Attribute.Health);

            // Reset the spy call counts
            characterBuilderServiceMock.updateAttribute.calls.reset();
            characterBuilderServiceMock.setVitalityAttributeSelected.calls.reset();

            // Now switch to Speed
            component.toggleVitalityAttribute(Attribute.Speed);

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
            characterBuilderServiceMock.isCharacterLocked.and.returnValue(true);

            component.toggleCombatAttribute(Attribute.Attack);

            expect(component.selectedCombatAttribute()).toBeNull();
            expect(characterBuilderServiceMock.setAttributeModifier).not.toHaveBeenCalled();
        });

        it('should do nothing if attribute is not a combat attribute', () => {
            component.toggleCombatAttribute(Attribute.Health);

            expect(component.selectedCombatAttribute()).toBeNull();
            expect(characterBuilderServiceMock.setAttributeModifier).not.toHaveBeenCalled();
        });

        it('should select a combat attribute when none is selected', () => {
            component.toggleCombatAttribute(Attribute.Attack);

            expect(component.selectedCombatAttribute()).toBe(Attribute.Attack);
            expect(characterBuilderServiceMock.setAttributeModifier).toHaveBeenCalledWith(Attribute.Attack);
        });

        it('should deselect a combat attribute when it is already selected', () => {
            // First select the attribute
            component.toggleCombatAttribute(Attribute.Attack);

            // Reset the spy call counts
            characterBuilderServiceMock.setAttributeModifier.calls.reset();

            // Now deselect it
            component.toggleCombatAttribute(Attribute.Attack);

            expect(component.selectedCombatAttribute()).toBeNull();
            expect(characterBuilderServiceMock.setAttributeModifier).toHaveBeenCalledWith(null);
        });

        it('should switch from one combat attribute to another', () => {
            // First select Attack
            component.toggleCombatAttribute(Attribute.Attack);

            // Reset the spy call counts
            characterBuilderServiceMock.setAttributeModifier.calls.reset();

            // Now switch to Defense
            component.toggleCombatAttribute(Attribute.Defense);

            expect(component.selectedCombatAttribute()).toBe(Attribute.Defense);
            expect(characterBuilderServiceMock.setAttributeModifier).toHaveBeenCalledWith(Attribute.Defense);
        });
    });

    describe('UI interactions', () => {
        it('should render vitality attribute buttons correctly', () => {
            const vitalityButtons = debugElement.queryAll(By.css('.attribute-section:first-of-type .attribute-card'));

            expect(vitalityButtons.length).toBe(2); // Health and Speed

            // Verify button text content
            expect(vitalityButtons[0].query(By.css('.attribute-card__name')).nativeElement.textContent).toContain('Santé');
            expect(vitalityButtons[1].query(By.css('.attribute-card__name')).nativeElement.textContent).toContain('Vitesse');
        });

        it('should render combat attribute buttons correctly', () => {
            const combatButtons = debugElement.queryAll(By.css('.attribute-section:last-of-type .attribute-card'));

            expect(combatButtons.length).toBe(2); // Attack and Defense

            // Verify button text content
            expect(combatButtons[0].query(By.css('.attribute-card__name')).nativeElement.textContent).toContain('Attaque');
            expect(combatButtons[1].query(By.css('.attribute-card__name')).nativeElement.textContent).toContain('Défense');
        });

        it('should add selected class to button when attribute is selected', () => {
            // Select Health attribute
            component.toggleVitalityAttribute(Attribute.Health);
            fixture.detectChanges();

            // Verify the Health button has selected class
            const healthButton = debugElement.query(By.css('.attribute-section:first-of-type .attribute-card:first-of-type'));
            expect(healthButton.nativeElement.classList).toContain('attribute-card--selected');

            // Verify Speed button does not have selected class
            const speedButton = debugElement.query(By.css('.attribute-section:first-of-type .attribute-card:last-of-type'));
            expect(speedButton.nativeElement.classList).not.toContain('attribute-card--selected');
        });

        it('should toggle attributes when buttons are clicked', () => {
            spyOn(component, 'toggleVitalityAttribute');
            spyOn(component, 'toggleCombatAttribute');

            // Click Health button
            const healthButton = debugElement.query(By.css('.attribute-section:first-of-type .attribute-card:first-of-type'));
            healthButton.triggerEventHandler('click', null);

            // Click Attack button
            const attackButton = debugElement.query(By.css('.attribute-section:last-of-type .attribute-card:first-of-type'));
            attackButton.triggerEventHandler('click', null);

            expect(component.toggleVitalityAttribute).toHaveBeenCalledWith(Attribute.Health);
            expect(component.toggleCombatAttribute).toHaveBeenCalledWith(Attribute.Attack);
        });

        it('should disable buttons when character is locked', () => {
            characterBuilderServiceMock.isCharacterLocked.and.returnValue(true);
            fixture.detectChanges();

            const buttons = debugElement.queryAll(By.css('.attribute-card'));

            buttons.forEach((button) => {
                expect(button.nativeElement.classList).toContain('attribute-card--disabled');
                expect(button.nativeElement.disabled).toBeTrue();
            });
        });

        it('should show D6 badge for selected combat attribute', () => {
            // Select Attack attribute
            component.toggleCombatAttribute(Attribute.Attack);
            fixture.detectChanges();

            const attackBadge = debugElement.query(By.css('.attribute-section:last-of-type .attribute-card:first-of-type .attribute-card__badge'));
            expect(attackBadge).toBeTruthy();
            expect(attackBadge.nativeElement.textContent).toContain('D6');
        });

        it('should show +2 badge for selected vitality attribute', () => {
            // Select Health attribute
            component.toggleVitalityAttribute(Attribute.Health);
            fixture.detectChanges();

            const healthBadge = debugElement.query(By.css('.attribute-section:first-of-type .attribute-card:first-of-type .attribute-card__badge'));
            expect(healthBadge).toBeTruthy();
            expect(healthBadge.nativeElement.textContent).toContain('+2');
        });
    });

    describe('isAttributeSelected', () => {
        it('should return true if the attribute is the selected vitality attribute', () => {
            // Select a vitality attribute
            component.toggleVitalityAttribute(Attribute.Health);

            expect(component.isAttributeSelected(Attribute.Health)).toBeTrue();
        });

        it('should return true if the attribute is the selected combat attribute', () => {
            // Select a combat attribute
            component.toggleCombatAttribute(Attribute.Attack);

            expect(component.isAttributeSelected(Attribute.Attack)).toBeTrue();
        });

        it('should return false if the attribute is not selected', () => {
            expect(component.isAttributeSelected(Attribute.Speed)).toBeFalse();
            expect(component.isAttributeSelected(Attribute.Defense)).toBeFalse();
        });
    });

    describe('private methods', () => {
        it('should deselect vitality attribute through private method', () => {
            // First set up a selected attribute
            (component as any).selectedVitalityAttributeSignal.set(Attribute.Health);

            // Call the private method
            (component as any).deselectVitalityAttribute(Attribute.Health);

            expect(component.selectedVitalityAttribute()).toBeNull();
            expect(characterBuilderServiceMock.updateAttribute).toHaveBeenCalledWith(
                Attribute.Health,
                mockAttributes[Attribute.Health] - ATTRIBUTE_BONUS,
            );
            expect(characterBuilderServiceMock.setVitalityAttributeSelected).toHaveBeenCalledWith(false);
        });

        it('should select vitality attribute through private method', () => {
            // Call the private method
            (component as any).selectVitalityAttribute(Attribute.Health, null);

            expect(component.selectedVitalityAttribute()).toBe(Attribute.Health);
            expect(characterBuilderServiceMock.updateAttribute).toHaveBeenCalledWith(
                Attribute.Health,
                mockAttributes[Attribute.Health] + ATTRIBUTE_BONUS,
            );
            expect(characterBuilderServiceMock.setVitalityAttributeSelected).toHaveBeenCalledWith(true);
        });

        it('should switch vitality attributes through private method', () => {
            // First select Health
            (component as any).selectedVitalityAttributeSignal.set(Attribute.Health);

            // Reset spies
            characterBuilderServiceMock.updateAttribute.calls.reset();
            characterBuilderServiceMock.setVitalityAttributeSelected.calls.reset();

            // Call the private method to switch to Speed
            (component as any).selectVitalityAttribute(Attribute.Speed, Attribute.Health);

            // Verify Health was deselected and Speed was selected
            expect(component.selectedVitalityAttribute()).toBe(Attribute.Speed);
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
});

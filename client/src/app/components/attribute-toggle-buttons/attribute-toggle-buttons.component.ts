import { CommonModule } from '@angular/common';
import { Component, WritableSignal, computed, inject, signal } from '@angular/core';
import { DiceComponent } from '@app/components/dice/dice.component';
import { ATTRIBUTE_BONUS, COMBAT_ATTRIBUTES, VITALITY_ATTRIBUTES } from '@app/constants/character-config.constants';
import { DiceTypeOverview } from '@app/enums/game.enum';
import { CharacterBuilderService } from '@app/services/character-builder/character-builder.service';
import { Attribute } from '@common/enums/attribute.enum';

@Component({
    selector: 'app-attribute-toggle-buttons',
    imports: [CommonModule, DiceComponent],
    templateUrl: './attribute-toggle-buttons.component.html',
    styleUrl: './attribute-toggle-buttons.component.scss',
})
export class AttributeToggleButtonsComponent {
    readonly attribute = Attribute;
    readonly diceType = DiceTypeOverview;

    readonly selectedVitalityAttribute = computed(() => this.selectedVitalityAttributeSignal());
    readonly selectedCombatAttribute = computed(() => this.selectedCombatAttributeSignal());
    readonly isCharacterLocked = computed(() => this.characterBuilderService.isCharacterLocked());
    readonly healthAttribute = computed(() => this.characterBuilderService.healthAttribute());
    readonly speedAttribute = computed(() => this.characterBuilderService.speedAttribute());
    readonly attackAttribute = computed(() => this.characterBuilderService.attackAttribute());
    readonly defenseAttribute = computed(() => this.characterBuilderService.defenseAttribute());

    private readonly characterBuilderService = inject(CharacterBuilderService);
    private readonly selectedVitalityAttributeSignal: WritableSignal<Attribute | null> = signal(Attribute.Health);
    private readonly selectedCombatAttributeSignal: WritableSignal<Attribute | null> = signal(Attribute.Attack);

    constructor() {
        this.initializeAttributes();
    }

    toggleVitalityAttribute(attribute: Attribute): void {
        if (this.characterBuilderService.isCharacterLocked() || !VITALITY_ATTRIBUTES.includes(attribute)) {
            return;
        }

        const currentSelected = this.selectedVitalityAttributeSignal();

        if (currentSelected === attribute) {
            this.deselectVitalityAttribute(attribute);
        } else {
            this.selectVitalityAttribute(attribute, currentSelected);
        }
    }

    toggleCombatAttribute(attribute: Attribute): void {
        if (this.characterBuilderService.isCharacterLocked() || !COMBAT_ATTRIBUTES.includes(attribute)) {
            return;
        }

        const currentSelected = this.selectedCombatAttributeSignal();

        if (currentSelected === attribute) {
            this.deselectCombatAttribute();
        } else {
            this.selectCombatAttribute(attribute);
        }
    }

    private initializeAttributes(): void {
        const currentModifier = this.characterBuilderService.attributeModifier();
        if (currentModifier !== null && COMBAT_ATTRIBUTES.includes(currentModifier)) {
            this.selectedCombatAttributeSignal.set(currentModifier);
        } else {
            this.selectCombatAttribute(Attribute.Attack);
        }

        if (!this.characterBuilderService.isVitalityAttributeSelected()) {
            this.selectVitalityAttribute(Attribute.Health, null);
        }
    }

    private deselectVitalityAttribute(attribute: Attribute): void {
        this.characterBuilderService.updateAttribute(attribute, this.characterBuilderService.attributes()[attribute] - ATTRIBUTE_BONUS);
        this.selectedVitalityAttributeSignal.set(null);
        this.characterBuilderService.setVitalityAttributeSelected(false);
    }

    private selectVitalityAttribute(newAttribute: Attribute, currentAttribute: Attribute | null): void {
        if (currentAttribute !== null) {
            this.characterBuilderService.updateAttribute(
                currentAttribute,
                this.characterBuilderService.attributes()[currentAttribute] - ATTRIBUTE_BONUS,
            );
        }

        this.selectedVitalityAttributeSignal.set(newAttribute);
        this.characterBuilderService.updateAttribute(newAttribute, this.characterBuilderService.attributes()[newAttribute] + ATTRIBUTE_BONUS);
        this.characterBuilderService.setVitalityAttributeSelected(true);
    }

    private deselectCombatAttribute(): void {
        this.selectedCombatAttributeSignal.set(null);
        this.characterBuilderService.setAttributeModifier(null);
    }

    private selectCombatAttribute(attribute: Attribute): void {
        this.selectedCombatAttributeSignal.set(attribute);
        this.characterBuilderService.setAttributeModifier(attribute);
    }
}

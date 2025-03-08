import { CommonModule } from '@angular/common';
import { Component, WritableSignal, computed, inject, signal } from '@angular/core';
import { CharacterBuilderService } from '@app/services/character/character-builder.service';
import { ATTRIBUTE_BONUS } from '@app/shared/constants/avatars.constant';
import { Attribute } from '@common/enums/attribute.enum';

const VITALITY_ATTRIBUTES = [Attribute.Health, Attribute.Speed];
const COMBAT_ATTRIBUTES = [Attribute.Attack, Attribute.Defense];

enum DiceTypeOverview {
    None = 'none',
    D4 = 'd4',
    D6 = 'd6',
    Unknown = 'unknown',
}

@Component({
    selector: 'app-attribute-toggle-buttons',
    imports: [CommonModule],
    templateUrl: './attribute-toggle-buttons.component.html',
    styleUrl: './attribute-toggle-buttons.component.scss',
})
export class AttributeToggleButtonsComponent {
    readonly attribute = Attribute;
    readonly diceType = DiceTypeOverview;
    readonly characterBuilderService = inject(CharacterBuilderService);

    readonly selectedVitalityAttributeSignal: WritableSignal<Attribute | null> = signal(null);
    readonly selectedCombatAttributeSignal: WritableSignal<Attribute | null> = signal(null);

    readonly selectedVitalityAttribute = computed(() => this.selectedVitalityAttributeSignal());
    readonly selectedCombatAttribute = computed(() => this.selectedCombatAttributeSignal());

    readonly attackDiceClass = computed(() => {
        const selectedAttribute = this.selectedCombatAttribute();
        if (selectedAttribute === null) return DiceTypeOverview.Unknown;
        return selectedAttribute === Attribute.Attack ? DiceTypeOverview.D6 : DiceTypeOverview.D4;
    });

    readonly defenseDiceClass = computed(() => {
        const selectedAttribute = this.selectedCombatAttribute();
        if (selectedAttribute === null) return DiceTypeOverview.Unknown;
        return selectedAttribute === Attribute.Defense ? DiceTypeOverview.D6 : DiceTypeOverview.D4;
    });

    constructor() {
        this.initializeAttributes();
    }

    toggleVitalityAttribute(attribute: Attribute): void {
        if (this.characterBuilderService.isCharacterLocked()) return;
        if (!VITALITY_ATTRIBUTES.includes(attribute)) return;

        const currentSelected = this.selectedVitalityAttributeSignal();

        if (currentSelected === attribute) {
            this.deselectVitalityAttribute(attribute);
        } else {
            this.selectVitalityAttribute(attribute, currentSelected);
        }
    }

    toggleCombatAttribute(attribute: Attribute): void {
        if (this.characterBuilderService.isCharacterLocked()) return;
        if (!COMBAT_ATTRIBUTES.includes(attribute)) return;

        const currentSelected = this.selectedCombatAttributeSignal();

        if (currentSelected === attribute) {
            this.selectedCombatAttributeSignal.set(null);
            this.characterBuilderService.setAttributeModifier(null);
        } else {
            this.selectedCombatAttributeSignal.set(attribute);
            this.characterBuilderService.setAttributeModifier(attribute);
        }
    }

    isAttributeSelected(attribute: Attribute): boolean {
        return attribute === this.selectedVitalityAttribute() || attribute === this.selectedCombatAttribute();
    }

    private initializeAttributes(): void {
        const currentModifier = this.characterBuilderService.attributeModifier();
        if (currentModifier !== null && COMBAT_ATTRIBUTES.includes(currentModifier)) {
            this.selectedCombatAttributeSignal.set(currentModifier);
            this.characterBuilderService.setAttributeModifier(currentModifier);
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
}

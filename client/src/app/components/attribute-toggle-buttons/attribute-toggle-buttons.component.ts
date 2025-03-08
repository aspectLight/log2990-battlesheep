import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { CharacterBuilderService } from '@app/services/character/character-builder.service';
import { ATTRIBUTE_BONUS } from '@app/shared/constants/avatars.constant';
import { Attribute } from '@common/enums/attribute.enum';

@Component({
    selector: 'app-attribute-toggle-buttons',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './attribute-toggle-buttons.component.html',
    styleUrl: './attribute-toggle-buttons.component.scss',
})
export class AttributeToggleButtonsComponent implements OnInit {
    readonly characterBuilderService = inject(CharacterBuilderService);

    readonly attribute = Attribute;

    selectedVitalityAttribute: Attribute | null = null;
    selectedCombatAttribute: Attribute | null = null;

    ngOnInit(): void {
        const currentModifier = this.characterBuilderService.attributeModifier();
        if (currentModifier === Attribute.Attack || currentModifier === Attribute.Defense) {
            this.selectedCombatAttribute = currentModifier;
            this.characterBuilderService.setAttributeModifier(currentModifier);
        }
    }

    toggleVitalityAttribute(attribute: Attribute): void {
        if (this.characterBuilderService.isCharacterLocked()) return;
        if (attribute !== Attribute.Health && attribute !== Attribute.Speed) return;

        if (this.selectedVitalityAttribute === attribute) {
            this.characterBuilderService.updateAttribute(attribute, this.characterBuilderService.attributes()[attribute] - ATTRIBUTE_BONUS);
            this.selectedVitalityAttribute = null;
            this.characterBuilderService.setVitalityAttributeSelected(false);
        } else {
            if (this.selectedVitalityAttribute !== null) {
                this.characterBuilderService.updateAttribute(
                    this.selectedVitalityAttribute,
                    this.characterBuilderService.attributes()[this.selectedVitalityAttribute] - ATTRIBUTE_BONUS,
                );
            }

            this.selectedVitalityAttribute = attribute;
            this.characterBuilderService.updateAttribute(attribute, this.characterBuilderService.attributes()[attribute] + ATTRIBUTE_BONUS);
            this.characterBuilderService.setVitalityAttributeSelected(true);
        }
    }

    toggleCombatAttribute(attribute: Attribute): void {
        if (this.characterBuilderService.isCharacterLocked()) return;
        if (attribute !== Attribute.Attack && attribute !== Attribute.Defense) return;

        if (this.selectedCombatAttribute === attribute) {
            this.selectedCombatAttribute = null;
            this.characterBuilderService.setAttributeModifier(null);
        } else {
            this.selectedCombatAttribute = attribute;
            this.characterBuilderService.setAttributeModifier(attribute);
        }
    }

    isAttributeSelected(attribute: Attribute): boolean {
        return attribute === this.selectedVitalityAttribute || attribute === this.selectedCombatAttribute;
    }
}

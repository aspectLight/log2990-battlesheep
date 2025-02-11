import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ATTRIBUTE_DETAILS } from '@app/constants/attribute-maps.constant';
import { Attribute } from '@app/interfaces/character.interface';

@Component({
    selector: 'app-two-option-selection',
    imports: [],
    templateUrl: './two-option-selection.component.html',
    styleUrl: './two-option-selection.component.scss',
})
export class TwoOptionSelectionComponent {
    @Input() option1: Attribute;
    @Input() option2: Attribute;
    @Input() selectedOption: Attribute | null = null;
    @Input() isDisabled = true;

    @Output() activeOption = new EventEmitter<Attribute>();

    getTooltip(attribute: Attribute): string {
        return ATTRIBUTE_DETAILS[attribute].description;
    }

    getIconPath(attribute: Attribute): string {
        return ATTRIBUTE_DETAILS[attribute].iconUrl;
    }

    onSelect(option: Attribute): void {
        this.activeOption.emit(option);
    }
}

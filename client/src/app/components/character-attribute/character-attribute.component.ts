import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { AttributeDetails } from '@common/interfaces/character';

@Component({
    selector: 'app-character-attribute',
    imports: [CommonModule],
    templateUrl: './character-attribute.component.html',
    styleUrl: './character-attribute.component.scss',
})
export class CharacterAttributeComponent {
    @Input() attributeDetails: AttributeDetails;
    @Input() value: number;
    @Input() isSelected: boolean | null;
}

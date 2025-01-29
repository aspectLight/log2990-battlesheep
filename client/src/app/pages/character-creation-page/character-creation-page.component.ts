import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CharacterCreationHelper } from '@app/classes/character-creation-helper';
import { AvatarSelectionComponent } from '@app/components/avatar-selection/avatar-selection.component';
import { ErrorMessageComponent } from '@app/components/error-message/error-message.component';
import { ATTRIBUTE_DESCRIPTIONS, BUTTON_TITLES, CHARACTER_NAME_VALIDATORS } from '@app/constants/character-creation.constant';
import { ERROR_MESSAGES } from '@app/constants/error-messages.constant';
import { ROUTES } from '@app/constants/routes.constants';
import { Character } from '@app/interfaces/character';
import { SessionStateService } from '@app/services/session-state.service';
import { addLeadingSlash } from '@app/util/route.util';

@Component({
    selector: 'app-character-creation-page',
    imports: [AvatarSelectionComponent, ReactiveFormsModule, CommonModule, ErrorMessageComponent],
    templateUrl: './character-creation-page.component.html',
    styleUrl: './character-creation-page.component.scss',
})
export class CharacterCreationPageComponent implements OnInit, OnDestroy {
    character = signal<Character>(this.characterCreation.initCharacter());

    characterForm: FormGroup;

    attributeDescriptions = ATTRIBUTE_DESCRIPTIONS;
    errorMessages = ERROR_MESSAGES;
    buttonTitles = BUTTON_TITLES;

    selectedBonus: 'health' | 'speed' | null = null;
    selectedChoice: 'defense' | 'attack' | null = null;

    confirmed = false;

    constructor(
        private characterCreation: CharacterCreationHelper,
        private fb: FormBuilder,
        private router: Router,
        private sessionStateService: SessionStateService,
    ) {
        this.initializeForm();
        this.setupNameValueChanges();
    }

    ngOnInit(): void {
        const savedCharacter = this.sessionStateService.getCharacter();
        if (savedCharacter) {
            this.character.set(savedCharacter);
        }
    }

    ngOnDestroy(): void {
        this.sessionStateService.saveCharacter(this.character());
    }

    onAvatarSelected(avatarId: string): void {
        this.updateCharacter((character) => this.characterCreation.setCharacterImage(character, avatarId));
    }

    assignBonus(attribute: 'health' | 'speed'): void {
        if (this.selectedBonus === attribute) {
            this.removeBonus(attribute);
        } else {
            this.deselectPreviousBonus();
            this.applyBonus(attribute, 2);
        }
    }

    assignChoice(choice: 'attack' | 'defense'): void {
        if (this.selectedChoice === choice) {
            this.selectedChoice = null;
        } else {
            this.selectedChoice = choice;
            this.updateCharacter((character) => this.characterCreation.setChoice(character, choice));
        }
    }

    onConfirmCharacter(): void {
        if (this.selectedBonus && !this.characterForm.invalid) {
            this.confirmed = true;
            this.disableNameInput();
        } else {
            this.confirmed = false;
        }
    }

    onStartSession(): void {
        this.router.navigate([addLeadingSlash(ROUTES.waitingRoom)]);
    }

    onReturn(): void {
        this.router.navigate([addLeadingSlash(ROUTES.home)]);
    }

    get name() {
        return this.characterForm.get('name');
    }

    private disableNameInput(): void {
        this.characterForm.get('name')?.disable();
    }

    private updateCharacter(updateFn: (character: Character) => Character): void {
        const updatedCharacter = updateFn(this.character());
        this.character.set(updatedCharacter);
    }

    private applyBonus(attribute: 'health' | 'speed', bonus: number): void {
        const currentValue = this.character().attributes[attribute];
        this.updateAttribute(attribute, currentValue + bonus);
        this.selectedBonus = attribute;
    }

    private removeBonus(attribute: 'health' | 'speed'): void {
        const currentValue = this.character().attributes[attribute];
        this.updateAttribute(attribute, currentValue - 2);
        this.selectedBonus = null;
    }

    private deselectPreviousBonus(): void {
        if (this.selectedBonus) {
            this.removeBonus(this.selectedBonus);
        }
    }

    private updateAttribute(attribute: keyof Character['attributes'], value: number): void {
        this.updateCharacter((character) => this.characterCreation.setAttribute(character, attribute, value));
    }

    private initializeForm(): void {
        this.characterForm = this.fb.group({
            name: [{ value: '', disabled: this.confirmed }, CHARACTER_NAME_VALIDATORS],
        });
    }

    private setupNameValueChanges(): void {
        this.characterForm.get('name')?.valueChanges.subscribe((name) => {
            if (this.characterForm.valid) {
                this.updateCharacterName(name);
            }
        });
    }

    private updateCharacterName(name: string): void {
        this.updateCharacter((character) => this.characterCreation.setCharacterName(character, name));
    }

    getObjectKeys(obj: Character['attributes']): (keyof Character['attributes'])[] {
        return Object.keys(obj) as (keyof Character['attributes'])[];
    }
}

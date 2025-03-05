import { computed, Injectable, signal } from '@angular/core';
import { NAME_MAX_LENGTH, NAME_MIN_LENGTH } from '@shared/constants/validation/name.constants';
import { Attribute } from '@shared/enums/attribute.enum';
import { Avatar } from '@shared/enums/avatar.enum';
import { CharacterCreation } from '@shared/interfaces/character.interface';

const NAME_VALIDATION = {
    minLength: NAME_MIN_LENGTH,
    maxLength: NAME_MAX_LENGTH,
    pattern: /^[a-zA-Z0-9 _-]+$/,
} as const;

@Injectable({
    providedIn: 'root',
})
export class CharacterBuilderService {
    readonly name = computed(() => this.characterSignal().name);
    readonly avatar = computed(() => this.characterSignal().avatar);
    readonly attributeModifier = computed(() => this.characterSignal().attributeModifier);

    readonly healthAttribute = computed(() => this.characterSignal().attributes[Attribute.Health]);
    readonly speedAttribute = computed(() => this.characterSignal().attributes[Attribute.Speed]);
    readonly attackAttribute = computed(() => this.characterSignal().attributes[Attribute.Attack]);
    readonly defenseAttribute = computed(() => this.characterSignal().attributes[Attribute.Defense]);

    readonly attributes = computed(() => this.characterSignal().attributes);
    readonly isCharacterLocked = computed(() => this.isCharacterLockedSignal());

    readonly isNameValid = computed(() => this.validateName(this.name()));
    readonly isVitalityAttributeSelected = computed(() => this.isVitalityAttributeSelectedSignal());
    readonly isCombatAttributeSelected = computed(() => this.isCombatAttributeSelectedSignal());
    readonly isCharacterValid = computed(() => this.isNameValid() && this.isVitalityAttributeSelected() && this.isCombatAttributeSelected());

    private readonly isCharacterLockedSignal = signal<boolean>(false);
    private readonly isVitalityAttributeSelectedSignal = signal<boolean>(false);
    private readonly isCombatAttributeSelectedSignal = signal<boolean>(false);
    private readonly defaultAttributeValue = 4;

    private readonly characterSignal = signal<CharacterCreation>(this.createDefaultCharacter());

    getCurrentCharacter(): CharacterCreation {
        return this.characterSignal();
    }

    createCharacter(name: string, avatar: Avatar): CharacterCreation {
        if (this.isCharacterLocked()) return this.characterSignal();

        const character: CharacterCreation = {
            name,
            avatar,
            attributes: {
                [Attribute.Health]: this.defaultAttributeValue,
                [Attribute.Speed]: this.defaultAttributeValue,
                [Attribute.Attack]: this.defaultAttributeValue,
                [Attribute.Defense]: this.defaultAttributeValue,
            },
            attributeModifier: null,
        };

        this.characterSignal.set(character);
        return character;
    }

    updateAttribute(attribute: Attribute, value: number): void {
        if (this.isCharacterLocked()) return;

        this.characterSignal.update((currentCharacter) => {
            return {
                ...currentCharacter,
                attributes: {
                    ...currentCharacter.attributes,
                    [attribute]: value,
                },
            };
        });
    }

    setAttributeModifier(attribute: Attribute | null): void {
        if (this.isCharacterLocked()) return;

        this.characterSignal.update((currentCharacter) => {
            return {
                ...currentCharacter,
                attributeModifier: attribute,
            };
        });

        this.isCombatAttributeSelectedSignal.set(attribute !== null);
    }

    setVitalityAttributeSelected(isSelected: boolean): void {
        if (this.isCharacterLocked()) return;
        this.isVitalityAttributeSelectedSignal.set(isSelected);
    }

    updateAvatar(avatar: Avatar): void {
        if (this.isCharacterLocked()) return;

        this.characterSignal.update((currentCharacter) => {
            return {
                ...currentCharacter,
                avatar,
            };
        });
    }

    updateName(name: string): void {
        if (this.isCharacterLocked()) return;

        this.characterSignal.update((currentCharacter) => {
            return {
                ...currentCharacter,
                name,
            };
        });
    }

    lockCharacter(): void {
        if (!this.isCharacterValid()) return;
        this.isCharacterLockedSignal.set(true);
    }

    unlockCharacter(): void {
        this.isCharacterLockedSignal.set(false);
    }

    resetCharacter(): void {
        this.characterSignal.set(this.createDefaultCharacter());
        this.isCharacterLockedSignal.set(false);
        this.isVitalityAttributeSelectedSignal.set(false);
        this.isCombatAttributeSelectedSignal.set(false);
    }

    private validateName(name: string): boolean {
        return name.length >= NAME_VALIDATION.minLength && name.length <= NAME_VALIDATION.maxLength && NAME_VALIDATION.pattern.test(name);
    }

    private createDefaultCharacter(): CharacterCreation {
        return {
            name: '',
            avatar: Avatar.BlueArcher,
            attributes: {
                [Attribute.Health]: this.defaultAttributeValue,
                [Attribute.Speed]: this.defaultAttributeValue,
                [Attribute.Attack]: this.defaultAttributeValue,
                [Attribute.Defense]: this.defaultAttributeValue,
            },
            attributeModifier: null,
        };
    }
}

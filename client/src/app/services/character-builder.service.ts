import { computed, Injectable, signal } from '@angular/core';
import { BASE_ATTRIBUTE_POINTS, CHARACTER_NAME_CONSTRAINTS } from '@app/constants/character-config.constants';
import { AttributeMap, CharacterSessionBuilder } from '@app/interfaces/player.interface';
import { CharacterCreationParams } from '@app/model/character';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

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
    private readonly characterSignal = signal<CharacterSessionBuilder>(this.createDefaultCharacter());

    getCurrentCharacter(): CharacterSessionBuilder {
        return this.characterSignal();
    }

    getCharacterCreationParams(playerId: string): CharacterCreationParams {
        const character = this.getCurrentCharacter();
        if (!character) {
            throw new Error('Character data is missing');
        }
        return {
            playerId,
            name: character.name,
            avatar: character.avatar,
            attributeModifier: character.attributeModifier || Attribute.Health,
            attributes: character.attributes,
        };
    }

    createCharacter(name: string, avatar: Avatar): CharacterSessionBuilder {
        if (this.isCharacterLocked()) return this.characterSignal();

        const character: CharacterSessionBuilder = {
            name,
            avatar,
            attributes: this.createDefaultAttributes(),
            attributeModifier: null,
        };

        this.characterSignal.set(character);
        return character;
    }

    updateAttribute(attribute: Attribute, value: number): void {
        if (this.isCharacterLocked()) return;

        this.characterSignal.update((currentCharacter) => ({
            ...currentCharacter,
            attributes: {
                ...currentCharacter.attributes,
                [attribute]: value,
            },
        }));
    }

    setAttributeModifier(attribute: Attribute | null): void {
        if (this.isCharacterLocked()) return;

        this.characterSignal.update((currentCharacter) => ({
            ...currentCharacter,
            attributeModifier: attribute,
        }));

        this.isCombatAttributeSelectedSignal.set(attribute !== null);
    }

    setVitalityAttributeSelected(isSelected: boolean): void {
        if (this.isCharacterLocked()) return;
        this.isVitalityAttributeSelectedSignal.set(isSelected);
    }

    updateAvatar(avatar: Avatar): void {
        if (this.isCharacterLocked()) return;

        this.characterSignal.update((currentCharacter) => ({
            ...currentCharacter,
            avatar,
        }));
    }

    updateName(name: string): void {
        if (this.isCharacterLocked()) return;

        this.characterSignal.update((currentCharacter) => ({
            ...currentCharacter,
            name,
        }));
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
        return (
            name.length >= CHARACTER_NAME_CONSTRAINTS.minLength &&
            name.length <= CHARACTER_NAME_CONSTRAINTS.maxLength &&
            CHARACTER_NAME_CONSTRAINTS.pattern.test(name)
        );
    }

    private createDefaultAttributes(): AttributeMap {
        const attributes = {} as AttributeMap;
        const attributeKeys = Object.values(Attribute);

        attributeKeys.forEach((key) => {
            attributes[key] = BASE_ATTRIBUTE_POINTS;
        });

        return attributes;
    }

    private createDefaultCharacter(): CharacterSessionBuilder {
        return {
            name: '',
            avatar: Avatar.BlueArcher,
            attributes: this.createDefaultAttributes(),
            attributeModifier: null,
        };
    }
}

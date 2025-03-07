import { Component, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { AttributeToggleButtonsComponent } from '@app/components/attribute-toggle-buttons/attribute-toggle-buttons.component';
import { AvatarSelectionComponent } from '@app/components/avatar-selection/avatar-selection.component';
import { CharacterMetadataInputComponent } from '@app/components/character-metadata-input/character-metadata-input.component';
import { CharacterBuilderService } from '@app/services/character/character-builder.service';
import { GameSessionService } from '@app/services/game/session/game-session.service';
import { ROUTES } from '@app/shared/constants/routes.constants';

@Component({
    selector: 'app-character-creation-page',
    imports: [AvatarSelectionComponent, CharacterMetadataInputComponent, AttributeToggleButtonsComponent],
    templateUrl: './character-creation-page.component.html',
    styleUrl: './character-creation-page.component.scss',
})
export class CharacterCreationPageComponent implements OnDestroy {
    readonly isCharacterLocked = this.characterBuilderService.isCharacterLocked;
    readonly isCharacterValid = this.characterBuilderService.isCharacterValid;

    constructor(
        private readonly characterBuilderService: CharacterBuilderService,
        private readonly gameSessionService: GameSessionService,
        private readonly router: Router,
    ) {}

    onReturn(): void {
        this.router.navigate([ROUTES.games]);
    }

    createCharacter(): void {
        this.characterBuilderService.lockCharacter();

        const character = this.characterBuilderService.getCurrentCharacter();
        this.gameSessionService.setCharacterCreation(character);

        this.router.navigate([ROUTES.waitingRoom]);
    }

    ngOnDestroy(): void {
        this.characterBuilderService.resetCharacter();
        this.gameSessionService.resetCharacterCreation();
    }
}

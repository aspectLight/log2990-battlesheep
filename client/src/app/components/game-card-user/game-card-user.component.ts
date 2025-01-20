import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { Router } from '@angular/router';
import { GameCardComponent } from '@app/components/game-card/game-card.component';
import { ROUTES } from '@app/constants/routes.constants';
import { addLeadingSlash } from '@app/util/route.util';
import { GameBlueprintDTO } from '@common/dtos/game/game-blueprint.dto';

@Component({
    selector: 'app-game-card-user',
    imports: [GameCardComponent, CommonModule],
    templateUrl: './game-card-user.component.html',
    styleUrl: './game-card-user.component.scss',
})
export class GameCardUserComponent {
    @Input() gameBlueprint: GameBlueprintDTO;
    constructor(private router: Router) {}

    onRedirectToCreateGamePage(): void {
        const path = `${ROUTES.createGame}/${this.gameBlueprint.gameMetadata.id}`;
        this.router.navigate([addLeadingSlash(path)]);
    }
}

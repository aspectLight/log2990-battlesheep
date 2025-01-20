import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { GameCardComponent } from '@app/components/game-card/game-card.component';
import { ROUTES } from '@app/constants/routes.constants';
import { GameManagementService } from '@app/services/game-management.service';
import { addLeadingSlash } from '@app/util/route.util';
import { GameBlueprintDTO } from '@common/dtos/game/game-blueprint.dto';

@Component({
    selector: 'app-game-card-admin',
    imports: [GameCardComponent, CommonModule, MatIconModule],
    templateUrl: './game-card-admin.component.html',
    styleUrl: './game-card-admin.component.scss',
})
export class GameCardAdminComponent {
    @Input() gameBlueprint: GameBlueprintDTO;
    @Output() markGameAsDeleted = new EventEmitter<string>();

    constructor(
        private router: Router,
        private gameManagementService: GameManagementService,
    ) {}

    onMarkGameAsDeleted(): void {
        this.markGameAsDeleted.emit(this.gameBlueprint.gameMetadata.id);
    }

    onToggleVisibility(): void {
        this.gameManagementService.toggleVisibility(this.gameBlueprint.gameMetadata.id).subscribe({});
    }

    onNavigateToEditPage(): void {
        const path = `${ROUTES.admin.editGame}/${this.gameBlueprint.gameMetadata.id}`;
        this.router.navigate([addLeadingSlash(path)]);
    }
}

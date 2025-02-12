import { CommonModule } from '@angular/common';
import { AfterViewInit, ChangeDetectorRef, Component, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { CanvasComponent } from '@app/components/canvas/canvas.component';
import { DraggableItemsListComponent } from '@app/components/draggable-items-list/draggable-items-list.component';
import { TilePickerComponent } from '@app/components/tile-picker/tile-picker.component';
import { CHARACTER_NAME_VALIDATORS } from '@app/constants/character-creation.constant';
import { DraggableItem, ItemDeletionEvent, ItemDragEvent, mockMap } from '@app/constants/edition-view.constant';
import { EditionViewPageService } from '@app/services/edition-view-page.service';
import { GameManagementService } from '@app/services/game-management.service';
import { GameDto } from '@common/dto/game.dto';
import { GameMode, GameSize } from '@common/enums/game';
import { BoardError, BoardErrorsList } from '@common/interfaces/map-grid.interface';

@Component({
    selector: 'app-edition-view-page',
    imports: [CommonModule, CanvasComponent, TilePickerComponent, DraggableItemsListComponent, ReactiveFormsModule],
    templateUrl: './edition-view-page.component.html',
    styleUrls: ['./edition-view-page.component.scss'],
})
export class EditionViewPageComponent implements AfterViewInit {
    @ViewChild(CanvasComponent) canvasComponent!: CanvasComponent;

    itemDragEvent: ItemDragEvent | null = null;
    itemDeletionEvent: ItemDeletionEvent | null = null;
    draggableItems: DraggableItem[] | null = null;
    errorMessages: BoardErrorsList = [];
    game!: GameDto;

    isConfirmed = false;
    form!: FormGroup;
    errorMessage: string = '';

    private isEditMode = false;
    private gameId: string | null = null;

    constructor(
        private fb: FormBuilder,
        private route: ActivatedRoute,
        private gameService: GameManagementService,
        private cdRef: ChangeDetectorRef,
        private editionViewPageService: EditionViewPageService,
    ) {
        this.initializeForm();
        this.setupNameValueChanges();
    }

    ngAfterViewInit(): void {
        this.route.paramMap.subscribe((params) => {
            this.gameId = params.get('id');
            this.isEditMode = !!this.gameId;

            if (this.isEditMode && this.gameId) {
                this.gameService.getGame(this.gameId).subscribe((game: GameDto) => {
                    this.game = game;
                    this.cdRef.detectChanges();
                });
            } else {
                this.route.queryParams.subscribe((queryParams) => {
                    const selectedMode = queryParams['mode'] || GameMode.CAPTURE_THE_FLAG;
                    const selectedSize = queryParams['size'] || GameSize.SMALL_10x10;
                    this.game = {
                        name: 'Mon jeu de test',
                        mode: selectedMode,
                        mapSize: selectedSize,
                        map: mockMap,
                        description: 'Ceci est une description de test.',
                        mapImageUrl: 'assets/shared/images/map/mock_map.png',
                        visibility: true,
                    };

                    this.draggableItems = this.editionViewPageService.adjustDraggableItems(this.game);
                    this.cdRef.detectChanges();
                });
            }
        });
    }

    onDragCompletion(event: ItemDragEvent | null): void {
        if (event) {
            this.itemDragEvent = event;
        }
    }

    onDeletion(event: ItemDeletionEvent | null): void {
        if (event) {
            this.itemDeletionEvent = event;
        }
    }

    reset(): void {
        this.game = { ...this.game };
        this.draggableItems = this.editionViewPageService.adjustDraggableItems(this.game);
    
        this.form.reset({
            name: this.game.name,
            description: this.game.description,
          });
      }
    

    save(): void {
        const formErrorMessages: BoardError[] = this.validateForm();

        if (formErrorMessages.length > 0) {
            this.errorMessages = formErrorMessages;
            return;
        }

        this.handleCanvasValidation();
    }

    private validateForm(): BoardError[] {
        const TITLE_MAX_LENGTH = 40;
        const DESCRIPTION_MAX_LENGTH = 100;

        const formErrorMessages: BoardError[] = [];
        const nameControl = this.form.get('name');
        const descriptionControl = this.form.get('description');

        if (!nameControl || !nameControl.value || nameControl.value.trim().length === 0) {
            formErrorMessages.push('title is required');
        }
        if (!descriptionControl || !descriptionControl.value || descriptionControl.value.trim().length === 0) {
            formErrorMessages.push('description is required');
        }

        if (nameControl && nameControl.value && nameControl.value.length > TITLE_MAX_LENGTH) {
            formErrorMessages.push('title too long');
        }
        if (descriptionControl && descriptionControl.value && descriptionControl.value.length > DESCRIPTION_MAX_LENGTH) {
            formErrorMessages.push('description too long');
        }

        return formErrorMessages;
    }

    private handleCanvasValidation(): void {
        if (this.canvasComponent) {
            const boardErrors: BoardErrorsList = this.canvasComponent.isValid();
            if (boardErrors && boardErrors.length > 0) {
                this.errorMessages = boardErrors;
            } else {
                this.errorMessages = [];
                this.errorMessage = 'Sauvegarde réussie !';
            }
        } else {
            this.errorMessages = [];
            this.errorMessage = 'CanvasComponent is not available.';
        }
    }

    private initializeForm(): void {
        this.form = this.fb.group({
            name: [{ value: '', disabled: this.isConfirmed }, CHARACTER_NAME_VALIDATORS],
            description: [{ value: '', disabled: this.isConfirmed }, CHARACTER_NAME_VALIDATORS],
        });
    }

    private setupNameValueChanges(): void {
        this.form.get('name')?.valueChanges.subscribe((name) => {});
        this.form.get('description')?.valueChanges.subscribe((description) => {});
    }
}

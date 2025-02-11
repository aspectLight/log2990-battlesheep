import { CommonModule } from '@angular/common';
import { AfterViewInit, ChangeDetectorRef, Component, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { CanvasComponent } from '@app/components/canvas/canvas.component';
import { DraggableItemsListComponent } from '@app/components/draggable-items-list/draggable-items-list.component';
import { NameInputComponent } from '@app/components/name-input/name-input.component';
import { TilePickerComponent } from '@app/components/tile-picker/tile-picker.component';
import { CHARACTER_NAME_VALIDATORS } from '@app/constants/character-creation.constant';
import { BoardGrid, DraggableItem, ItemDeletionEvent, ItemDragEvent, mockBoard, BoardErrorsList} from '@app/constants/edition-view.constant';
import { EditionViewPageService } from '@app/services/edition-view-page.service';
import { GameManagementService } from '@app/services/game-management.service';
import { GameDto } from '@common/dto/game.dto';


@Component({
    selector: 'app-edition-view-page',
    // Add CommonModule here
    imports: [
      CommonModule,
      CanvasComponent, 
      TilePickerComponent, 
      DraggableItemsListComponent, 
      NameInputComponent, 
      ReactiveFormsModule
    ],
    templateUrl: './edition-view-page.component.html',
    styleUrls: ['./edition-view-page.component.scss'], // Note: ensure this is "styleUrls" (plural)
})
export class EditionViewPageComponent implements AfterViewInit {
    @ViewChild(CanvasComponent) canvasComponent!: CanvasComponent;

    itemDragEvent: ItemDragEvent | null = null;
    itemDeletionEvent: ItemDeletionEvent;
    draggableItems: DraggableItem[] | null;
    board: BoardGrid;

    isConfirmed = false;
    form: FormGroup;
    errorMessage: string = '';

    private isEditMode = false;
    private gameId: string | null = null;

    constructor(
        private fb: FormBuilder,
        private route: ActivatedRoute,
        private game: GameManagementService,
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
        });

        if (this.isEditMode && this.gameId) {
            this.game.getGame(this.gameId).subscribe((game: GameDto) => {
                this.board = {
                    mode: game.gameMode,
                    tiles: game.tiles,
                    items: game.items,
                    size: game.size,
                };
                this.cdRef.detectChanges();
            });
        } else {
            this.board = mockBoard;
            this.draggableItems = this.editionViewPageService.adjustDraggableItems(this.board);

            console.log('Available items:', this.draggableItems);
            this.cdRef.detectChanges();
        }
    }

    onDragCompletion(event: ItemDragEvent | null) {
        if (event) {
            this.itemDragEvent = event;
        }
    }

    onDeletion(event: ItemDeletionEvent | null) {
        if (event) {
            this.itemDeletionEvent = event;
        }
    }

    private initializeForm(): void {
        this.form = this.fb.group({
            name: [{ value: '', disabled: this.isConfirmed }, CHARACTER_NAME_VALIDATORS],
            description: [{ value: '', disabled: this.isConfirmed }, CHARACTER_NAME_VALIDATORS],
        });
    }

    private setupNameValueChanges(): void {
        this.form.get('name')?.valueChanges.subscribe((name) => {
            if (this.form.valid) {
                console.log('Name is valid');
            }
        });

        this.form.get('description')?.valueChanges.subscribe((description) => {
            if (this.form.valid) {
                console.log('Description is valid');
            }
        });
    }

    errorMessages: BoardErrorsList = [];

    save(): void {
      if (this.canvasComponent) {
        const boardErrors: BoardErrorsList = this.canvasComponent.isValid();
        if (boardErrors && boardErrors.length > 0) {
          this.errorMessages = boardErrors;
        } else {
          // If no errors, clear the list (or optionally set a success message)
          this.errorMessages = [];
          this.errorMessage = 'Sauvegarde réussie !';
        }
      } else {
        this.errorMessages = [];
        this.errorMessage = 'CanvasComponent is not available.';
      }
    }

    reset(): void {
        this.canvasComponent.reset();
    }

}

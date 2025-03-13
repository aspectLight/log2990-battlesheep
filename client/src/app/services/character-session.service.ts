import { Injectable, OnDestroy, Signal, computed, inject, signal } from '@angular/core';
import { Observable, Subject, catchError, map, throwError } from 'rxjs';

import { CharacterSessionBuilder } from '@app/interfaces/sprint2';
import { LobbyCreationParams } from '@app/model/lobby';
import { CompleteCharacterCreationRequestDto } from '@common/dto/session/requests/complete-character-creation.request';
import { Attribute } from '@common/enums/attribute.enum';
import { CharacterBuilderService } from './character-builder.service';
import { GameSelectionService } from './game-selection.service';
import { UserRoleService } from './user-role.service';
import { WaitingRoomStateManagerService } from './waiting-room-state-manager.service';
import { WaitingRoomSocketService } from './websockets/waiting-room-socket.service';

/**
 * Service to manage character session state and coordinate with waiting room services
 */
@Injectable({
    providedIn: 'root',
})
export class CharacterSessionService implements OnDestroy {
    readonly isLoading: Signal<boolean>;
    readonly errorMessage: Signal<string | null>;
    readonly hasRoom: Signal<boolean>;

    private readonly isLoadingSignal = signal<boolean>(false);
    private readonly errorMessageSignal = signal<string | null>(null);
    private readonly destroy$ = new Subject<void>();

    private readonly characterBuilderService = inject(CharacterBuilderService);
    private readonly gameSelectionService = inject(GameSelectionService);
    private readonly waitingRoomState = inject(WaitingRoomStateManagerService);
    private readonly waitingRoomSocketService = inject(WaitingRoomSocketService);
    private readonly userRoleService = inject(UserRoleService);

    constructor() {
        this.isLoading = this.isLoadingSignal.asReadonly();
        this.errorMessage = this.errorMessageSignal.asReadonly();
        this.hasRoom = computed(() => this.waitingRoomState.roomId() !== null);
    }

    /**
     * Returns the roomId from the waitingRoomState
     */
    get roomId(): Signal<string | null> {
        return this.waitingRoomState.roomId;
    }

    /**
     * Creates a room with the current character based on user role.
     * - If user is a creator, it creates a new room
     * - If user is a participant, it joins an existing room with character
     * @returns Observable that emits true if the operation was successful
     */
    createRoomWithCharacter(): Observable<boolean> {
        this.startLoading();

        try {
            if (this.userRoleService.isCreator()) {
                return this.createRoomAsCreator();
            }
            return this.joinRoomAsParticipant();
        } catch (error) {
            return this.handleValidationError(error);
        }
    }

    /**
     * Resets the service state
     */
    cleanup(): void {
        this.isLoadingSignal.set(false);
        this.errorMessageSignal.set(null);
        this.destroy$.next();
        this.destroy$.complete();
    }

    /**
     * Clean up resources on service destruction
     */
    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    /**
     * Creates a room as a creator with character and game template
     */
    private createRoomAsCreator(): Observable<boolean> {
        const { character, gameTemplateId } = this.validateCharacterAndGame();
        const roomParams = this.createRoomParamsFromCharacter(character, gameTemplateId);

        return this.waitingRoomState.createRoom(roomParams).pipe(
            map((success) => {
                if (!success) {
                    throw new Error('Failed to create room');
                }
                this.isLoadingSignal.set(false);
                return true;
            }),
            catchError((error) => this.handleRoomCreationError(error)),
        );
    }

    /**
     * Joins a room as a participant with character
     */
    private joinRoomAsParticipant(): Observable<boolean> {
        const character = this.validateCharacterOnly();
        const roomId = this.waitingRoomState.roomId();

        if (!roomId) {
            throw new Error('Room ID is missing for participant');
        }

        const request: CompleteCharacterCreationRequestDto = {
            roomId,
            playerName: character.name,
            playerAvatar: character.avatar,
            attributeModifier: character.attributeModifier || Attribute.Health,
            attributes: character.attributes,
        };

        return this.waitingRoomSocketService.completeCharacterCreation(request).pipe(
            map((response) => {
                if (!response.isJoined) {
                    throw new Error(`Failed to join room: ${response.reason}`);
                }
                this.isLoadingSignal.set(false);
                return true;
            }),
            catchError((error) => this.handleRoomCreationError(error)),
        );
    }

    /**
     * Starts the loading process and clears any previous errors
     */
    private startLoading(): void {
        this.isLoadingSignal.set(true);
        this.errorMessageSignal.set(null);
    }

    /**
     * Validates that both character and game template are available
     * @returns Object containing the character and game template ID
     * @throws Error if either character or game template is missing
     */
    private validateCharacterAndGame(): { character: CharacterSessionBuilder; gameTemplateId: string } {
        const gameTemplateId = this.gameSelectionService.getSelectedGameId();
        const character = this.validateCharacterOnly();
        return { character, gameTemplateId };
    }

    /**
     * Creates room creation parameters from character data
     * @param character The character data to use for room creation
     * @param gameTemplateId The game template ID
     * @returns Room creation parameters
     */
    private createRoomParamsFromCharacter(character: CharacterSessionBuilder, gameTemplateId: string): LobbyCreationParams {
        if (!character.name || !character.avatar || !character.attributes) {
            throw new Error('Incomplete character data');
        }
        const socketId = this.waitingRoomSocketService.getSocketId();
        if (!socketId) {
            throw new Error('Socket connection not established');
        }
        return {
            gameTemplateId,
            participant: {
                id: socketId,
                name: character.name,
                avatar: character.avatar,
                attributeModifier: character.attributeModifier || Attribute.Health,
                attributes: character.attributes,
            },
        };
    }

    /**
     * Handles errors during room creation
     * @param error The error that occurred
     * @returns Observable that throws the error
     */
    private handleRoomCreationError(error: unknown): Observable<boolean> {
        this.isLoadingSignal.set(false);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        this.errorMessageSignal.set(`Error creating room: ${errorMessage}`);
        return throwError(() => error);
    }

    /**
     * Handles validation errors
     * @param error The validation error
     * @returns Observable that throws the error
     */
    private handleValidationError(error: unknown): Observable<boolean> {
        this.isLoadingSignal.set(false);
        const errorMessage = error instanceof Error ? error.message : 'No game selected';
        this.errorMessageSignal.set(`Error creating room: ${errorMessage}`);
        return throwError(() => (error instanceof Error ? error : new Error(errorMessage)));
    }

    /**
     * Validates that the character exists
     * @returns The character data
     * @throws Error if character data is missing
     */
    private validateCharacterOnly(): CharacterSessionBuilder {
        const character = this.characterBuilderService.getCurrentCharacter();
        if (!character) {
            throw new Error('Character data is missing');
        }
        return character;
    }
}

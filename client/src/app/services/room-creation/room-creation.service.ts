import { inject, Injectable } from '@angular/core';
import { CHARACTER_ERROR_MESSAGES } from '@app/constants/character-errors.constants';
import { LobbyCreationParams } from '@app/interfaces/session/lobby.interface';
import { CharacterBuilderService } from '@app/services/character-builder/character-builder.service';
import { GameSelectionService } from '@app/services/game-selection/game-selection.service';
import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';
import { SessionStateService } from '@app/services/session-state/session-state.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { catchError, map, Observable, tap } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class RoomCreationService {
    private readonly characterBuilderService = inject(CharacterBuilderService);
    private readonly lobbyFacade = inject(LobbyFacadeService);
    private readonly gameSelection = inject(GameSelectionService);
    private readonly sessionState = inject(SessionStateService);

    createRoomWithCharacter(): Observable<boolean> {
        this.initializeSessionState();
        this.validateCharacterData();
        const lobbyParams = this.buildLobbyParams();

        return this.performRoomCreation(lobbyParams);
    }

    private initializeSessionState(): void {
        this.sessionState.setSessionLoading(true);
        this.sessionState.setSessionError(null);
        this.sessionState.setErrorReason(null);
    }

    private validateCharacterData(): void {
        const character = this.characterBuilderService.getCurrentCharacter();

        if (!character) {
            throw new Error(CHARACTER_ERROR_MESSAGES.missingData);
        }

        if (!character.avatar) {
            throw new Error(CHARACTER_ERROR_MESSAGES.noAvatarSelected);
        }

        const socketId = this.lobbyFacade.currentPlayerId();
        if (!socketId) {
            throw new Error(CHARACTER_ERROR_MESSAGES.socketIdMissing);
        }
    }

    private buildLobbyParams(): LobbyCreationParams {
        const gameTemplateId = this.gameSelection.getSelectedGameId();
        const character = this.characterBuilderService.getCurrentCharacter();
        const socketId = this.lobbyFacade.currentPlayerId();

        if (!character || !socketId) {
            throw new Error(CHARACTER_ERROR_MESSAGES.missingData);
        }

        const avatar = character.avatar as Avatar;

        return {
            gameTemplateId,
            participant: {
                id: socketId,
                name: character.name,
                avatar,
                // Using || instead of ?? here as we're performing boolean operations to check if any condition is true, not handling null/undefined cases
                // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
                attributeModifier: character.attributeModifier || Attribute.Health,
                attributes: character.attributes,
            },
        };
    }

    private performRoomCreation(lobbyParams: LobbyCreationParams): Observable<boolean> {
        return this.lobbyFacade.createRoom(lobbyParams).pipe(
            tap(() => this.sessionState.setSessionLoading(false)),
            catchError((error: Error) => {
                this.sessionState.setSessionLoading(false);
                this.sessionState.setSessionError(error.message);
                this.sessionState.processErrorReason(error.message);
                throw error;
            }),
            map(() => true),
        );
    }
}

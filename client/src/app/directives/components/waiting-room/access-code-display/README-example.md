# AccessCodeDisplayComponent Usage Example

This component displays an access code from the WaitingRoomService and allows users to copy it to the clipboard. It works in conjunction with the GameSessionService to manage room creation and access codes.

## Basic Usage

The component automatically handles room creation when connected to the server and uses the GameSessionService to manage game state:

```typescript
import { Component } from '@angular/core';
import { AccessCodeDisplayComponent } from '@app/components/access-code-display/access-code-display.component';
import { GameSessionService } from '@app/services/game/session/game-session.service';

@Component({
    selector: 'app-waiting-room',
    standalone: true,
    imports: [AccessCodeDisplayComponent],
    template: `
        <div class="waiting-room">
            <h2>Waiting Room</h2>
            <app-access-code-display></app-access-code-display>
        </div>
    `,
})
export class WaitingRoomComponent {
    constructor(private readonly gameSessionService: GameSessionService) {
        // Set the game ID before the access code display component is initialized
        this.gameSessionService.setGameId('game-123');
    }
}
```

## Component Features

The AccessCodeDisplayComponent:

1. Automatically connects to the server if not already connected
2. Creates a room when connected using game data from GameSessionService
3. Displays the access code when available
4. Provides copy-to-clipboard functionality
5. Syncs the access code with GameSessionService

## Service Integration

The component integrates with two main services:

1. GameSessionService:

    - Provides game ID and session management
    - Stores the access code
    - Manages connection state

2. WaitingRoomService:
    - Handles room creation
    - Manages room state
    - Provides access code updates

## Flow

1. Component initialization:

    ```typescript
    // In parent component
    this.gameSessionService.setGameId('game-123');
    ```

2. When AccessCodeDisplayComponent is initialized:
    - Checks connection status
    - Connects if necessary
    - Creates room using game ID from GameSessionService
    - Displays and syncs access code

## Notes

-   The component requires a game ID to be set in the GameSessionService before it can create a room
-   Character data is managed by the GameSessionService
-   The access code is automatically synced between WaitingRoomService and GameSessionService

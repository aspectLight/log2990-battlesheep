import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { DebugModeStateService } from '@app/services/debug-mode-state/debug-mode-state.service';

@Component({
    selector: 'app-debug-mode-indicator',
    imports: [CommonModule],
    templateUrl: './debug-mode-indicator.component.html',
    styleUrl: './debug-mode-indicator.component.scss',
})
export class DebugModeIndicatorComponent {
    readonly debugModeService = inject(DebugModeStateService);
    readonly isDebugModeEnabled = this.debugModeService.isDebugModeEnabled;
    readonly canToggleDebugMode = this.debugModeService.canToggleDebugMode;
}

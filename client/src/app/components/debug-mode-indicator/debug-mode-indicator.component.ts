import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { DebugModeStateService } from '@app/services/debug-mode-state/debug-mode-state.service';

@Component({
    selector: 'app-debug-mode-indicator',
    imports: [CommonModule],
    templateUrl: './debug-mode-indicator.component.html',
    styleUrl: './debug-mode-indicator.component.scss',
})
export class DebugModeIndicatorComponent {
    readonly isDebugModeEnabled = computed(() => this.debugModeService.isDebugModeEnabled());
    readonly canToggleDebugMode = computed(() => this.debugModeService.canToggleDebugMode());

    private readonly debugModeService = inject(DebugModeStateService);
}

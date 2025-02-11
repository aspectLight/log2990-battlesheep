import { NgModule } from '@angular/core';
import { PreventContextMenuDirective } from '@app/directives/prevent-context-menu.directive';
import { PreventDragDirective } from '@app/directives/prevent-drag.directive';
import { PreventTextSelectionDirective } from '@app/directives/prevent-text-selection.directive';
import { PreventZoomDirective } from '@app/directives/prevent-zoom.directive';

const modules = [PreventZoomDirective, PreventTextSelectionDirective, PreventDragDirective, PreventContextMenuDirective];

@NgModule({
    imports: [...modules],
    exports: [...modules],
})
export class GlobalDirectivesModule {}

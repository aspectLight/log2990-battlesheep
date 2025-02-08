import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';

@Injectable({
    providedIn: 'root',
})
export class NavigationHelper {
    router = inject(Router);

    navigateTo(route: string): void {
        this.router.navigate([this.addLeadingSlash(route)]);
    }

    private addLeadingSlash(path: string): string {
        return path.startsWith('/') ? path : `/${path}`;
    }
}

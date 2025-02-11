import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';

@Injectable({
    providedIn: 'root',
})
export class NavigationHelper {
    router = inject(Router);

    navigateTo(route: string, id?: string): void {
        console.log('Navigating to:', route);
        const url = id ? `${this.addLeadingSlash(route)}?id=${id}` : this.addLeadingSlash(route);
        this.router.navigate([url]);
    }

    private addLeadingSlash(path: string): string {
        return path.startsWith('/') ? path : `/${path}`;
    }
}

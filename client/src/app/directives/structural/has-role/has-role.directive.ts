import { Directive, Input, OnDestroy, OnInit, TemplateRef, ViewContainerRef, inject } from '@angular/core';
import { UserRole } from '@app/enums/connection.enum';
import { UserRoleService } from '@app/services/user-role/user-role.service';
import { Subscription } from 'rxjs';

@Directive({
    selector: '[appHasRole]',
})
export class HasRoleDirective implements OnInit, OnDestroy {
    private readonly viewContainer = inject(ViewContainerRef);
    private readonly templateRef = inject(TemplateRef<unknown>);
    private readonly userRoleService = inject(UserRoleService);
    private hasView = false;
    private role: UserRole = UserRole.Creator;
    private subscription?: Subscription;

    @Input()
    set appHasRole(role: UserRole | string) {
        this.role = typeof role === 'string' ? (role as UserRole) : role;
        this.updateView();
    }

    ngOnInit(): void {
        this.subscription = this.userRoleService.role$.subscribe(() => {
            this.updateView();
        });
    }

    ngOnDestroy(): void {
        this.subscription?.unsubscribe();
    }

    private updateView(): void {
        let hasAccess = false;

        if (this.role === UserRole.Creator) {
            hasAccess = this.userRoleService.isCreator();
        } else if (this.role === UserRole.Participant) {
            hasAccess = this.userRoleService.isParticipant();
        }

        if (hasAccess && !this.hasView) {
            this.viewContainer.createEmbeddedView(this.templateRef);
            this.hasView = true;
        } else if (!hasAccess && this.hasView) {
            this.viewContainer.clear();
            this.hasView = false;
        }
    }
}

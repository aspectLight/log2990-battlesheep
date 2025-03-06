import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { SocketService } from '@app/services/socket.service';
import { JoinSessionDto } from '@common/dtos/session/session.dto';

const ACCESS_CODE_PATTERN = /^\d{4}$/;

@Component({
    selector: 'app-join-page',
    imports: [FormsModule, CommonModule, ReactiveFormsModule],
    templateUrl: './join-page.component.html',
    styleUrl: './join-page.component.scss',
})
export class JoinPageComponent {
    joinForm = new FormGroup({
        accessCode: new FormControl<string>('', [Validators.required, Validators.pattern(ACCESS_CODE_PATTERN)]),
    });
    submitted = false;

    constructor(
        private socketService: SocketService,
        private router: Router,
    ) {}

    get accessCode() {
        return this.joinForm.get('accessCode');
    }

    submit() {
        this.submitted = true;
    }

    resetSubmission() {
        this.submitted = false;
    }

    submitForm() {
        this.submitted = true;

        if (this.joinForm.valid) {
            this.proceed();
        }
    }

    proceed() {
        const accessCode: string = (this.accessCode?.value ?? '').toString();

        const dto: JoinSessionDto = {
            sessionId: accessCode,
            playerName: 'Sami',
            playerAvatar: 'Naruto',
        };
        this.accessCode?.setErrors({ sessionNotFound: true });

        this.socketService.joinSession(dto);

        this.socketService.onSessionJoined().subscribe((response) => {
            if (response.success) {
                this.router.navigate(['/player-waiting-room', accessCode]);
            } else {
                this.accessCode?.setErrors({ errorJoiningSession: response.message });
            }
        });
    }
}

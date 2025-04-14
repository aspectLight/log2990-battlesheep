import { CommonModule } from '@angular/common';
import { Component, input, OnInit } from '@angular/core';
import { CONFETTI_PIECE_COUNT } from '@app/constants/confetti.constants';

@Component({
    selector: 'app-confetti',
    imports: [CommonModule],
    templateUrl: './confetti.component.html',
    styleUrl: './confetti.component.scss',
})
export class ConfettiComponent implements OnInit {
    active = input(false);
    confettiPieces: number[] = [];

    ngOnInit(): void {
        this.generateConfetti();
    }

    private generateConfetti(): void {
        this.confettiPieces = Array(CONFETTI_PIECE_COUNT)
            .fill(0)
            .map((_, index) => index);
    }
}

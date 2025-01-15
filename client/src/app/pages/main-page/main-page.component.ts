import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TeamMember } from '@app/interfaces/team-member.interface';
@Component({
    selector: 'app-main-page',
    templateUrl: './main-page.component.html',
    styleUrls: ['./main-page.component.scss'],
    imports: [RouterLink, CommonModule],
})
export class MainPageComponent {
    readonly title: string = 'Titre du jeux';
    readonly teamName: string = 'Équipe 111';
    readonly teamMembers: TeamMember[] = [
        { name: 'Jamoussi Ilyes' },
        { name: 'Luc Moulot' },
        { name: 'Hadi Younes' },
        { name: 'Rime Laalaj' },
        { name: 'Ahmed Sami Benabbou' },
    ];
}

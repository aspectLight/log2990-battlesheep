import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { SidebarComponent } from '@app/components/sidebar/sidebar.component';

@Component({
  selector: 'app-edition-page',
  imports: [SidebarComponent, CommonModule],
  templateUrl: './edition-page.component.html',
  styleUrl: './edition-page.component.scss'
})
export class EditionPageComponent {

}

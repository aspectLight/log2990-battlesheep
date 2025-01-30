import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { SidebarComponent } from '@app/components/sidebar/sidebar.component';
import { EditionTool } from '@app/interfaces/edition-tool';
import { Items } from '@app/interfaces/items';
import { Tile } from '@app/interfaces/tile';
import { Vec2 } from '@app/interfaces/vec2';

@Component({
  selector: 'app-edition-page',
  imports: [SidebarComponent, CommonModule],
  templateUrl: './edition-page.component.html',
  styleUrl: './edition-page.component.scss'
})
export class EditionPageComponent {
  
  selectedTool: EditionTool = {'type': 'none'};

  objects: Items = {
    "item1": 4,
    "item2": 4,
    "item3": 4,
    "item4": 4,
    "item5": 4,
    "randomn item": 1,
    "starting point": 4
  }

  sizeOfMap: number[] = [20,20];
  map: Tile[] = [];

  ngOnInit() {
    for(let i = 0; i < this.sizeOfMap[0]; i++){
      for(let j = 0; j < this.sizeOfMap[1]; j++){
        const tile: Tile = {
          position: { x: i, y: j },
          type: 'grass',
        };
        this.map.push(tile);
      }
    }
  }

  toggleTool(tool: string): void {
    switch (tool) {
      case 'wall':
        this.selectedTool.type = 'wall';
        break;
      case 'door':
        this.selectedTool.type = 'door';
        break;
      case 'water':
        this.selectedTool.type = 'water';
        break;
      case 'ice':
        this.selectedTool.type = 'ice';
        break;
    }
  }

  replaceTile(position: Vec2): void {
    const tile: Tile = {
      position: { x: position.x, y: position.y },
      type: 'water',
    };

    switch(this.selectedTool.type){
      case 'wall':
        tile.type = 'wall';
        break;
      case 'door':
        if(this.map[position.x * this.sizeOfMap[1] + position.y].type == 'door'){
          tile.type = 'door-opened';
        }
        else {
          tile.type = 'door';
        }
        break;
      case 'ice':
        tile.type = 'ice';
        break;
    }
    this.map[position.x * this.sizeOfMap[1] + position.y] =  tile;
  } 

  sendMapToServer(): void{}
}

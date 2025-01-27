import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { SidebarComponent } from '@app/components/sidebar/sidebar.component';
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
  isTool1Active: boolean = false;
  isTool2Active: boolean = false;
  isTool3Active: boolean = false;
  isTool4Active: boolean = false;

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
          type: "grass",
        };
        this.map.push(tile);
      }
    }
  }

  toggleTool(toolNumber: string): void {
    switch (toolNumber) {
      case '1':
        this.isTool1Active = !this.isTool1Active;
        this.isTool2Active = this.isTool3Active = this.isTool4Active = false;
        break;
      case '2':
        this.isTool2Active = !this.isTool2Active;
        this.isTool1Active = this.isTool3Active = this.isTool4Active = false;
        break;
      case '3':
        this.isTool3Active = !this.isTool3Active;
        this.isTool1Active = this.isTool2Active = this.isTool4Active = false;
        break;
      case '4':
        this.isTool4Active = !this.isTool4Active;
        this.isTool1Active = this.isTool2Active = this.isTool3Active = false;
        break;
    }
  }

  replaceTile(position: Vec2): void{
    const tile: Tile = {
      position: { x: position.x, y: position.y },
      type: "water",
    };
    if(this.isTool3Active){
      this.map[position.x * this.sizeOfMap[1] + position.y] =  tile;
    }
    else if(this.isTool1Active){
      tile.type = "wall";
      this.map[position.x * this.sizeOfMap[1] + position.y] =  tile;
    }
    else if(this.isTool2Active){
      tile.type = "door";
      this.map[position.x * this.sizeOfMap[1] + position.y] =  tile;
    }
    else if(this.isTool4Active){
      tile.type = "ice";
      this.map[position.x * this.sizeOfMap[1] + position.y] =  tile;
    }
  }

  sendMapToServer(): void{}
}

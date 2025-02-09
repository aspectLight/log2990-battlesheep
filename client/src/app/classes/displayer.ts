import { Injectable } from '@angular/core';
import { Rectangle } from '@app/interfaces/rectangle';

enum TileType {
    GRASS = '#4CAF50',
    WALL = '#808080',
    DOOR_OPEN = '#A0522D',
    DOOR_CLOSED = '#8B4513',
    WATER = '#0000FF',
    ICE = '#ADD8E6',
  }

@Injectable({
    providedIn: 'root',
})
export class Displayer {
    public isDrawing: boolean = false;
    private tileSize: number;
    private mapSize: number;
    tileGrid: Rectangle[][];
    
    private calculateTileSize(canvasSize: number, mapSize: number): void {
        this.tileSize = canvasSize / mapSize;
        this.mapSize = mapSize;
    }
    
    private initializeTileGrid(): Rectangle[][] {
        let tileGrid: Rectangle[][] = [];
        for (let y = 0; y < this.mapSize; y++) {
          const row: Rectangle[] = [];
          for (let x = 0; x < this.mapSize; x++) {
            let rectangle: Rectangle = {
                id: 0, 
                position: {x: x, y: y}, 
                width: this.tileSize, 
                height: this.tileSize,
                image: TileType.GRASS,
                type: "tile",
                inside: {type: "grass"} }
            row.push(rectangle);
          }
          tileGrid.push(row);
        }
        this.tileGrid = tileGrid;
        return tileGrid;
    }

    getTileGrid(): Rectangle[][]{return this.tileGrid;}

    initializeCanvas(canvas: HTMLCanvasElement, canvasSize: number, mapSize: number): CanvasRenderingContext2D | void{
        const context = canvas.getContext('2d');
        if (context) {
          canvas.width = canvasSize;
          canvas.height = canvasSize;
          this.calculateTileSize(canvasSize, mapSize);
          this.initializeTileGrid();
          this.drawMapGrid(context);
          return context;
        } else {
          console.error('Impossible de créer le contexte 2D du canvas.');
        }
    }
    
    private drawMapGrid(ctx: CanvasRenderingContext2D, mapObjects?: Rectangle[]): Rectangle[][] | void{
        let mapGrid: Rectangle[][] = this.initializeTileGrid();
        if (!ctx) { return; }
        for (let y = 0; y < this.mapSize; y++) {
          for (let x = 0; x < this.mapSize; x++) {
            this.drawRectangle(ctx, mapGrid[y][x]);
          }
        }
        mapObjects?.forEach(obj => {
          this.drawRectangle(ctx, obj);
        });
    }

    private drawObjectOnMap(ctx: CanvasRenderingContext2D, gameObject: Rectangle): void {
        if (!ctx) { return; }
        const img = new Image();
        img.src = gameObject.image;
        img.onload = () => {
          ctx!.drawImage(img, gameObject.position.x, gameObject.position.y, gameObject.width, gameObject.height);
        };
    }

    private drawTile(ctx: CanvasRenderingContext2D, tile: Rectangle): void {
        if (!ctx) { return; }
        ctx.fillStyle = tile.image;
        ctx.fillRect(tile.position.x * this.tileSize, tile.position.y * this.tileSize, this.tileSize, this.tileSize);
        ctx.strokeStyle = '#000';
        ctx.strokeRect(tile.position.x * this.tileSize, tile.position.y * this.tileSize, this.tileSize, this.tileSize);
    }

    drawDoor(ctx: CanvasRenderingContext2D, door: Rectangle): void {

    }

    redrawMap(ctx: CanvasRenderingContext2D): void {
        if (!ctx) { return; }
        ctx.clearRect(0, 0, this.mapSize, this.mapSize);
        this.drawMapGrid(ctx);
    }
    
    displayAvailableTools(toolsArray: Rectangle[]): void{};
    
    drawRectangle(ctx: CanvasRenderingContext2D, rectangle: Rectangle): number{
        if(rectangle.type === "tile"){this.drawTile(ctx, rectangle);}
        else if(rectangle.type === "item"){this.drawObjectOnMap(ctx, rectangle);}
        else if(rectangle.type === "door"){this.drawDoor(ctx, rectangle);}
        return 500;
    };//Tile et porte, return id ? (modification plus efficace de la map dans le serveur ?)
}
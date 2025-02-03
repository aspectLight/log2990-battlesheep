import { AfterViewInit, Component, ElementRef, HostListener, ViewChild } from '@angular/core';

enum Tool {
  WALL = 'wall',
  DOOR = 'door',
  WATER = 'water',
  ICE = 'ice',
}

enum TileType {
  GRASS = '#4CAF50',
  WALL = '#808080',
  DOOR_OPEN = '#A0522D',
  DOOR_CLOSED = '#8B4513',
  WATER = '#0000FF',
  ICE = '#ADD8E6',
}

interface MapSize {
  width: number;
  height: number;
}

interface DoorState {
  isOpen: boolean;
}

/**
 * Chaque GameObject possède deux URL d’image :
 * - image : en couleur
 * - grayscale : quand l'objet a ete deplacé
 *
 */
interface GameObject {
  id: number;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  image: string;
  grayscaleImage: string;
  moved?: boolean;
  templateId?: number;
}

@Component({
  selector: 'app-game-editor',
  templateUrl: './edition-page.component.html',
  styleUrls: ['./edition-page.component.scss']
})
export class EditionPageComponent implements AfterViewInit {

  @ViewChild('gameCanvas', { static: true }) gameCanvasRef: ElementRef<HTMLCanvasElement>;

  // à revoir
  @ViewChild('gameNameInput') gameNameInput!: ElementRef<HTMLInputElement>;
  @ViewChild('gameDescriptionInput') gameDescriptionInput!: ElementRef<HTMLTextAreaElement>;

  private ctx: CanvasRenderingContext2D | null = null;

  // Map
  private tileSize: number = 0;
  private mapSize: MapSize = { width: 10, height: 10 }; //à ne pas oublier : gerer le depot des objets sur 15x15 et 20x20
  private doorStates: DoorState[][] = [];
  private tileGrid: string[][] = [];

  public activeTool: Tool = Tool.WALL;
  public isDrawing: boolean = false;      //clic gauche
  private isRightDeleting: boolean = false; //clic droit

  public Tool = Tool;
  private readonly canvasSize: number = 550;

  // Verifier l'unicité du nom (pour l'instant) (fonctionnalite backend)
  public savedGames: string[] = [];

  // à revoir
  public startingPointsPlaced: boolean = true;
  public flagPlaced: boolean = true;

  // structure à revoir pour les objets de la sidebar
  public availableGameObjects: GameObject[] = [
    {
      id: 1,
      name: 'Potion de Force',
      x: 0,
      y: 0,
      width: 30,
      height: 30,
      image: 'https://png.pngtree.com/png-clipart/20190611/original/pngtree-magic-potions-png-image_3182125.jpg',
      grayscaleImage: 'https://static.vecteezy.com/ti/vecteur-libre/p1/10945136-flacon-vide-pour-potion-magique-pour-les-jeux-d-interface-utilisateur-illustrationle-d-un-bocal-en-verre-pour-liquide-vectoriel.jpg',
      moved: false
    },
    {
      id: 2,
      name: 'Bottes de Rapidité',
      x: 0,
      y: 0,
      width: 30,
      height: 30,
      image: 'https://thumbs.dreamstime.com/z/bottes-avec-ailes-caricature-%C3%A9l%C3%A9ment-de-jeu-vectoriel-sur-fond-blanc-dessin-anim%C3%A9-illustration-vectorielle-isol%C3%A9e-haute-304513160.jpg',
      grayscaleImage: 'https://www.carrelage-ciment.fr/526-large_default/gris-vert-carre-20-x-20-.jpg',
      moved: false
    },
    {
      id: 3,
      name: 'Bouclier de survie',
      x: 0,
      y: 0,
      width: 30,
      height: 30,
      image: 'https://img.freepik.com/vecteurs-premium/art-illustration-dessiner-illustration-pixel-personnage-icone-symbole-conception-concept-jeu-video-ensemble-bouclier_824268-672.jpg',
      grayscaleImage: 'https://img.freepik.com/vecteurs-premium/conception-pixel-art-icone-bouclier_273625-479.jpg',
      moved: false
    },
    {
      id: 4,
      name: 'Anneau magique',
      x: 0,
      y: 0,
      width: 30,
      height: 30,
      image: 'https://previews.123rf.com/images/ylivdesign/ylivdesign1707/ylivdesign170732868/83155000-bague-en-or-avec-ic%C3%B4ne-en-diamant-style-de-dessin-anim%C3%A9.jpg',
      grayscaleImage: 'https://thumbs.dreamstime.com/z/bague-en-diamant-d-une-ic%C3%B4ne-de-pierres-illustration-vecteur-ensemble-isolement-sur-le-fond-blanc-livre-coloriage-pour-les-198075735.jpg',
      moved: false
    },
    {
      id: 5,
      name: 'Epée',
      x: 0,
      y: 0,
      width: 30,
      height: 30,
      image: 'https://static.vecteezy.com/ti/vecteur-libre/p1/5593829-red-pixel-sword-icon-pixel-weapon-isolated-video-game-cartoon-sword-icon-vector-vectoriel.jpg',
      grayscaleImage: 'https://thumbs.dreamstime.com/z/ic%C3%B4ne-bleue-d-%C3%A9p%C3%A9e-de-pixel-arme-pixels-isol%C3%A9s-dessin-jeu-vid%C3%A9o-vecteur-201563624.jpg',
      moved: false
    },
    {
      id: 6,
      name: 'Cape fantome',
      x: 0,
      y: 0,
      width: 30,
      height: 30,
      image: 'https://img.freepik.com/vecteurs-premium/cape-illustration-pixel-art-cape-magique-pixelisee-icone-cape-magicien-magique-pixelisee_1038602-537.jpg',
      grayscaleImage: 'https://img.freepik.com/vecteurs-premium/cape-illustration-pixel-art-cape-magique-pixelisee-icone-cape-magicien-magique-pixelisee_1038602-538.jpg',
      moved: false
    },
  ];

  public gameObjects: GameObject[] = [];
  // dépôt initial
  public draggedObject: GameObject | null = null;

  // Pour attribuer un identifiant unique aux objets déposés (à revoir)
  private nextObjectId: number = 100;

  ngAfterViewInit(): void {
    this.initializeCanvas();
    this.setupCanvasDragAndDrop();
  }

  private initializeCanvas(): void {
    const canvas = this.gameCanvasRef.nativeElement;
    const context = canvas.getContext('2d');
    if (context) {
      this.ctx = context;
      canvas.width = this.canvasSize;
      canvas.height = this.canvasSize;
      this.calculateTileSize();
      this.initializeTileGrid();
      this.initializeDoorStates();
      this.drawMap();
    } else {
      console.error('Impossible de créer le contexte 2D du canvas.');
    }
  }

  // Init
  private initializeTileGrid(): void {
    this.tileGrid = [];
    for (let y = 0; y < this.mapSize.height; y++) {
      const row: string[] = [];
      for (let x = 0; x < this.mapSize.width; x++) {
        row.push(TileType.GRASS);
      }
      this.tileGrid.push(row);
    }
  }

  private initializeDoorStates(): void {
    this.doorStates = Array.from({ length: this.mapSize.height }, () =>
      Array.from({ length: this.mapSize.width }, () => ({ isOpen: false }))
    );
  }

  private calculateTileSize(): void {
    this.tileSize = this.canvasSize / this.mapSize.width;
  }

  private drawMap(): void {
    if (!this.ctx) { return; }
    for (let y = 0; y < this.mapSize.height; y++) {
      for (let x = 0; x < this.mapSize.width; x++) {
        this.drawTile(x, y, this.tileGrid[y][x]);
      }
    }
    this.gameObjects.forEach(obj => {
      this.drawGameObject(obj);
    });
  }

  private drawTile(x: number, y: number, color: string): void {
    if (!this.ctx) { return; }
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x * this.tileSize, y * this.tileSize, this.tileSize, this.tileSize);
    this.ctx.strokeStyle = '#000';
    this.ctx.strokeRect(x * this.tileSize, y * this.tileSize, this.tileSize, this.tileSize);
  }

  private drawGameObject(gameObject: GameObject): void {
    if (!this.ctx) { return; }
    const img = new Image();
    img.src = gameObject.image;
    img.onload = () => {
      this.ctx!.drawImage(img, gameObject.x, gameObject.y, gameObject.width, gameObject.height);
    };
  }

  public onMapSizeChange(event: Event): void {
    const selectElement = event.target as HTMLSelectElement;
    const newSize = parseInt(selectElement.value, 10);
    this.mapSize = { width: newSize, height: newSize };
    this.calculateTileSize();
    this.initializeTileGrid();
    this.initializeDoorStates();
    this.redrawCanvas();
  }

  //Gestion du canvas
  @HostListener('mousedown', ['$event'])
  onMouseDown(event: MouseEvent): void {
    if (event.target !== this.gameCanvasRef.nativeElement) { return; }
    const canvas = this.gameCanvasRef.nativeElement;
    const rect = canvas.getBoundingClientRect();
    const tileX = Math.floor((event.clientX - rect.left) / this.tileSize);
    const tileY = Math.floor((event.clientY - rect.top) / this.tileSize);
    if (event.button === 0) {
      if (!this.getObjectAtTile(tileX, tileY)) {
        this.isDrawing = true;
        this.applyTileAtEvent(event);
      }
    } else if (event.button === 2) {
      const obj = this.getObjectAtTile(tileX, tileY);
      if (obj) {
        this.gameObjects = this.gameObjects.filter(o => o.id !== obj.id);
        if (obj.templateId) {
          const available = this.availableGameObjects.find(o => o.id === obj.templateId);
          if (available) { available.moved = false; }
        }
        this.redrawCanvas();
      } else {
        this.isRightDeleting = true;
        this.removeTileAtEvent(event);
      }
      event.preventDefault();
    }
  }

  @HostListener('mousemove', ['$event'])
  onMouseMove(event: MouseEvent): void {
    if (this.isRightDeleting && (event.buttons & 2)) {
      this.removeTileAtEvent(event);
    } else if (this.isDrawing) {
      this.applyTileAtEvent(event);
    }
  }

  @HostListener('window:mouseup', ['$event'])
  onMouseUpWindow(event: MouseEvent): void {
    if (event.button === 2) { this.isRightDeleting = false; }
    this.isDrawing = false;
  }

  private applyTileAtEvent(event: MouseEvent): void {
    if (!this.ctx) { return; }
    const canvas = this.gameCanvasRef.nativeElement;
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor((event.clientX - rect.left) / this.tileSize);
    const y = Math.floor((event.clientY - rect.top) / this.tileSize);
    if (x < 0 || x >= this.mapSize.width || y < 0 || y >= this.mapSize.height) { return; }
    if (this.getObjectAtTile(x, y)) { return; }
    if (this.activeTool === Tool.DOOR) {
      this.toggleDoor(x, y);
    } else {
      this.applyTile(x, y);
    }
  }

  private removeTileAtEvent(event: MouseEvent): void {
    if (!this.ctx) { return; }
    const canvas = this.gameCanvasRef.nativeElement;
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor((event.clientX - rect.left) / this.tileSize);
    const y = Math.floor((event.clientY - rect.top) / this.tileSize);
    if (x < 0 || x >= this.mapSize.width || y < 0 || y >= this.mapSize.height) { return; }
    if (this.getObjectAtTile(x, y)) { return; }
    this.tileGrid[y][x] = TileType.GRASS;
    this.drawTile(x, y, TileType.GRASS);
  }

  private applyTile(x: number, y: number, color?: string): void {
    if (!this.ctx) { return; }
    if (x >= 0 && x < this.mapSize.width && y >= 0 && y < this.mapSize.height) {
      let tileColor: string;
      if (color) {
        tileColor = color;
      } else {
        switch (this.activeTool) {
          case Tool.WALL:
            tileColor = TileType.WALL;
            break;
          case Tool.WATER:
            tileColor = TileType.WATER;
            break;
          case Tool.ICE:
            tileColor = TileType.ICE;
            break;
          default:
            tileColor = TileType.GRASS;
        }
      }
      this.tileGrid[y][x] = tileColor;
      this.drawTile(x, y, tileColor);
    }
  }

  public setActiveTool(tool: Tool): void {
    this.activeTool = tool;
  }

  // Gestion de la porte
  private toggleDoor(x: number, y: number): void {
    this.doorStates[y][x].isOpen = !this.doorStates[y][x].isOpen;
    const color = this.doorStates[y][x].isOpen ? TileType.DOOR_OPEN : TileType.DOOR_CLOSED;
    this.tileGrid[y][x] = color;
    this.drawTile(x, y, color);
  }

  // Drag and Drop depuis la sidebar
  //pour les objets aléatoires j'ai certaines questions à poser avant de travailler dessus
  public onSidebarDragStart(event: DragEvent, gameObject: GameObject): void {
    if (gameObject.moved) {
      event.preventDefault();
      return;
    }
    event.dataTransfer?.setData('text/plain', gameObject.id.toString());
    const index = this.availableGameObjects.findIndex(o => o.id === gameObject.id);
    if (index !== -1) { this.availableGameObjects[index].moved = true; }
    this.draggedObject = { ...gameObject };
  }

  // dragend pour restaurer l'objet s'il n'est pas déposé correctement
  public onSidebarDragEnd(event: DragEvent, gameObject: GameObject): void {
    if (this.draggedObject) {
      this.restoreDraggedObject();
    }
  }

  private setupCanvasDragAndDrop(): void {
    const canvas = this.gameCanvasRef.nativeElement;
    canvas.addEventListener('dragover', (event: DragEvent) => {
      event.preventDefault();
    });
    canvas.addEventListener('drop', (event: DragEvent) => {
      event.preventDefault();
      this.onDrop(event);
    });
  }

  private onDrop(event: DragEvent): void {
    if (!this.draggedObject || !this.ctx) { return; }
    
    const canvas = this.gameCanvasRef.nativeElement;
    const rect = canvas.getBoundingClientRect();
    const dropX = event.clientX - rect.left;
    const dropY = event.clientY - rect.top;

    const tileX = Math.floor(dropX / this.tileSize);
    const tileY = Math.floor(dropY / this.tileSize);

    if (tileX < 0 || tileX >= this.mapSize.width || tileY < 0 || tileY >= this.mapSize.height) {
        this.restoreDraggedObject();
        return;
    }

    if (!this.isTileAllowedForObject(tileX, tileY) || this.getObjectAtTile(tileX, tileY)) {
        this.restoreDraggedObject();
        return;
    }
    const objectSize = this.tileSize * 0.65;

    const newGameObject: GameObject = {
        ...this.draggedObject,
        width: objectSize, 
        height: objectSize,
        x: tileX * this.tileSize + (this.tileSize - objectSize) / 2, 
        y: tileY * this.tileSize + (this.tileSize - objectSize) / 2,
        id: this.nextObjectId++,
        templateId: this.draggedObject.id
    };

    this.gameObjects.push(newGameObject);
    this.draggedObject = null;
    this.redrawCanvas();
}


  private restoreDraggedObject(): void {
    if (this.draggedObject) {
      const original = this.availableGameObjects.find(o => o.id === this.draggedObject!.id);
      if (original) { original.moved = false; }
      this.draggedObject = null;
    }
  }

  private isTileAllowedForObject(x: number, y: number): boolean {
    const tile = this.tileGrid[y][x];
    return tile === TileType.GRASS || tile === TileType.ICE || tile === TileType.WATER;
  }

  private getObjectAtTile(x: number, y: number): GameObject | undefined {
    return this.gameObjects.find(obj =>
      Math.floor(obj.x / this.tileSize) === x &&
      Math.floor(obj.y / this.tileSize) === y
    );
  }

  private redrawCanvas(): void {
    if (!this.ctx) { return; }
    this.ctx.clearRect(0, 0, this.canvasSize, this.canvasSize);
    this.drawMap();
  }

  // Validation du jeu lors de l'enregistrement --- Cette methode est complètement à remplacer par des props de angular
  //pour l'instant seulement je la garde telle quelle 
  //aussi , j'ai seulement considere les tuiles grass pour le terrain , il faut ajouter eau et glace 
  //mais je dois encapsuler grass, eau et glace pour les considerer comme tuiles de terrain toutes les 3
  private validateGame(): string[] {
    const errors: string[] = [];
    const gameName = this.gameNameInput.nativeElement.value.trim();
    const gameDescription = this.gameDescriptionInput.nativeElement.value.trim();
    
    if (!gameName) {
      errors.push("Le nom du jeu ne peut être vide.");
    }
    if (!gameDescription) {
      errors.push("La description du jeu ne peut être vide.");
    }
    if (this.savedGames.includes(gameName)) {
      errors.push("Le nom du jeu doit être unique.");
    }
    
    // 1. Vérifier le placement des portes
    for (let y = 0; y < this.mapSize.height; y++) {
      for (let x = 0; x < this.mapSize.width; x++) {
        const tile = this.tileGrid[y][x];
        if (tile === TileType.DOOR_OPEN || tile === TileType.DOOR_CLOSED) {
          let validDoor = false;
          // Option horizontale : porte encadrée par des murs à gauche et à droite, terrain en haut et en bas
          if (x > 0 && x < this.mapSize.width - 1 && y > 0 && y < this.mapSize.height - 1) {
            if (this.tileGrid[y][x - 1] === TileType.WALL &&
                this.tileGrid[y][x + 1] === TileType.WALL &&
                this.tileGrid[y - 1][x] === TileType.GRASS &&
                this.tileGrid[y + 1][x] === TileType.GRASS) {
              validDoor = true;
            }
          }
          // Option verticale : porte encadrée par des murs en haut et en bas, terrain à gauche et à droite
          if (!validDoor && y > 0 && y < this.mapSize.height - 1 && x > 0 && x < this.mapSize.width - 1) {
            if (this.tileGrid[y - 1][x] === TileType.WALL &&
                this.tileGrid[y + 1][x] === TileType.WALL &&
                this.tileGrid[y][x - 1] === TileType.GRASS &&
                this.tileGrid[y][x + 1] === TileType.GRASS) {
              validDoor = true;
            }
          }
          if (!validDoor) {
            errors.push(`La porte à la position (${x}, ${y}) n'est pas placée correctement.`);
          }
        }
      }
    }
    
    // 2. Vérifier l'accessibilité du terrain 
    let startCell: { x: number; y: number } | null = null;
    for (let y = 0; y < this.mapSize.height; y++) {
      for (let x = 0; x < this.mapSize.width; x++) {
        if (this.tileGrid[y][x] === TileType.GRASS) {
          startCell = { x, y };
          break;
        }
      }
      if (startCell) { break; }
    }
    if (!startCell) {
      errors.push("Aucune tuile de terrain n'a été trouvée sur la carte.");
    } else {
      const visited = Array.from({ length: this.mapSize.height }, () =>
        Array(this.mapSize.width).fill(false)
      );
      const queue = [startCell];
      visited[startCell.y][startCell.x] = true;
      const directions = [{ dx: 1, dy: 0 }, { dx: -1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: -1 }];
      while (queue.length > 0) {
        const cell = queue.shift()!;
        for (const d of directions) {
          const nx = cell.x + d.dx;
          const ny = cell.y + d.dy;
          if (nx >= 0 && nx < this.mapSize.width && ny >= 0 && ny < this.mapSize.height) {
            if (!visited[ny][nx] && this.tileGrid[ny][nx] === TileType.GRASS) {
              visited[ny][nx] = true;
              queue.push({ x: nx, y: ny });
            }
          }
        }
      }
      // Vérifier que toutes les tuiles de terrain sont accessibles
      for (let y = 0; y < this.mapSize.height; y++) {
        for (let x = 0; x < this.mapSize.width; x++) {
          if (this.tileGrid[y][x] === TileType.GRASS && !visited[y][x]) {
            errors.push("Certaines tuiles de terrain ne sont pas accessibles.");
            y = this.mapSize.height;
            break;
          }
        }
      }
    }
    
    // 3. Vérifier que plus de 50% de la surface est du terrain
    let grassCount = 0;
    for (let y = 0; y < this.mapSize.height; y++) {
      for (let x = 0; x < this.mapSize.width; x++) {
        if (this.tileGrid[y][x] === TileType.GRASS) {
          grassCount++;
        }
      }
    }
    const totalTiles = this.mapSize.width * this.mapSize.height;
    if (grassCount < totalTiles * 0.5) {
      errors.push("Plus de 50% de la surface de la carte doit être constituée de terrain.");
    }
    
    // 4. Vérifier les contraintes supplémentaires (points de départ, nombre d'items, drapeau)
    if (!this.startingPointsPlaced) {
      errors.push("Tous les points de départ n'ont pas été placés.");
    }
    if (!this.correctNumberOfItemsPlaced()) {
      errors.push("Le nombre d'items placés n'est pas correct pour la taille de la carte.");
    }
    //pas encore de flag pour l'instant
    if (!this.flagPlaced) {
      errors.push("Le drapeau n'a pas été placé.");
    }
    
    return errors;
  }

  private correctNumberOfItemsPlaced(): boolean {
    // Pour une carte 10x10, on exige au moins 1 item.
    //on ajoutera plus tard 2 fonctions , une pour 15x15 et une autre pour 20x20
    return this.gameObjects.length >= 1;
  }

  public resetGame(): void {
    // Réinitialise les champs de saisie grace 'a une manip du DOM, encore une fois je vais changer tout ca
    this.gameNameInput.nativeElement.value = "";
    this.gameDescriptionInput.nativeElement.value = "";
    this.initializeTileGrid();
    this.initializeDoorStates();
    this.gameObjects = [];
    this.availableGameObjects.forEach(obj => obj.moved = false);
    this.redrawCanvas();
  }

  public saveGame(): void {
    const errors = this.validateGame();
    if (errors.length > 0) {
      alert("Erreur de validation :\n" + errors.join("\n"));
      return;
    }
    const gameName = this.gameNameInput.nativeElement.value.trim();
    this.savedGames.push(gameName);
    alert("Jeu sauvegardé avec succès !");
  }
}

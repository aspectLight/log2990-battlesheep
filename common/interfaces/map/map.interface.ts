
export interface MapSize {
    width: number;
    height: number;
  }
  
 export interface DoorState {
    isOpen: boolean;
  }
  
  /**
   * Chaque GameObject possède deux URL d’image :
   * - image : en couleur
   * - grayscale : quand l'objet a ete deplacé
   *
   */
  export interface GameObject {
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
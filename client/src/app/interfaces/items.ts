export interface Items {
    name: string;
    grayscaleImage: string;
    moved?: boolean;
    templateId?: number;
    attributes: { [key: string]: number };
}

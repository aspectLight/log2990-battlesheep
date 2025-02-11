import { Injectable } from '@angular/core';

// export interface GameObject {
//   id: number;
//   name: string;
//   x: number;
//   y: number;
//   width: number;
//   height: number;
//   image: string;
//   grayscaleImage: string;
//   moved: boolean;
// }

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

@Injectable({
    providedIn: 'root',
})
export class GameObjectService {
    private gameObjects: GameObject[] = [
        {
            id: 1,
            name: 'Potion de Force',
            x: 0,
            y: 0,
            width: 30,
            height: 30,
            image: 'https://png.pngtree.com/png-clipart/20190611/original/pngtree-magic-potions-png-image_3182125.jpg',
            grayscaleImage:
                'https://static.vecteezy.com/ti/vecteur-libre/p1/10945136-flacon-vide-pour-potion-magique-pour-les-jeux-d-interface-utilisateur-illustrationle-d-un-bocal-en-verre-pour-liquide-vectoriel.jpg',
            moved: false,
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
            moved: false,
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
            moved: false,
        },
        {
            id: 4,
            name: 'Anneau magique',
            x: 0,
            y: 0,
            width: 30,
            height: 30,
            image: 'https://previews.123rf.com/images/ylivdesign/ylivdesign1707/ylivdesign170732868/83155000-bague-en-or-avec-ic%C3%B4ne-en-diamant-style-de-dessin-anim%C3%A9.jpg',
            grayscaleImage:
                'https://thumbs.dreamstime.com/z/bague-en-diamant-d-une-ic%C3%B4ne-de-pierres-illustration-vecteur-ensemble-isolement-sur-le-fond-blanc-livre-coloriage-pour-les-198075735.jpg',
            moved: false,
        },
        {
            id: 5,
            name: 'Epée',
            x: 0,
            y: 0,
            width: 30,
            height: 30,
            image: 'https://static.vecteezy.com/ti/vecteur-libre/p1/5593829-red-pixel-sword-icon-pixel-weapon-isolated-video-game-cartoon-sword-icon-vector-vectoriel.jpg',
            grayscaleImage:
                'https://thumbs.dreamstime.com/z/ic%C3%B4ne-bleue-d-%C3%A9p%C3%A9e-de-pixel-arme-pixels-isol%C3%A9s-dessin-jeu-vid%C3%A9o-vecteur-201563624.jpg',
            moved: false,
        },
        {
            id: 6,
            name: 'Cape fantome',
            x: 0,
            y: 0,
            width: 30,
            height: 30,
            image: 'https://img.freepik.com/vecteurs-premium/cape-illustration-pixel-art-cape-magique-pixelisee-icone-cape-magicien-magique-pixelisee_1038602-537.jpg',
            grayscaleImage:
                'https://img.freepik.com/vecteurs-premium/cape-illustration-pixel-art-cape-magique-pixelisee-icone-cape-magicien-magique-pixelisee_1038602-538.jpg',
            moved: false,
        },
    ];

    getGameObjects(): GameObject[] {
        return this.gameObjects;
    }
}

import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Items } from '@app/interfaces/items';

@Component({
    selector: 'app-sidebar',
    standalone: true,
    templateUrl: './sidebar.component.html',
    imports: [CommonModule],
})
export class SidebarComponent {
    objects: Items[] = [
        {
            name: 'Swords',
            grayscaleImage: 'https://static.vecteezy.com/system/resources/previews/010/824/801/large_2x/sword-pixel-art-free-vector.jpg',
            attributes: { swords: 4 },
        },
        { name: 'Shields', grayscaleImage: 'https://roexplorer.com/imgs/item_42524.jpg', attributes: { shields: 4 } },
        {
            name: 'Life',
            grayscaleImage: 'https://static.vecteezy.com/system/resources/previews/002/513/330/original/red-heart-pixel-art-vector.jpg',
            attributes: { life: 4 },
        },
        {
            name: 'Condition Item 2',
            grayscaleImage: 'https://static.vecteezy.com/system/resources/previews/022/148/401/non_2x/chest-treasure-in-pixel-art-style-vector.jpg',
            attributes: { conditionItem2: 4 },
        },
        {
            name: 'Game Changer 1',
            grayscaleImage: 'https://i0.wp.com/media.gamepedia.jp/wp-content/uploads/sites/43/2023/01/28045632/gapple.png?ssl=1',
            attributes: { gameChanger1: 4 },
        },
        {
            name: 'Game Changer 2',
            grayscaleImage: 'https://static.vecteezy.com/system/resources/previews/012/014/178/original/star-pixel-art-free-vector.jpg',
            attributes: { gameChanger2: 4 },
        },
        { name: 'Random', grayscaleImage: 'https://s.clipartkey.com/mpngs/s/313-3138811_bloc-pixel-art-mario.png', attributes: { randomn: 2 } },
        {
            name: 'Starting Point',
            grayscaleImage: 'https://static.vecteezy.com/system/resources/previews/020/577/098/non_2x/red-flag-in-pixel-art-style-vector.jpg',
            attributes: { startingPoint: 4 },
        },
    ];

    getKey(obj: Items): string[] {
        return Object.keys(obj.attributes);
    }

    // getKey(obj: Items): string[] {
    //     return Object.keys(obj);
    // }

    // itemsImg: {[key:string]: string} = {
    //     swords: 'https://static.vecteezy.com/system/resources/previews/010/824/801/large_2x/sword-pixel-art-free-vector.jpg',
    //     shields: 'https://roexplorer.com/imgs/item_42524.jpg',
    //     life: 'https://static.vecteezy.com/system/resources/previews/002/513/330/original/red-heart-pixel-art-vector.jpg',
    //     conditionItem2: 'https://static.vecteezy.com/system/resources/previews/022/148/401/non_2x/chest-treasure-in-pixel-art-style-vector.jpg',
    //     gameChanger1: 'https://i0.wp.com/media.gamepedia.jp/wp-content/uploads/sites/43/2023/01/28045632/gapple.png?ssl=1',
    //     gameChanger2: 'https://static.vecteezy.com/system/resources/previews/012/014/178/original/star-pixel-art-free-vector.jpg',
    //     randomn: 'https://s.clipartkey.com/mpngs/s/313-3138811_bloc-pixel-art-mario.png',
    //     startingPoint: 'https://static.vecteezy.com/system/resources/previews/020/577/098/non_2x/red-flag-in-pixel-art-style-vector.jpg'
    // }
}

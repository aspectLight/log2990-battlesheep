import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { Item, itemSchema } from './item.schema';
import { Tile, tileSchema } from './tile.schema';

export type GameDocument = Game & Document;

@Schema({ versionKey: false })
export class Game {
    @Prop({ required: true, enum: GameMode })
    mode: GameMode;

    @Prop({ required: true, enum: GameSize })
    size: GameSize;

    @Prop({ required: true, unique: true })
    name: string;

    @Prop({ required: true })
    description: string;

    @Prop({ required: true, type: [[tileSchema]] })
    tiles: Tile[][];

    @Prop({ required: true, type: [itemSchema] })
    items: Item[];

    @Prop({ required: true })
    mapImageUrl: string;

    @Prop({ required: true, default: false })
    visibility: boolean;

    @Prop({ required: true, default: Date.now })
    lastModified: Date;
}

export const gameSchema = SchemaFactory.createForClass(Game);

import { GameMode, GameSize } from '@common/enums/game';
import { MapGrid } from '@common/interfaces/map-grid.interface';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type GameDocument = Game & Document;

@Schema()
export class Game {
    @Prop({ required: true, unique: true })
    name: string;

    @Prop({ required: true, enum: GameMode })
    mode: GameMode;

    @Prop({ required: true, enum: GameSize })
    mapSize: GameSize;

    @Prop({ required: true, type: MapGrid })
    map: MapGrid;

    @Prop({ required: true })
    description: string;

    @Prop({ default: new Date() })
    lastModified: Date;

    @Prop({ required: true })
    mapImageUrl: string;

    @Prop({ default: false })
    visibility: boolean;
}

export const gameSchema = SchemaFactory.createForClass(Game);

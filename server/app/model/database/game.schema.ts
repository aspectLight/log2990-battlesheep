import { GameMode } from '@common/enums/game/game-mode.enum';
import { GameSize } from '@common/enums/game/game-size.enum';
import { GameVisibility } from '@common/enums/game/game-visibility.enum';
import { MapGrid } from '@common/map-grid.class';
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

    @Prop({ default: GameVisibility.ADMIN })
    visibility: GameVisibility;
}

export const gameSchema = SchemaFactory.createForClass(Game);

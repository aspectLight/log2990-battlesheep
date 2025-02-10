import { GameMode } from '@common/enums/game/game-mode.enum';
import { GameSize } from '@common/enums/game/game-size.enum';
import { GameVisibility } from '@common/enums/game/game-visibility.enum';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type GameDocument = Game & Document;

@Schema()
export class Game {
    @Prop({ required: true })
    name: string;

    @Prop({ required: true, enum: GameSize })
    mapSize: GameSize;

    @Prop({ required: true, enum: GameMode })
    mode: GameMode;

    @Prop({ default: Date.now })
    lastModified: Date;

    @Prop({ default: 'https://example.com/default-image.png' })
    previewImage?: string;

    @Prop({ default: GameVisibility.USER })
    visibility: GameVisibility;
}

export const gameSchema = SchemaFactory.createForClass(Game);

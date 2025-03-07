// Disabling 'max-classes-per-file' because this file defines multiple classes
// that are closely related to the game's structure and database storage, improving clarity and maintainability.
// eslint-disable-next-line max-classes-per-file
import { ItemDto, TileDto } from '@common/dto/game.dto';
import { PositionDto } from '@common/dto/shared/position.dto';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type GameDocument = Game & Document;

export class PositionSchema implements PositionDto {
    @Prop({ required: true, type: Number })
    row: number;

    @Prop({ required: true, type: Number })
    col: number;
}

export class Item implements ItemDto {
    @Prop({ required: true, type: PositionSchema })
    position: PositionSchema;

    @Prop({ required: true, enum: ItemType })
    type: ItemType;
}

export class Tile implements TileDto {
    @Prop({ required: true, type: PositionSchema })
    position: PositionSchema;

    @Prop({ required: true, enum: TileType })
    type: TileType;

    @Prop({ enum: DoorState })
    doorState?: DoorState;
}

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

    @Prop({ required: true, type: [[Tile]] })
    tiles: Tile[][];

    @Prop({ required: true, type: [Item] })
    items: Item[];

    @Prop({ required: true })
    mapImageUrl: string;

    @Prop({ required: true, default: true })
    visibility: boolean;

    @Prop({ required: true, default: Date.now })
    lastModified: Date;
}

export const gameSchema = SchemaFactory.createForClass(Game);

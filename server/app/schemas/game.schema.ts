// eslint-disable-next-line max-classes-per-file
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { ItemDto, TileDto } from '@common/interfaces/dto/game.dto';
import { Position } from '@common/interfaces/position.interface';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type GameDocument = Game & Document;

export class PositionSchema implements Position {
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

@Schema()
export class Game {
    @Prop({ required: true, enum: GameMode })
    mode: GameMode;

    @Prop({ required: true, enum: GameSize })
    size: GameSize;

    @Prop({ required: true })
    name: string;

    @Prop({ required: true })
    description: string;

    @Prop({ required: true, type: [[Tile]] })
    tiles: Tile[][];

    @Prop({ required: true, type: [Item] })
    items: Item[];
}

export const gameSchema = SchemaFactory.createForClass(Game);

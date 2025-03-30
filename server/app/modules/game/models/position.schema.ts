import { PositionDto } from '@common/dtos/position.dto';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ _id: false })
export class PositionSchema implements PositionDto {
    @Prop({ required: true, type: Number })
    row: number;

    @Prop({ required: true, type: Number })
    col: number;
}

export const positionSchema = SchemaFactory.createForClass(PositionSchema);

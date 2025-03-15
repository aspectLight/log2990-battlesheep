import { PositionDto } from '@common/dto/shared/position.dto';
import { Prop } from '@nestjs/mongoose';

export class PositionSchema implements PositionDto {
    @Prop({ required: true, type: Number })
    row: number;

    @Prop({ required: true, type: Number })
    col: number;
}

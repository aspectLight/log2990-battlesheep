import { Vec2 } from "./vec2";

export interface Tile {
    position: Vec2;
    type: 'grass' | 'water' | 'ice' | 'door' | 'door-opened' | 'wall';
}
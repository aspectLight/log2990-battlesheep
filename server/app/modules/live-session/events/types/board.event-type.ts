export enum WorldGridEventType {
    BoardChanged = 'BOARD_CHANGED',
}

export enum BoardChangeOperation {
    Added = 'ADDED',
    Removed = 'REMOVED',
    Changed = 'CHANGED',
}

export enum BoardElementType {
    Item = 'ITEM',
    Tile = 'TILE',
}

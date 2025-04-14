import { Observable } from 'rxjs';

export type GameAction = () => Observable<unknown>;

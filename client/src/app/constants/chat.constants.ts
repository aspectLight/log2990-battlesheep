/**
 * NOUS AVONS DÉSACTIVÉ LES RÈGLES DE NOMBRES MAGIQUES CAR NOUS VOULONS SIMPLEMENT
 * MONTRER COMMENT NOTRE COMPOSANT DE MESSAGES FONCTIONNERA À L'AVENIR LORSQU'IL
 * SERA CORRECTEMENT IMPLÉMENTÉ
 */
/* eslint-disable @typescript-eslint/no-magic-numbers */
import { ChatMessage } from '@app/interfaces/chat.interface';

/**
 * Mock messages for the chat room component
 */
export const MOCK_CHAT_MESSAGES: readonly ChatMessage[] = [
    {
        id: '1',
        sender: 'Marie',
        content: 'Bonjour à tous ! Qui est prêt pour cette partie ?',
        timestamp: new Date(Date.now() - 15 * 60 * 1000),
        isFromCurrentUser: false,
    },
    {
        id: '2',
        sender: 'Pierre',
        content: "Je suis prêt. J'espère que j'aurai de la chance aujourd'hui !",
        timestamp: new Date(Date.now() - 12 * 60 * 1000),
        isFromCurrentUser: false,
    },
    {
        id: '3',
        sender: 'Sophie',
        content: 'Bonne chance à tous !',
        timestamp: new Date(Date.now() - 10 * 60 * 1000),
        isFromCurrentUser: false,
    },
    {
        id: '4',
        sender: 'Vous',
        content: 'Merci ! Bonne chance à vous aussi.',
        timestamp: new Date(Date.now() - 5 * 60 * 1000),
        isFromCurrentUser: true,
    },
    {
        id: '5',
        sender: 'Jean',
        content: 'Je pense que cette partie va être intéressante !',
        timestamp: new Date(Date.now() - 2 * 60 * 1000),
        isFromCurrentUser: false,
    },
];

import { customAlphabet } from "nanoid";

// Alfabeto alfanumérico sem símbolos para manter o slug seguro em URL sem
// precisar de encoding; 7 caracteres dá espaço amostral grande o bastante
// para colisão ser rara mesmo gerando vários slugs por segundo.
const alphabet =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

export const generateSlug = customAlphabet(alphabet, 7);

export type SaveProfileInput = {
  name: string;
  birthDate: string;
};

export type SaveProfilePayload = {
  name: string;
  birthDate: string;
};

/**
 * Monta o corpo do `PUT /api/profile`.
 *
 * O que entra aqui é uma decisão de segurança, não de conveniência: o `userId`
 * NÃO faz parte do corpo. O dono do perfil é identificado exclusivamente pelo
 * header — foi justamente a cópia no corpo que permitiu o IDOR em que um cliente
 * gravava no perfil de outra conta.
 *
 * A montagem é explícita, campo a campo, de propósito: se algum dia um
 * chamador passar um objeto com `userId`, ele é descartado e não vaza para a API.
 */
export function buildSaveProfilePayload(input: SaveProfileInput): SaveProfilePayload {
  return {
    name: input.name,
    birthDate: input.birthDate,
  };
}

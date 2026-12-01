import { HttpError } from './http-error';

export function parsePagination(pageValue?: unknown, limitValue?: unknown) {
  const page = pageValue === undefined ? 1 : Number(pageValue);
  const limit = limitValue === undefined ? 10 : Number(limitValue);

  if (!Number.isInteger(page) || page < 1) {
    throw new HttpError(400, 'page deve ser um inteiro maior ou igual a 1.');
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw new HttpError(400, 'limit deve ser um inteiro entre 1 e 50.');
  }
  return { page, limit, skip: (page - 1) * limit };
}

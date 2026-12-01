import mongoose, { FilterQuery } from 'mongoose';
import { HttpError } from './http-error';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function buildProductFilter(query: Record<string, unknown>): FilterQuery<Record<string, unknown>> {
  const conditions: FilterQuery<Record<string, unknown>>[] = [];

  if (query.ativo !== undefined) {
    if (query.ativo !== 'true' && query.ativo !== 'false') {
      throw new HttpError(400, 'ativo deve ser true ou false.');
    }
    conditions.push({ ativo: query.ativo === 'true' });
  }

  if (query.categoriaId !== undefined) {
    const categoriaId = String(query.categoriaId);
    if (!mongoose.Types.ObjectId.isValid(categoriaId)) {
      throw new HttpError(400, 'categoriaId inválido.');
    }
    conditions.push({ categoriaId });
  }

  if (query.estoqueMax !== undefined) {
    const estoqueMax = Number(query.estoqueMax);
    if (!Number.isInteger(estoqueMax) || estoqueMax < 0) {
      throw new HttpError(400, 'estoqueMax deve ser um inteiro não negativo.');
    }
    conditions.push({ estoque: { $lte: estoqueMax } });
  }

  const preco: Record<string, number> = {};
  for (const [key, operator] of [['precoMin', '$gte'], ['precoMax', '$lte'], ['precoGt', '$gt']] as const) {
    if (query[key] !== undefined) {
      const value = Number(query[key]);
      if (!Number.isFinite(value) || value < 0) {
        throw new HttpError(400, `${key} deve ser um número não negativo.`);
      }
      preco[operator] = value;
    }
  }
  if (Object.keys(preco).length) conditions.push({ preco });

  const termo = query.termo ?? query.nome;
  if (termo !== undefined) {
    const text = String(termo).trim();
    if (text.length > 100) throw new HttpError(400, 'Termo de busca muito longo (máx. 100 caracteres).');
    if (text) conditions.push({ nome: { $regex: escapeRegex(text), $options: 'i' } });
  }

  if (query.somenteComDescricao !== undefined) {
    if (query.somenteComDescricao !== 'true' && query.somenteComDescricao !== 'false') {
      throw new HttpError(400, 'somenteComDescricao deve ser true ou false.');
    }
    conditions.push({ descricao: { $exists: query.somenteComDescricao === 'true', $nin: ['', null] } });
  }

  if (query.hasTags !== undefined) {
    if (query.hasTags !== 'true' && query.hasTags !== 'false') {
      throw new HttpError(400, 'hasTags deve ser true ou false.');
    }
    conditions.push(query.hasTags === 'true'
      ? { tags: { $exists: true, $ne: [] } }
      : { $or: [{ tags: { $exists: false } }, { tags: { $size: 0 } }] });
  }

  if (query.disponivelOuBarato === 'true') {
    conditions.push({ $or: [{ ativo: true, estoque: { $gt: 0 } }, { preco: { $lte: 100 } }] });
  }

  if (!conditions.length) return {};
  return query.modo === 'ou' ? { $or: conditions } : { $and: conditions };
}

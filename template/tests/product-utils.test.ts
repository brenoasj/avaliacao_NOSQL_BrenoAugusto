import { describe, expect, it } from 'vitest';
import { buildProductFilter } from '../src/utils/query-builders';
import { parsePagination } from '../src/utils/pagination';

describe('buildProductFilter', () => {
  it('constrói filtro seguro para intervalo e termo escapado', () => {
    const filter = buildProductFilter({
      precoMin: '100',
      precoMax: '500',
      termo: 'usb.*',
    });

    expect(filter).toEqual({
      $and: [
        { preco: { $gte: 100, $lte: 500 } },
        { nome: { $regex: 'usb\\.\\*', $options: 'i' } },
      ],
    });
  });

  it('usa $or quando modo=ou', () => {
    const filter = buildProductFilter({ ativo: 'true', precoMin: '100', modo: 'ou' });
    expect(filter).toEqual({
      $or: [{ ativo: true }, { preco: { $gte: 100 } }],
    });
  });

  it('rejeita valores booleanos inválidos', () => {
    expect(() => buildProductFilter({ ativo: 'sim' })).toThrow('ativo deve ser true ou false');
  });
});

describe('parsePagination', () => {
  it('aplica limites padrão e máximo', () => {
    expect(parsePagination()).toEqual({ page: 1, limit: 10, skip: 0 });
    expect(() => parsePagination('2', '100')).toThrow('limit deve ser um inteiro entre 1 e 50');
  });
});

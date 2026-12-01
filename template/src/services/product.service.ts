import mongoose, { FilterQuery } from 'mongoose';
import { Product } from '../models/product.model';
import { Category } from '../models/category.model';
import { HttpError } from '../utils/http-error';
import { buildProductFilter as buildSafeFilter } from '../utils/query-builders';
import { parsePagination } from '../utils/pagination';

export async function createProduct(data: Record<string, unknown>) {
  const nome = typeof data.nome === 'string' ? data.nome.trim() : '';
  const descricao = typeof data.descricao === 'string' ? data.descricao.trim() : '';
  if (!nome || !descricao) throw new HttpError(400, 'nome e descricao são obrigatórios.');

  const precoValue = data.preco;
  const preco = typeof precoValue === 'number' ? precoValue : Number(precoValue);
  if (precoValue === undefined || precoValue === null || !Number.isFinite(preco) || preco < 0) {
    throw new HttpError(400, 'preco deve ser um número não negativo.');
  }

  const rawEstoque = data.estoque ?? data.quantidadeEstoque;
  const estoque = rawEstoque === undefined ? 0 : Number(rawEstoque);
  if (!Number.isInteger(estoque) || estoque < 0) {
    throw new HttpError(400, 'estoque deve ser um inteiro não negativo.');
  }

  const categoriaId = data.categoriaId === undefined ? '' : String(data.categoriaId);
  if (!mongoose.Types.ObjectId.isValid(categoriaId)) {
    throw new HttpError(400, 'categoriaId inválido ou ausente.');
  }
  if (!(await Category.exists({ _id: categoriaId }))) {
    throw new HttpError(404, 'Categoria informada não encontrada.');
  }

  if (data.tags !== undefined && !Array.isArray(data.tags)) {
    throw new HttpError(400, 'tags deve ser um array de strings.');
  }
  const tags = Array.isArray(data.tags)
    ? data.tags.map((tag) => String(tag).trim()).filter(Boolean)
    : [];

  return Product.create({ nome, descricao, preco, estoque, ativo: typeof data.ativo === 'boolean' ? data.ativo : true, tags, categoriaId });
}
export async function getProductById(id: string) {
  if (!mongoose.Types.ObjectId.isValid(id)) throw new HttpError(400, 'ID de produto inválido.');
  const product = await Product.findById(id).populate('categoriaId', 'nome descricao');
  if (!product) throw new HttpError(404, 'Produto não encontrado.');
  return product;
}

export function buildProductFilter(query: Record<string, unknown>): FilterQuery<unknown> {
  return buildSafeFilter(query) as FilterQuery<unknown>;
}

export async function updateProduct(id: string, data: Record<string, unknown>) {
  if (!mongoose.Types.ObjectId.isValid(id)) throw new HttpError(400, 'ID de produto inválido.');
  const setFields: Record<string, unknown> = {};
  const incFields: Record<string, number> = {};

  if (data.nome !== undefined) {
    if (typeof data.nome !== 'string' || !data.nome.trim()) throw new HttpError(400, 'nome deve ser uma string não vazia.');
    setFields.nome = data.nome.trim();
  }
  if (data.descricao !== undefined) {
    if (typeof data.descricao !== 'string' || !data.descricao.trim()) throw new HttpError(400, 'descricao deve ser uma string não vazia.');
    setFields.descricao = data.descricao.trim();
  }
  if (data.preco !== undefined) {
    const preco = Number(data.preco);
    if (!Number.isFinite(preco) || preco < 0) throw new HttpError(400, 'preco deve ser um número não negativo.');
    setFields.preco = preco;
  }
  if (data.ativo !== undefined) {
    if (typeof data.ativo !== 'boolean') throw new HttpError(400, 'ativo deve ser booleano.');
    setFields.ativo = data.ativo;
  }
  if (data.tags !== undefined) {
    if (!Array.isArray(data.tags)) throw new HttpError(400, 'tags deve ser um array de strings.');
    setFields.tags = data.tags.map((tag) => String(tag).trim()).filter(Boolean);
  }
  if (data.categoriaId !== undefined) {
    const categoriaId = String(data.categoriaId);
    if (!mongoose.Types.ObjectId.isValid(categoriaId)) throw new HttpError(400, 'categoriaId inválido.');
    if (!(await Category.exists({ _id: categoriaId }))) throw new HttpError(404, 'Categoria não encontrada.');
    setFields.categoriaId = categoriaId;
  }

  const deltaValue = data.estoqueDelta ?? data.ajusteEstoque;
  if (deltaValue !== undefined) {
    const delta = Number(deltaValue);
    if (!Number.isInteger(delta)) throw new HttpError(400, 'estoqueDelta deve ser um número inteiro.');
    incFields.estoque = delta;
  }
  if (!Object.keys(setFields).length && !Object.keys(incFields).length) {
    throw new HttpError(400, 'Nenhum campo válido informado para atualização.');
  }

  const update: Record<string, unknown> = {};
  if (Object.keys(setFields).length) update.$set = setFields;
  if (Object.keys(incFields).length) update.$inc = incFields;
  const conditions: FilterQuery<unknown> = { _id: id };
  if (incFields.estoque !== undefined && incFields.estoque < 0) {
    conditions.estoque = { $gte: Math.abs(incFields.estoque) };
  }

  const updated = await Product.findOneAndUpdate(conditions, update, { new: true, runValidators: true })
    .populate('categoriaId', 'nome');
  if (!updated) {
    if (!(await Product.exists({ _id: id }))) throw new HttpError(404, 'Produto não encontrado.');
    throw new HttpError(400, 'Operação resultaria em estoque negativo.');
  }
  return updated;
}
export async function deleteProduct(id: string) {
  if (!mongoose.Types.ObjectId.isValid(id)) throw new HttpError(400, 'ID de produto inválido.');
  const product = await Product.findByIdAndUpdate(id, { $set: { ativo: false } }, { new: true });
  if (!product) throw new HttpError(404, 'Produto não encontrado.');
  return product;
}

export async function listProducts(query: Record<string, unknown>) {
  const filter = buildProductFilter(query);
  const { page, limit, skip } = parsePagination(query.page, query.limit);
  const [items, total] = await Promise.all([
    Product.find(filter).populate('categoriaId', 'nome').sort({ createdAt: -1, _id: 1 }).skip(skip).limit(limit),
    Product.countDocuments(filter),
  ]);
  return { items, page, limit, total, totalPages: Math.ceil(total / limit) };
}

export async function stockByCategory() {
  return Product.aggregate([
    { $match: { ativo: true } },
    { $group: {
      _id: '$categoriaId',
      quantidadeProdutos: { $sum: 1 },
      unidadesEstoque: { $sum: '$estoque' },
      valorTotalEstoque: { $sum: { $multiply: ['$preco', '$estoque'] } },
    } },
    { $lookup: { from: 'categories', localField: '_id', foreignField: '_id', as: 'categoria' } },
    { $unwind: '$categoria' },
    { $project: {
      _id: 0,
      categoriaId: '$_id',
      nomeCategoria: '$categoria.nome',
      quantidadeProdutos: 1,
      unidadesEstoque: 1,
      valorTotalEstoque: 1,
    } },
    { $sort: { nomeCategoria: 1 } },
  ]);
}

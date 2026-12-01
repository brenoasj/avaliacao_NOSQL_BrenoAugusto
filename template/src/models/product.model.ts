import { Schema, model } from 'mongoose';

// A referência para Category demonstra o relacionamento referencing.
const productSchema = new Schema(
  {
    nome: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    descricao: { type: String, trim: true, maxlength: 500 },
    preco: {
      type: Number,
      required: [true, 'O preço é obrigatório.'],
      min: [0, 'O preço não pode ser negativo.'],
    },
    estoque: {
      type: Number,
      required: [true, 'O estoque é obrigatório.'],
      min: [0, 'O estoque não pode ser negativo.'],
      validate: {
        validator: Number.isInteger,
        message: 'O estoque deve ser um número inteiro.',
      },
      default: 0,
    },
    ativo: { type: Boolean, default: true },
    categoriaId: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    tags: [{ type: String, trim: true }],
  },
  { timestamps: true },
);

productSchema.index({ categoriaId: 1, ativo: 1 });
productSchema.index({ ativo: 1, preco: 1 });
export const Product = model('Product', productSchema);

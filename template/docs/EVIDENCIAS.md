# Evidências do estudante

Nome: Breno Augusto Santos Jesus
Turma: 3DSM
Data: 30/11/2026

## 1. API e CRUD
- POST: `POST /api/products` retornou HTTP 201 e criou o produto "Monitor Evidencia 24", com `_id` `6b0e12ef95cb5fc84ec89684`, preço 950, estoque 10 e ativo true.
- GET por ID: `GET /api/products/6b0e12ef95cb5fc84ec89684` retornou HTTP 200 com o documento criado. ID inválido (`not-an-object-id`) retornou HTTP 400 e ID inexistente válido (`64b000000000000000000000`) retornou HTTP 404.
- PATCH: `PATCH /api/products/6b0e12ef95cb5fc84ec89684` com preço 950, `estoqueDelta: -2` e descrição atualizada retornou HTTP 200. O estoque passou de 10 para 8 e o preço ficou em 950.
- DELETE: `DELETE /api/products/6b0e12ef95cb5fc84ec89684` retornou HTTP 200 com desativação lógica; o documento permaneceu com `ativo: false`.

## 2. Operadores
- Igualdade: `GET /api/products?ativo=true` retornou HTTP 200 e 12 produtos ativos na primeira página, usando o campo `ativo: true`.
- Comparação/intervalo: `GET /api/products?estoqueMax=10` retornou HTTP 200 e 9 produtos com estoque menor ou igual a 10. `GET /api/products?precoMin=100&precoMax=500` retornou HTTP 200 e 6 produtos no intervalo de preço.
- Regex: `GET /api/products?termo=usb` retornou HTTP 200 e 2 produtos cujos nomes correspondem ao termo pesquisado.
- Operadores lógicos: `GET /api/products?ativo=true&precoMin=100&modo=ou` retornou HTTP 200 e 15 produtos, usando `$or` para combinar os dois critérios. Também foram registrados filtros permitidos com `$and` por padrão.
- $exists: `GET /api/products?somenteComDescricao=true` retornou HTTP 200 e 16 produtos, demonstrando a existência da descrição.

## 3. Paginação e aggregation
- Parâmetros de paginação testados: `GET /api/products?page=1&limit=5` retornou HTTP 200, com `page: 1`, `limit: 5`, `total: 16` e `totalPages: 4`. `GET /api/products?limit=100` retornou HTTP 400, pois o limite máximo permitido é 50.
- Resultado do relatório por categoria:
  - Armazenamento: 3 produtos ativos, 91 unidades e valor total de estoque R$ 18.380,00.
  - Informática: 3 produtos ativos, 16 unidades e valor total de estoque R$ 66.500,00.
  - Periféricos: 3 produtos ativos, 62 unidades e valor total de estoque R$ 14.959,00.
  - Áudio: 3 produtos ativos, 46 unidades e valor total de estoque R$ 6.947,50.

## 4. Segurança e monitoramento
- Como as credenciais são protegidas: `MONGODB_URI` está no arquivo `.env`, que é ignorado pelo Git, e não aparece no código ou nas respostas da API.
- Validações/filtros permitidos: IDs são validados com `mongoose.Types.ObjectId.isValid`; preços e estoques são validados; filtros são construídos por uma lista explícita de parâmetros e termos regex têm caracteres especiais escapados e limite de 100 caracteres. Operadores MongoDB não são aceitos diretamente do cliente.
- Explain: executionTimeMillis: 4 ms.
- Explain: totalDocsExamined / totalKeysExamined: 6 documentos examinados / 6 chaves examinadas.
- Plano observado: estágio `FETCH` com estágio interno `IXSCAN`, usando o índice composto `ativo_1_preco_1`. Os documentos e chaves examinados foram iguais porque a consulta utilizou o índice para encontrar os registros ativos na faixa de preço.

## 5. Backup e restauração
- Comando de backup: `mongodump --uri="mongodb://127.0.0.1:27017/avaliacao_nosql_dsm" --out="C:\Users\breno\OneDrive\Área de Trabalho\avaliacao_NOSQL_BrenoAugusto\template\backup"`. Os MongoDB Database Tools foram instalados em `C:\Program Files\MongoDB\Tools\100\bin`.
- Resultado do backup: executado com sucesso. O arquivo de dados `products.bson` contém 17 documentos e `categories.bson` contém 4 documentos.
- Comando de restauração: `mongorestore --uri="mongodb://127.0.0.1:27017/avaliacao_nosql_dsm_restore" C:\Users\breno\OneDrive\Área de Trabalho\avaliacao_NOSQL_BrenoAugusto\template\backup\avaliacao_nosql_dsm`.
- Resultado da restauração: 17 produtos e 4 categorias restaurados, 21 documentos restaurados com sucesso e 0 falhas.
- Como confirmou a restauração: conectando ao banco `avaliacao_nosql_dsm_restore` com `mongosh`, foram encontradas as coleções `products` e `categories`; `db.products.countDocuments({})` retornou 17 e `db.categories.countDocuments({})` retornou 4.

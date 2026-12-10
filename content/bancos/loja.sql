-- Banco de exemplo "loja": clientes, produtos e pedidos de uma lojinha online.
-- Carregue com ".banco loja" (a entrada dos blocos e dos exercícios de SQL).
CREATE TABLE clientes (
  id       INTEGER PRIMARY KEY,
  nome     TEXT NOT NULL,
  cidade   TEXT NOT NULL,
  estado   TEXT NOT NULL,
  email    TEXT UNIQUE,
  cadastro TEXT NOT NULL            -- data no formato AAAA-MM-DD
);

CREATE TABLE categorias (
  id   INTEGER PRIMARY KEY,
  nome TEXT NOT NULL UNIQUE
);

CREATE TABLE produtos (
  id           INTEGER PRIMARY KEY,
  nome         TEXT NOT NULL,
  categoria_id INTEGER REFERENCES categorias(id),
  preco        REAL NOT NULL CHECK (preco > 0),
  estoque      INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE pedidos (
  id         INTEGER PRIMARY KEY,
  cliente_id INTEGER NOT NULL REFERENCES clientes(id),
  data       TEXT NOT NULL,
  status     TEXT NOT NULL CHECK (status IN ('pendente', 'enviado', 'entregue', 'cancelado'))
);

CREATE TABLE itens (
  pedido_id      INTEGER NOT NULL REFERENCES pedidos(id),
  produto_id     INTEGER NOT NULL REFERENCES produtos(id),
  quantidade     INTEGER NOT NULL CHECK (quantidade > 0),
  preco_unitario REAL NOT NULL,
  PRIMARY KEY (pedido_id, produto_id)
);

INSERT INTO clientes VALUES
  (1, 'Ana Souza',       'São Carlos',     'SP', 'ana@exemplo.com',    '2025-01-15'),
  (2, 'Bruno Lima',      'Araraquara',     'SP', 'bruno@exemplo.com',  '2025-02-03'),
  (3, 'Carla Mendes',    'São Carlos',     'SP', NULL,                 '2025-02-20'),
  (4, 'Diego Rocha',     'Belo Horizonte', 'MG', 'diego@exemplo.com',  '2025-03-11'),
  (5, 'Elisa Martins',   'Campinas',       'SP', 'elisa@exemplo.com',  '2025-04-02'),
  (6, 'Fábio Nunes',     'Curitiba',       'PR', NULL,                 '2025-05-19'),
  (7, 'Gabriela Costa',  'São Carlos',     'SP', 'gabi@exemplo.com',   '2025-06-07'),
  (8, 'Heitor Alves',    'Uberlândia',     'MG', 'heitor@exemplo.com', '2025-07-23');

INSERT INTO categorias VALUES
  (1, 'Livros'), (2, 'Eletrônicos'), (3, 'Papelaria'), (4, 'Jogos');

INSERT INTO produtos VALUES
  (1,  'Algoritmos: Teoria e Prática', 1, 289.90, 12),
  (2,  'Estruturas de Dados em C',     1, 119.50, 0),
  (3,  'Mouse sem fio',                2,  79.90, 35),
  (4,  'Teclado mecânico',             2, 349.00, 8),
  (5,  'Fone de ouvido',               2, 129.90, 20),
  (6,  'Caderno universitário',        3,  24.90, 150),
  (7,  'Caneta gel (kit com 6)',       3,  18.50, 80),
  (8,  'Marca-texto',                  3,   6.90, 200),
  (9,  'Xadrez de madeira',            4,  99.00, 5),
  (10, 'Quebra-cabeça 1000 peças',     4,  59.90, 0),
  (11, 'Pendrive 64 GB',               2,  45.00, 40),
  (12, 'Python para Iniciantes',       1,  89.90, 7);

INSERT INTO pedidos VALUES
  (1,  1, '2025-03-02', 'entregue'),
  (2,  2, '2025-03-15', 'entregue'),
  (3,  1, '2025-04-10', 'entregue'),
  (4,  4, '2025-04-22', 'cancelado'),
  (5,  5, '2025-05-05', 'entregue'),
  (6,  3, '2025-06-18', 'enviado'),
  (7,  2, '2025-07-01', 'entregue'),
  (8,  7, '2025-08-12', 'pendente'),
  (9,  5, '2025-08-30', 'enviado'),
  (10, 1, '2025-09-14', 'pendente');

INSERT INTO itens VALUES
  (1,  1,  1, 289.90),
  (1,  6,  3,  24.90),
  (2,  3,  1,  79.90),
  (2,  8,  5,   6.90),
  (3,  12, 1,  89.90),
  (4,  4,  1, 349.00),
  (5,  5,  2, 129.90),
  (5,  7,  1,  18.50),
  (6,  9,  1,  99.00),
  (6,  6,  2,  24.90),
  (7,  11, 2,  45.00),
  (7,  3,  1,  79.90),
  (8,  1,  1, 289.90),
  (9,  7,  4,  18.50),
  (9,  8,  2,   6.90),
  (10, 5,  1, 129.90);

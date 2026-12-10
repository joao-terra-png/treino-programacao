-- Banco de exemplo "escola": alunos, professores, disciplinas e matrículas (com as notas).
-- Carregue com ".banco escola".
CREATE TABLE professores (
  id           INTEGER PRIMARY KEY,
  nome         TEXT NOT NULL,
  departamento TEXT NOT NULL
);

CREATE TABLE disciplinas (
  id            INTEGER PRIMARY KEY,
  codigo        TEXT NOT NULL UNIQUE,
  nome          TEXT NOT NULL,
  creditos      INTEGER NOT NULL,
  professor_id  INTEGER REFERENCES professores(id)
);

CREATE TABLE alunos (
  id      INTEGER PRIMARY KEY,
  nome    TEXT NOT NULL,
  curso   TEXT NOT NULL,
  ingresso INTEGER NOT NULL,          -- ano de entrada
  cidade  TEXT
);

CREATE TABLE matriculas (
  aluno_id      INTEGER NOT NULL REFERENCES alunos(id),
  disciplina_id INTEGER NOT NULL REFERENCES disciplinas(id),
  semestre      TEXT NOT NULL,        -- "2025-1", "2025-2"
  nota          REAL,                 -- NULL = ainda cursando
  frequencia    INTEGER NOT NULL,     -- em %
  PRIMARY KEY (aluno_id, disciplina_id, semestre)
);

INSERT INTO professores VALUES
  (1, 'Profa. Helena Prado',  'Computação'),
  (2, 'Prof. Marcos Teixeira', 'Computação'),
  (3, 'Profa. Lúcia Ramos',   'Matemática'),
  (4, 'Prof. Otávio Silva',   'Estatística');

INSERT INTO disciplinas VALUES
  (1, 'CC101', 'Algoritmos e Programação', 6, 1),
  (2, 'CC201', 'Estruturas de Dados',      4, 2),
  (3, 'CC202', 'Banco de Dados',           4, 1),
  (4, 'MA101', 'Cálculo 1',                6, 3),
  (5, 'ES101', 'Probabilidade',            4, 4),
  (6, 'CC301', 'Redes de Computadores',    4, NULL);

INSERT INTO alunos VALUES
  (1,  'Alice',    'Ciência da Computação',  2024, 'São Carlos'),
  (2,  'Bernardo', 'Ciência da Computação',  2024, 'Araraquara'),
  (3,  'Camila',   'Engenharia de Computação', 2023, 'São Carlos'),
  (4,  'Davi',     'Ciência da Computação',  2025, NULL),
  (5,  'Eduarda',  'Estatística',            2023, 'Ribeirão Preto'),
  (6,  'Felipe',   'Engenharia de Computação', 2025, 'São Carlos'),
  (7,  'Giovana',  'Ciência da Computação',  2023, 'Rio Claro'),
  (8,  'Henrique', 'Estatística',            2024, 'São Carlos'),
  (9,  'Isabela',  'Ciência da Computação',  2025, 'Araraquara');

INSERT INTO matriculas VALUES
  (1, 1, '2024-1', 8.5,  95),
  (1, 4, '2024-1', 6.0,  80),
  (1, 2, '2024-2', 9.0,  100),
  (1, 3, '2025-1', NULL, 90),
  (2, 1, '2024-1', 4.5,  70),
  (2, 1, '2024-2', 7.0,  85),
  (2, 4, '2024-1', 5.5,  75),
  (3, 1, '2023-1', 9.5,  100),
  (3, 2, '2023-2', 8.0,  90),
  (3, 3, '2024-1', 7.5,  88),
  (3, 6, '2025-1', NULL, 92),
  (5, 5, '2023-1', 10.0, 100),
  (5, 4, '2023-1', 7.0,  85),
  (6, 1, '2025-1', NULL, 60),
  (7, 1, '2023-1', 6.5,  78),
  (7, 2, '2023-2', 3.0,  65),
  (7, 2, '2024-1', 6.0,  80),
  (8, 5, '2024-1', 8.0,  90),
  (8, 4, '2024-1', 4.0,  70),
  (9, 1, '2025-1', NULL, 98);

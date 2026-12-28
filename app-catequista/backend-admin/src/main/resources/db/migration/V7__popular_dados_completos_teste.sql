INSERT INTO catequista (nome, telefone, email, senha)
SELECT v.nome, v.telefone, v.email, ref.senha
FROM (VALUES
    ('Pe. Ricardo Almeida', '(61) 98100-1001', 'ricardo.almeida@paroquia.org'),
    ('Fernanda Cristina Lopes', '(61) 98100-1002', 'fernanda.lopes@paroquia.org'),
    ('Carlos Eduardo Mendes', '(61) 98100-1003', 'carlos.mendes@paroquia.org'),
    ('Luciana Aparecida Rocha', '(61) 98100-1004', 'luciana.rocha@paroquia.org')
) AS v(nome, telefone, email)
CROSS JOIN (
    SELECT senha FROM catequista ORDER BY id LIMIT 1
) AS ref
ON CONFLICT (email) DO NOTHING;

INSERT INTO turma (catequista_id, nome_turma, ano_letivo)
SELECT c.id, v.nome_turma, v.ano_letivo
FROM (VALUES
    ('fernanda.lopes@paroquia.org', '1ª Eucaristia - Turma Santa Clara (Sáb 10h30)', 2026),
    ('carlos.mendes@paroquia.org', '1ª Eucaristia - Turma São José (Dom 08h30)', 2026),
    ('luciana.rocha@paroquia.org', 'Crisma de Jovens - Turma São Carlo Acutis (Sáb 16h)', 2026),
    ('ricardo.almeida@paroquia.org', 'Crisma de Adultos - Turma Santa Teresa d''Ávila (Qui 20h)', 2026),
    ('fernanda.lopes@paroquia.org', 'Perseverança - Turma Nossa Senhora do Carmo (Dom 11h)', 2026),
    ('carlos.mendes@paroquia.org', 'Batismo - Turma Sagrada Família (Sáb 14h)', 2026)
) AS v(email, nome_turma, ano_letivo)
JOIN catequista c ON c.email = v.email
WHERE NOT EXISTS (
    SELECT 1 FROM turma ex
    WHERE ex.nome_turma = v.nome_turma AND ex.ano_letivo = v.ano_letivo
);

UPDATE catequizando c
SET telefone = v.telefone,
    data_nascimento = v.data_nascimento,
    cep = v.cep,
    endereco_completo = v.endereco_completo,
    nome_pai = v.nome_pai,
    estado_civil_pai = v.estado_civil_pai,
    telefone_pai = v.telefone_pai,
    nome_mae = v.nome_mae,
    estado_civil_mae = v.estado_civil_mae,
    telefone_mae = v.telefone_mae,
    batizado = v.batizado,
    url_certidao_batismo = v.url_certidao_batismo,
    primeira_comunhao = v.primeira_comunhao,
    url_comprovante_comunhao = v.url_comprovante_comunhao
FROM (VALUES
    ('111.222.333-44', '(61) 99101-1001', DATE '2016-03-14', '72025-050', 'QSF 05 Conjunto A Casa 12, Taguatinga Sul - DF', 'Roberto dos Santos', 'Casado', '(61) 98201-1001', 'Patrícia Alves dos Santos', 'Casada', '(61) 98301-1001', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80', FALSE, NULL::text),
    ('222.333.444-55', '(61) 99101-1002', DATE '2016-07-22', '72025-070', 'QSF 07 Conjunto B Casa 08, Taguatinga Sul - DF', 'Marcelo Oliveira Costa', 'Casado', '(61) 98201-1002', 'Renata Souza Costa', 'Casada', '(61) 98301-1002', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=batismo-mariana', FALSE, NULL::text),
    ('333.444.555-66', '(61) 99101-1003', DATE '2015-11-09', '72025-110', 'QSF 11 Conjunto D Casa 21, Taguatinga Sul - DF', 'Henrique Pereira Filho', 'Divorciado', '(61) 98201-1003', 'Camila Mendes Pereira', 'Divorciada', '(61) 98301-1003', TRUE, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80', FALSE, NULL::text),
    ('444.555.666-77', '(61) 99101-1004', DATE '2016-01-30', '72025-130', 'QSF 13 Conjunto C Casa 05, Taguatinga Sul - DF', 'Fábio Ferreira Lima', 'Casado', '(61) 98201-1004', 'Juliana Castro Lima', 'Casada', '(61) 98301-1004', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80', FALSE, NULL::text),
    ('555.666.777-88', '(61) 99101-1005', DATE '2010-06-18', '72020-010', 'CSB 02 Lote 04 Apto 302, Taguatinga Sul - DF', 'André Souza Rodrigues', 'Casado', '(61) 98201-1005', 'Aline Martins Rodrigues', 'Casada', '(61) 98301-1005', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=comunhao-gabriel'),
    ('666.777.888-99', '(61) 99101-1006', DATE '2016-09-05', '72025-090', 'QSF 09 Conjunto E Casa 14, Taguatinga Sul - DF', 'Rodrigo Alves Martins', 'Casado', '(61) 98201-1006', 'Vanessa Dias Martins', 'Casada', '(61) 98301-1006', TRUE, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80', FALSE, NULL::text),
    ('777.888.999-00', '(61) 99101-1007', DATE '2015-12-19', '72025-150', 'QSF 15 Conjunto A Casa 03, Taguatinga Sul - DF', 'Leandro Ribeiro Silva', 'Solteiro', '(61) 98201-1007', 'Tatiane Nogueira Ribeiro', 'Solteira', '(61) 98301-1007', FALSE, NULL::text, FALSE, NULL::text),
    ('888.999.000-11', '(61) 99101-1008', DATE '2016-04-27', '72025-030', 'QSF 03 Conjunto B Casa 19, Taguatinga Sul - DF', 'Thiago Castro Barbosa', 'Casado', '(61) 98201-1008', 'Beatriz Gomes Barbosa', 'Casada', '(61) 98301-1008', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=batismo-helena', FALSE, NULL::text),
    ('999.000.111-22', '(61) 99101-1009', DATE '2016-08-11', '72025-010', 'QSF 01 Conjunto F Casa 09, Taguatinga Sul - DF', 'Eduardo Lucca Almeida', 'Casado', '(61) 98201-1009', 'Daniela Rocha Almeida', 'Casada', '(61) 98301-1009', FALSE, NULL::text, FALSE, NULL::text),
    ('012.345.678-90', '(61) 99101-1010', DATE '2015-10-03', '71900-100', 'Avenida das Araucárias Lote 1500 Apto 704, Águas Claras - DF', 'Gustavo Gomes Cardoso', 'Casado', '(61) 98201-1010', 'Priscila Farias Cardoso', 'Casada', '(61) 98301-1010', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80', FALSE, NULL::text),
    ('123.789.456-01', '(61) 99101-1011', DATE '2016-02-15', '72025-120', 'QSF 12 Conjunto C Casa 17, Taguatinga Sul - DF', 'Rafael Vieira Rocha', 'Separado', '(61) 98201-1011', 'Larissa Moreira Rocha', 'Separada', '(61) 98301-1011', TRUE, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80', FALSE, NULL::text),
    ('234.890.567-12', '(61) 99101-1012', DATE '2010-05-29', '72025-060', 'QSF 06 Conjunto A Casa 25, Taguatinga Sul - DF', 'Bruno Dias Moreira', 'Casado', '(61) 98201-1012', 'Cláudia Teixeira Moreira', 'Casada', '(61) 98301-1012', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80', TRUE, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80'),
    ('345.901.678-23', '(61) 99101-1013', DATE '2010-11-12', '72025-080', 'QSF 08 Conjunto D Casa 11, Taguatinga Sul - DF', 'Sérgio Henrique Ramos', 'Casado', '(61) 98201-1013', 'Mônica Borges Ramos', 'Casada', '(61) 98301-1013', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=batismo-pedro', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=comunhao-pedro'),
    ('456.012.789-34', '(61) 99101-1014', DATE '2011-01-20', '71907-540', 'Rua 19 Sul Lote 08 Apto 401, Águas Claras - DF', 'Paulo Nogueira Teixeira', 'Casado', '(61) 98201-1014', 'Simone Carvalho Teixeira', 'Casada', '(61) 98301-1014', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80'),
    ('567.123.890-45', '(61) 99101-1015', DATE '1997-08-04', '72020-080', 'CSB 08 Lote 02 Apto 605, Taguatinga Sul - DF', 'Antônio Cavalcanti Farias', 'Viúvo', '(61) 98201-1015', 'Helena Maria Farias', 'Casada', '(61) 98301-1015', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=batismo-arthur', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=comunhao-arthur'),
    ('678.234.901-56', '(61) 99101-1016', DATE '1994-04-17', '71936-250', 'Avenida Castanheiras Lote 920 Apto 1102, Águas Claras - DF', 'José Moura Guimarães', 'Casado', '(61) 98201-1016', 'Tereza Cristina Guimarães', 'Casada', '(61) 98301-1016', TRUE, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80'),
    ('789.345.012-67', '(61) 99101-1017', DATE '2013-07-08', '72025-100', 'QSF 10 Conjunto B Casa 06, Taguatinga Sul - DF', 'Márcio Correia Duarte', 'Casado', '(61) 98201-1017', 'Cristiane Pires Duarte', 'Casada', '(61) 98301-1017', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=comunhao-lorenzo'),
    ('890.456.123-78', '(61) 99101-1018', DATE '2013-09-25', '72025-040', 'QSF 04 Conjunto C Casa 18, Taguatinga Sul - DF', 'Daniel Freitas Carvalho', 'Casado', '(61) 98201-1018', 'Fabiana Costa Carvalho', 'Casada', '(61) 98301-1018', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=batismo-alice', TRUE, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80'),
    ('901.567.234-89', '(61) 99101-1019', DATE '2014-05-16', '72025-020', 'QSF 02 Conjunto A Casa 07, Taguatinga Sul - DF', 'Marcos Arcanjo Borges', 'Casado', '(61) 98201-1019', 'Adriana Lima Borges', 'Casada', '(61) 98301-1019', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80'),
    ('019.283.746-50', '(61) 99101-1020', DATE '2009-12-01', '72025-140', 'QSF 14 Conjunto D Casa 22, Taguatinga Sul - DF', 'Cláudio Monteiro Pires', 'Divorciado', '(61) 98201-1020', 'Eliane Santana Pires', 'Divorciada', '(61) 98301-1020', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=batismo-cecilia', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=comunhao-cecilia')
) AS v(cpf, telefone, data_nascimento, cep, endereco_completo, nome_pai, estado_civil_pai, telefone_pai, nome_mae, estado_civil_mae, telefone_mae, batizado, url_certidao_batismo, primeira_comunhao, url_comprovante_comunhao)
WHERE c.cpf = v.cpf
  AND c.data_nascimento IS NULL;

INSERT INTO catequizando (
    cpf, nome, telefone, email, data_nascimento, cep, endereco_completo,
    nome_pai, estado_civil_pai, telefone_pai,
    nome_mae, estado_civil_mae, telefone_mae,
    batizado, url_certidao_batismo, primeira_comunhao, url_comprovante_comunhao
)
SELECT
    v.cpf, v.nome, v.telefone, v.email, v.data_nascimento, v.cep, v.endereco_completo,
    v.nome_pai, v.estado_civil_pai, v.telefone_pai,
    v.nome_mae, v.estado_civil_mae, v.telefone_mae,
    v.batizado, v.url_certidao_batismo, v.primeira_comunhao, v.url_comprovante_comunhao
FROM (VALUES
    ('410.100.001-01', 'Clara Beatriz Nogueira', '(61) 99201-2001', 'clara.nogueira@email.com', DATE '2016-05-14', '72025-050', 'QSF 05 Conjunto C Casa 10, Taguatinga Sul - DF', 'Carlos Nogueira Júnior', 'Casado', '(61) 98401-2001', 'Fernanda Beatriz Nogueira', 'Casada', '(61) 98501-2001', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80', FALSE, NULL::text),
    ('410.100.002-02', 'João Miguel Ferreira', '(61) 99201-2002', 'joao.ferreira@email.com', DATE '2016-08-21', '72025-070', 'QSF 07 Conjunto A Casa 15, Taguatinga Sul - DF', 'Alexandre Ferreira', 'Casado', '(61) 98401-2002', 'Mariana Duarte Ferreira', 'Casada', '(61) 98501-2002', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=batismo-joao-miguel', FALSE, NULL::text),
    ('410.100.003-03', 'Maria Eduarda Batista', '(61) 99201-2003', 'maria.batista@email.com', DATE '2015-10-09', '72025-090', 'QSF 09 Conjunto B Casa 04, Taguatinga Sul - DF', 'Wellington Batista', 'Divorciado', '(61) 98401-2003', 'Sandra Regina Batista', 'Divorciada', '(61) 98501-2003', TRUE, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80', FALSE, NULL::text),
    ('410.100.004-04', 'Rafael Augusto Santana', '(61) 99201-2004', 'rafael.santana@email.com', DATE '2016-02-03', '72025-110', 'QSF 11 Conjunto E Casa 19, Taguatinga Sul - DF', 'Augusto César Santana', 'Casado', '(61) 98401-2004', 'Carolina Silva Santana', 'Casada', '(61) 98501-2004', FALSE, NULL::text, FALSE, NULL::text),
    ('410.100.005-05', 'Lívia Carolina Rezende', '(61) 99201-2005', 'livia.rezende@email.com', DATE '2016-06-28', '72020-040', 'CSB 04 Lote 03 Apto 201, Taguatinga Sul - DF', 'Guilherme Rezende', 'Casado', '(61) 98401-2005', 'Natália Rezende', 'Casada', '(61) 98501-2005', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80', FALSE, NULL::text),
    ('410.100.006-06', 'Heitor Emanuel Tavares', '(61) 99201-2006', 'heitor.tavares@email.com', DATE '2015-12-11', '72025-130', 'QSF 13 Conjunto B Casa 23, Taguatinga Sul - DF', 'Emanuel Tavares', 'Casado', '(61) 98401-2006', 'Débora Cristina Tavares', 'Casada', '(61) 98501-2006', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=batismo-heitor', FALSE, NULL::text),
    ('410.100.007-07', 'Isadora Vitória Campos', '(61) 99201-2007', 'isadora.campos@email.com', DATE '2016-04-02', '71900-100', 'Avenida das Castanheiras Lote 820 Apto 503, Águas Claras - DF', 'Vitor Hugo Campos', 'Solteiro', '(61) 98401-2007', 'Amanda Paula Campos', 'Solteira', '(61) 98501-2007', TRUE, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80', FALSE, NULL::text),
    ('410.100.008-08', 'Theo Henrique Azevedo', '(61) 99201-2008', 'theo.azevedo@email.com', DATE '2016-09-17', '72025-030', 'QSF 03 Conjunto D Casa 07, Taguatinga Sul - DF', 'Ricardo Azevedo', 'Casado', '(61) 98401-2008', 'Flávia Mendes Azevedo', 'Casada', '(61) 98501-2008', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80', FALSE, NULL::text),
    ('410.100.009-09', 'Giovanna Letícia Barros', '(61) 99201-2009', 'giovanna.barros@email.com', DATE '2010-03-19', '72025-060', 'QSF 06 Conjunto C Casa 14, Taguatinga Sul - DF', 'Fábio Barros', 'Casado', '(61) 98401-2009', 'Letícia Nunes Barros', 'Casada', '(61) 98501-2009', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=comunhao-giovanna'),
    ('410.100.010-10', 'Samuel Davi Pacheco', '(61) 99201-2010', 'samuel.pacheco@email.com', DATE '2010-07-04', '72025-080', 'QSF 08 Conjunto A Casa 16, Taguatinga Sul - DF', 'Davi Pacheco', 'Casado', '(61) 98401-2010', 'Érika Souza Pacheco', 'Casada', '(61) 98501-2010', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=batismo-samuel', TRUE, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80'),
    ('410.100.011-11', 'Yasmin Aparecida Moura', '(61) 99201-2011', 'yasmin.moura@email.com', DATE '2011-02-26', '72025-100', 'QSF 10 Conjunto D Casa 09, Taguatinga Sul - DF', 'Wagner Moura Leite', 'Separado', '(61) 98401-2011', 'Rosângela Aparecida Moura', 'Separada', '(61) 98501-2011', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80'),
    ('410.100.012-12', 'Cauã Vinicius Peixoto', '(61) 99201-2012', 'caua.peixoto@email.com', DATE '2010-10-15', '72300-500', 'QR 108 Conjunto 05 Casa 12, Samambaia Sul - DF', 'Vinicius Peixoto', 'Casado', '(61) 98401-2012', 'Elaine Cristina Peixoto', 'Casada', '(61) 98501-2012', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=batismo-caua', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=comunhao-caua'),
    ('410.100.013-13', 'Ester Manoela Siqueira', '(61) 99201-2013', 'ester.siqueira@email.com', DATE '2011-05-08', '72025-120', 'QSF 12 Conjunto A Casa 20, Taguatinga Sul - DF', 'Manoel Siqueira', 'Casado', '(61) 98401-2013', 'Lucimar Siqueira', 'Casada', '(61) 98501-2013', TRUE, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80'),
    ('410.100.014-14', 'Murilo César Vasconcelos', '(61) 99201-2014', 'murilo.vasconcelos@email.com', DATE '2010-08-30', '71928-720', 'Rua 33 Norte Lote 05 Apto 902, Águas Claras - DF', 'César Vasconcelos', 'Casado', '(61) 98401-2014', 'Beatriz Vasconcelos', 'Casada', '(61) 98501-2014', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=comunhao-murilo'),
    ('410.100.015-15', 'Rebeca Helena Aguiar', '(61) 99201-2015', 'rebeca.aguiar@email.com', DATE '2013-04-11', '72025-040', 'QSF 04 Conjunto B Casa 13, Taguatinga Sul - DF', 'Márcio Aguiar', 'Casado', '(61) 98401-2015', 'Silvia Helena Aguiar', 'Casada', '(61) 98501-2015', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80', TRUE, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80'),
    ('410.100.016-16', 'Isaac Benjamim Fonseca', '(61) 99201-2016', 'isaac.fonseca@email.com', DATE '2013-11-23', '72025-020', 'QSF 02 Conjunto C Casa 05, Taguatinga Sul - DF', 'Benjamim Fonseca', 'Casado', '(61) 98401-2016', 'Gisele Martins Fonseca', 'Casada', '(61) 98501-2016', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=batismo-isaac', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=comunhao-isaac'),
    ('410.100.017-17', 'Melissa Fernanda Braga', '(61) 99201-2017', 'melissa.braga@email.com', DATE '2013-06-07', '72025-140', 'QSF 14 Conjunto A Casa 08, Taguatinga Sul - DF', 'Fernando Braga', 'Divorciado', '(61) 98401-2017', 'Cíntia Braga', 'Divorciada', '(61) 98501-2017', TRUE, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80'),
    ('410.100.018-18', 'Danilo Roberto Macedo', '(61) 99201-2018', 'danilo.macedo@email.com', DATE '1992-09-14', '72020-050', 'CSB 05 Lote 01 Apto 408, Taguatinga Sul - DF', 'Roberto Macedo', 'Casado', '(61) 98401-2018', 'Maria das Graças Macedo', 'Casada', '(61) 98501-2018', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=batismo-danilo', FALSE, NULL::text),
    ('410.100.019-19', 'Juliana Patrícia Queiroz', '(61) 99201-2019', 'juliana.queiroz@email.com', DATE '1996-01-28', '72025-050', 'QSF 05 Conjunto D Casa 03, Taguatinga Sul - DF', 'Antônio Queiroz', 'Viúvo', '(61) 98401-2019', 'Sônia Maria Queiroz', 'Casada', '(61) 98501-2019', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80', TRUE, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80'),
    ('410.100.020-20', 'Renato Augusto Cavalcante', '(61) 99201-2020', 'renato.cavalcante@email.com', DATE '1989-11-05', '72006-180', 'Rua 04 Chácara 112 Casa 02, Vicente Pires - DF', 'Augusto Cavalcante', 'Casado', '(61) 98401-2020', 'Neuza Cavalcante', 'Casada', '(61) 98501-2020', FALSE, NULL::text, FALSE, NULL::text),
    ('410.100.021-21', 'Camila Vitória Soares', '(61) 99201-2021', 'camila.soares@email.com', DATE '1999-03-22', '71907-540', 'Rua 19 Sul Lote 12 Apto 804, Águas Claras - DF', 'Luiz Carlos Soares', 'Casado', '(61) 98401-2021', 'Margarida Soares', 'Casada', '(61) 98501-2021', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=comunhao-camila'),
    ('410.100.022-22', 'Felipe Gabriel Amaral', '(61) 99201-2022', 'felipe.amaral@email.com', DATE '2001-07-16', '72025-150', 'QSF 15 Conjunto C Casa 17, Taguatinga Sul - DF', 'Jorge Amaral', 'Casado', '(61) 98401-2022', 'Vera Lúcia Amaral', 'Casada', '(61) 98501-2022', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=batismo-felipe', FALSE, NULL::text),
    (NULL::varchar, 'Pietro Lucas Mendonça', '(61) 99201-2023', 'pietro.mendonca@email.com', DATE '2017-01-19', '72025-070', 'QSF 07 Conjunto D Casa 06, Taguatinga Sul - DF', 'Lucas Mendonça', 'Casado', '(61) 98401-2023', 'Bárbara Mendonça', 'Casada', '(61) 98501-2023', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80', FALSE, NULL::text),
    (NULL::varchar, 'Antonella Maria Bezerra', '(61) 99201-2024', 'antonella.bezerra@email.com', DATE '2016-10-08', '72025-090', 'QSF 09 Conjunto A Casa 11, Taguatinga Sul - DF', 'Mateus Bezerra', 'Casado', '(61) 98401-2024', 'Taís Bezerra', 'Casada', '(61) 98501-2024', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=batismo-antonella', FALSE, NULL::text),
    (NULL::varchar, 'Gael Henrique Lacerda', '(61) 99201-2025', 'gael.lacerda@email.com', DATE '2024-04-12', '72025-010', 'QSF 01 Conjunto B Casa 14, Taguatinga Sul - DF', 'Henrique Lacerda', 'Casado', '(61) 98401-2025', 'Paula Cristina Lacerda', 'Casada', '(61) 98501-2025', FALSE, NULL::text, FALSE, NULL::text),
    (NULL::varchar, 'Maitê Sofia Vasques', '(61) 99201-2026', 'maite.vasques@email.com', DATE '2024-08-25', '72025-050', 'QSF 05 Conjunto E Casa 09, Taguatinga Sul - DF', 'Diego Vasques', 'Casado', '(61) 98401-2026', 'Luana Vasques', 'Casada', '(61) 98501-2026', FALSE, NULL::text, FALSE, NULL::text),
    (NULL::varchar, 'Noah Bernardo Mesquita', '(61) 99201-2027', 'noah.mesquita@email.com', DATE '2023-11-30', '72025-110', 'QSF 11 Conjunto A Casa 02, Taguatinga Sul - DF', 'Bernardo Mesquita', 'Solteiro', '(61) 98401-2027', 'Rafaela Mesquita', 'Solteira', '(61) 98501-2027', FALSE, NULL::text, FALSE, NULL::text),
    (NULL::varchar, 'Aurora Gabriela Dantas', '(61) 99201-2028', 'aurora.dantas@email.com', DATE '2024-02-14', '72025-130', 'QSF 13 Conjunto D Casa 16, Taguatinga Sul - DF', 'Gabriel Dantas', 'Casado', '(61) 98401-2028', 'Bianca Dantas', 'Casada', '(61) 98501-2028', FALSE, NULL::text, FALSE, NULL::text),
    (NULL::varchar, 'Benício José Miranda', '(61) 99201-2029', 'benicio.miranda@email.com', DATE '2016-06-03', '72025-080', 'QSF 08 Conjunto B Casa 10, Taguatinga Sul - DF', 'José Roberto Miranda', 'Casado', '(61) 98401-2029', 'Karina Miranda', 'Casada', '(61) 98501-2029', TRUE, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80', FALSE, NULL::text),
    (NULL::varchar, 'Luna Valentina Brito', '(61) 99201-2030', 'luna.brito@email.com', DATE '2015-09-21', '72025-060', 'QSF 06 Conjunto D Casa 04, Taguatinga Sul - DF', 'Tiago Brito', 'Divorciado', '(61) 98401-2030', 'Vanessa Brito', 'Divorciada', '(61) 98501-2030', FALSE, NULL::text, FALSE, NULL::text)
) AS v(
    cpf, nome, telefone, email, data_nascimento, cep, endereco_completo,
    nome_pai, estado_civil_pai, telefone_pai,
    nome_mae, estado_civil_mae, telefone_mae,
    batizado, url_certidao_batismo, primeira_comunhao, url_comprovante_comunhao
)
WHERE NOT EXISTS (
    SELECT 1 FROM catequizando ex
    WHERE (v.cpf IS NOT NULL AND ex.cpf = v.cpf)
       OR (v.cpf IS NULL AND ex.nome = v.nome AND ex.email = v.email)
);

INSERT INTO matricula_turma (catequizando_matricula, turma_id, status_matricula)
SELECT c.matricula, t.id, v.status_matricula
FROM (VALUES
    ('clara.nogueira@email.com', '1ª Eucaristia - Turma Santa Clara (Sáb 10h30)', 'ATIVA'),
    ('joao.ferreira@email.com', '1ª Eucaristia - Turma Santa Clara (Sáb 10h30)', 'ATIVA'),
    ('maria.batista@email.com', '1ª Eucaristia - Turma Santa Clara (Sáb 10h30)', 'ATIVA'),
    ('rafael.santana@email.com', '1ª Eucaristia - Turma Santa Clara (Sáb 10h30)', 'ATIVA'),
    ('pietro.mendonca@email.com', '1ª Eucaristia - Turma Santa Clara (Sáb 10h30)', 'ATIVA'),
    ('antonella.bezerra@email.com', '1ª Eucaristia - Turma Santa Clara (Sáb 10h30)', 'ATIVA'),
    ('livia.rezende@email.com', '1ª Eucaristia - Turma São José (Dom 08h30)', 'ATIVA'),
    ('heitor.tavares@email.com', '1ª Eucaristia - Turma São José (Dom 08h30)', 'ATIVA'),
    ('isadora.campos@email.com', '1ª Eucaristia - Turma São José (Dom 08h30)', 'ATIVA'),
    ('theo.azevedo@email.com', '1ª Eucaristia - Turma São José (Dom 08h30)', 'ATIVA'),
    ('benicio.miranda@email.com', '1ª Eucaristia - Turma São José (Dom 08h30)', 'ATIVA'),
    ('luna.brito@email.com', '1ª Eucaristia - Turma São José (Dom 08h30)', 'TRANCADA'),
    ('giovanna.barros@email.com', 'Crisma de Jovens - Turma São Carlo Acutis (Sáb 16h)', 'ATIVA'),
    ('samuel.pacheco@email.com', 'Crisma de Jovens - Turma São Carlo Acutis (Sáb 16h)', 'ATIVA'),
    ('yasmin.moura@email.com', 'Crisma de Jovens - Turma São Carlo Acutis (Sáb 16h)', 'ATIVA'),
    ('caua.peixoto@email.com', 'Crisma de Jovens - Turma São Carlo Acutis (Sáb 16h)', 'ATIVA'),
    ('ester.siqueira@email.com', 'Crisma de Jovens - Turma São Carlo Acutis (Sáb 16h)', 'ATIVA'),
    ('murilo.vasconcelos@email.com', 'Crisma de Jovens - Turma São Carlo Acutis (Sáb 16h)', 'ATIVA'),
    ('laura.teixeira@email.com', 'Crisma de Jovens - Turma São Carlo Acutis (Sáb 16h)', 'TRANSFERIDA'),
    ('danilo.macedo@email.com', 'Crisma de Adultos - Turma Santa Teresa d''Ávila (Qui 20h)', 'ATIVA'),
    ('juliana.queiroz@email.com', 'Crisma de Adultos - Turma Santa Teresa d''Ávila (Qui 20h)', 'ATIVA'),
    ('renato.cavalcante@email.com', 'Crisma de Adultos - Turma Santa Teresa d''Ávila (Qui 20h)', 'ATIVA'),
    ('camila.soares@email.com', 'Crisma de Adultos - Turma Santa Teresa d''Ávila (Qui 20h)', 'ATIVA'),
    ('felipe.amaral@email.com', 'Crisma de Adultos - Turma Santa Teresa d''Ávila (Qui 20h)', 'ATIVA'),
    ('rebeca.aguiar@email.com', 'Perseverança - Turma Nossa Senhora do Carmo (Dom 11h)', 'ATIVA'),
    ('isaac.fonseca@email.com', 'Perseverança - Turma Nossa Senhora do Carmo (Dom 11h)', 'ATIVA'),
    ('melissa.braga@email.com', 'Perseverança - Turma Nossa Senhora do Carmo (Dom 11h)', 'ATIVA'),
    ('lorenzo.duarte@email.com', 'Perseverança - Turma Nossa Senhora do Carmo (Dom 11h)', 'ATIVA'),
    ('alice.carvalho@email.com', 'Perseverança - Turma Nossa Senhora do Carmo (Dom 11h)', 'ATIVA'),
    ('miguel.borges@email.com', 'Perseverança - Turma Nossa Senhora do Carmo (Dom 11h)', 'ATIVA'),
    ('gael.lacerda@email.com', 'Batismo - Turma Sagrada Família (Sáb 14h)', 'ATIVA'),
    ('maite.vasques@email.com', 'Batismo - Turma Sagrada Família (Sáb 14h)', 'ATIVA'),
    ('noah.mesquita@email.com', 'Batismo - Turma Sagrada Família (Sáb 14h)', 'ATIVA'),
    ('aurora.dantas@email.com', 'Batismo - Turma Sagrada Família (Sáb 14h)', 'ATIVA'),
    ('davi.almeida@email.com', 'Batismo - Preparação de Pais e Padrinhos', 'ATIVA'),
    ('enzo.ribeiro@email.com', 'Batismo - Preparação de Pais e Padrinhos', 'ATIVA'),
    ('rafael.santana@email.com', 'Batismo - Preparação de Pais e Padrinhos', 'ATIVA'),
    ('renato.cavalcante@email.com', 'Batismo - Preparação de Pais e Padrinhos', 'ATIVA'),
    ('clara.nogueira@email.com', '1ª Eucaristia - Turma São Pedro (Sáb 09h)', 'TRANSFERIDA'),
    ('giovanna.barros@email.com', '1ª Eucaristia - Turma São João (Ciclo 2025 Concluído)', 'CONCLUIDA'),
    ('samuel.pacheco@email.com', '1ª Eucaristia - Turma São João (Ciclo 2025 Concluído)', 'CONCLUIDA'),
    ('rebeca.aguiar@email.com', '1ª Eucaristia - Turma São João (Ciclo 2025 Concluído)', 'CONCLUIDA'),
    ('isaac.fonseca@email.com', '1ª Eucaristia - Turma São João (Ciclo 2025 Concluído)', 'CONCLUIDA'),
    ('caua.peixoto@email.com', 'Crisma - Turma Santa Teresinha (Ciclo 2025 Concluído)', 'CONCLUIDA'),
    ('ester.siqueira@email.com', 'Crisma - Turma Santa Teresinha (Ciclo 2025 Concluído)', 'TRANCADA')
) AS v(email, nome_turma, status_matricula)
JOIN catequizando c ON c.email = v.email
JOIN turma t ON t.nome_turma = v.nome_turma
WHERE NOT EXISTS (
    SELECT 1 FROM matricula_turma ex
    WHERE ex.catequizando_matricula = c.matricula AND ex.turma_id = t.id
);

INSERT INTO aula (turma_id, data, pin, horario_expiracao, descricao_conteudo, status, encerrado_em)
SELECT t.id, v.data, v.pin, v.horario_expiracao, v.descricao_conteudo, v.status, v.encerrado_em
FROM (VALUES
    ('1ª Eucaristia - Turma Santa Clara (Sáb 10h30)', DATE '2026-09-12', NULL::varchar, TIMESTAMP '2026-09-12 12:30:00', 'Acolhida das Famílias e Apresentação da Bíblia', 'ENCERRADA', TIMESTAMP '2026-09-12 12:15:00'),
    ('1ª Eucaristia - Turma Santa Clara (Sáb 10h30)', DATE '2026-09-19', NULL::varchar, TIMESTAMP '2026-09-19 12:30:00', 'A Santíssima Trindade e o Sinal da Cruz', 'ENCERRADA', TIMESTAMP '2026-09-19 12:10:00'),
    ('1ª Eucaristia - Turma Santa Clara (Sáb 10h30)', DATE '2026-09-26', NULL::varchar, TIMESTAMP '2026-09-26 12:30:00', 'Os Mandamentos da Lei de Deus no Dia a Dia', 'ENCERRADA', TIMESTAMP '2026-09-26 12:20:00'),
    ('1ª Eucaristia - Turma Santa Clara (Sáb 10h30)', DATE '2026-10-03', NULL::varchar, TIMESTAMP '2026-10-03 12:30:00', 'Maria, Mãe de Jesus e Nossa Mãe do Carmo', 'ENCERRADA', TIMESTAMP '2026-10-03 12:05:00'),
    ('1ª Eucaristia - Turma Santa Clara (Sáb 10h30)', DATE '2026-10-17', NULL::varchar, TIMESTAMP '2026-10-17 12:30:00', 'A Última Ceia e a Instituição da Eucaristia', 'ENCERRADA', TIMESTAMP '2026-10-17 12:25:00'),
    ('1ª Eucaristia - Turma São José (Dom 08h30)', DATE '2026-09-13', NULL::varchar, TIMESTAMP '2026-09-13 10:30:00', 'Deus nos Chama pelo Nome: Vocação e Batismo', 'ENCERRADA', TIMESTAMP '2026-09-13 10:15:00'),
    ('1ª Eucaristia - Turma São José (Dom 08h30)', DATE '2026-09-20', NULL::varchar, TIMESTAMP '2026-09-20 10:30:00', 'As Parábolas de Misericórdia no Evangelho de Lucas', 'ENCERRADA', TIMESTAMP '2026-09-20 10:20:00'),
    ('1ª Eucaristia - Turma São José (Dom 08h30)', DATE '2026-10-04', NULL::varchar, TIMESTAMP '2026-10-04 10:30:00', 'Preparação para a Primeira Confissão', 'ENCERRADA', TIMESTAMP '2026-10-04 10:10:00'),
    ('1ª Eucaristia - Turma São José (Dom 08h30)', DATE '2026-10-18', NULL::varchar, TIMESTAMP '2026-10-18 10:30:00', 'Os Gestos e Símbolos da Santa Missa', 'ENCERRADA', TIMESTAMP '2026-10-18 10:22:00'),
    ('Crisma de Jovens - Turma São Carlo Acutis (Sáb 16h)', DATE '2026-09-12', NULL::varchar, TIMESTAMP '2026-09-12 18:00:00', 'Juventude, Fé e Santidade no Mundo Digital', 'ENCERRADA', TIMESTAMP '2026-09-12 17:50:00'),
    ('Crisma de Jovens - Turma São Carlo Acutis (Sáb 16h)', DATE '2026-09-26', NULL::varchar, TIMESTAMP '2026-09-26 18:00:00', 'Os Sete Dons do Espírito Santo e o Discernimento', 'ENCERRADA', TIMESTAMP '2026-09-26 17:55:00'),
    ('Crisma de Jovens - Turma São Carlo Acutis (Sáb 16h)', DATE '2026-10-10', NULL::varchar, TIMESTAMP '2026-10-10 18:00:00', 'Eucaristia: A Estrada para o Céu segundo São Carlo Acutis', 'ENCERRADA', TIMESTAMP '2026-10-10 17:45:00'),
    ('Crisma de Jovens - Turma São Carlo Acutis (Sáb 16h)', DATE '2026-10-24', NULL::varchar, TIMESTAMP '2026-10-24 18:00:00', 'Doutrina Social da Igreja e Serviço aos Pobres', 'ENCERRADA', TIMESTAMP '2026-10-24 17:52:00'),
    ('Crisma de Adultos - Turma Santa Teresa d''Ávila (Qui 20h)', DATE '2026-09-17', NULL::varchar, TIMESTAMP '2026-09-17 22:00:00', 'Introdução à Oração Mental e Espiritualidade Carmelita', 'ENCERRADA', TIMESTAMP '2026-09-17 21:45:00'),
    ('Crisma de Adultos - Turma Santa Teresa d''Ávila (Qui 20h)', DATE '2026-10-01', NULL::varchar, TIMESTAMP '2026-10-01 22:00:00', 'A Profissão de Fé: Creio em Deus Pai Todo-Poderoso', 'ENCERRADA', TIMESTAMP '2026-10-01 21:50:00'),
    ('Crisma de Adultos - Turma Santa Teresa d''Ávila (Qui 20h)', DATE '2026-10-15', NULL::varchar, TIMESTAMP '2026-10-15 22:00:00', 'Os Sacramentos da Iniciação Cristã na Vida Adulta', 'ENCERRADA', TIMESTAMP '2026-10-15 21:48:00'),
    ('Crisma de Adultos - Turma Santa Teresa d''Ávila (Qui 20h)', DATE '2026-10-29', NULL::varchar, TIMESTAMP '2026-10-29 22:00:00', 'O Escapulário de Nossa Senhora do Carmo e a Vida em Comunidade', 'ENCERRADA', TIMESTAMP '2026-10-29 21:55:00'),
    ('Perseverança - Turma Nossa Senhora do Carmo (Dom 11h)', DATE '2026-09-20', NULL::varchar, TIMESTAMP '2026-09-20 12:45:00', 'Leitura Orante da Palavra (Lectio Divina)', 'ENCERRADA', TIMESTAMP '2026-09-20 12:30:00'),
    ('Perseverança - Turma Nossa Senhora do Carmo (Dom 11h)', DATE '2026-10-04', NULL::varchar, TIMESTAMP '2026-10-04 12:45:00', 'Amizade Cristã, Escolhas e Valores do Evangelho', 'ENCERRADA', TIMESTAMP '2026-10-04 12:35:00'),
    ('Perseverança - Turma Nossa Senhora do Carmo (Dom 11h)', DATE '2026-10-18', NULL::varchar, TIMESTAMP '2026-10-18 12:45:00', 'Participação nas Pastorais e Liturgia Paroquial', 'ENCERRADA', TIMESTAMP '2026-10-18 12:40:00'),
    ('Batismo - Turma Sagrada Família (Sáb 14h)', DATE '2026-09-19', NULL::varchar, TIMESTAMP '2026-09-19 16:30:00', 'O Sentido do Batismo e o Papel dos Pais e Padrinhos', 'ENCERRADA', TIMESTAMP '2026-09-19 16:15:00'),
    ('Batismo - Turma Sagrada Família (Sáb 14h)', DATE '2026-10-17', NULL::varchar, TIMESTAMP '2026-10-17 16:30:00', 'Os Sinais do Rito Batismal: Água, Óleo, Vela e Veste Branca', 'ENCERRADA', TIMESTAMP '2026-10-17 16:20:00'),
    ('Batismo - Preparação de Pais e Padrinhos', DATE '2026-09-26', NULL::varchar, TIMESTAMP '2026-09-26 11:30:00', 'A Família como Igreja Doméstica', 'ENCERRADA', TIMESTAMP '2026-09-26 11:20:00'),
    ('Batismo - Preparação de Pais e Padrinhos', DATE '2026-10-24', NULL::varchar, TIMESTAMP '2026-10-24 11:30:00', 'Compromisso Cristão na Educação da Fé', 'ENCERRADA', TIMESTAMP '2026-10-24 11:15:00'),
    ('Perseverança - Turma São Francisco (Sáb 10h30)', DATE '2026-09-26', NULL::varchar, TIMESTAMP '2026-09-26 12:30:00', 'São Francisco de Assis e o Cuidado com a Casa Comum', 'ENCERRADA', TIMESTAMP '2026-09-26 12:15:00'),
    ('Perseverança - Turma São Francisco (Sáb 10h30)', DATE '2026-10-17', NULL::varchar, TIMESTAMP '2026-10-17 12:30:00', 'As Obras de Misericórdia Corporais e Espirituais', 'ENCERRADA', TIMESTAMP '2026-10-17 12:20:00'),
    ('1ª Eucaristia - Turma São João (Ciclo 2025 Concluído)', DATE '2025-11-08', NULL::varchar, TIMESTAMP '2025-11-08 11:30:00', 'Retiro Espiritual de Preparação para a 1ª Eucaristia', 'ENCERRADA', TIMESTAMP '2025-11-08 11:15:00'),
    ('Crisma - Turma Santa Teresinha (Ciclo 2025 Concluído)', DATE '2025-11-15', NULL::varchar, TIMESTAMP '2025-11-15 17:30:00', 'Ensaio Geral e Confissões para a Celebração da Crisma', 'ENCERRADA', TIMESTAMP '2025-11-15 17:20:00')
) AS v(nome_turma, data, pin, horario_expiracao, descricao_conteudo, status, encerrado_em)
JOIN turma t ON t.nome_turma = v.nome_turma
WHERE NOT EXISTS (
    SELECT 1 FROM aula ex
    WHERE ex.turma_id = t.id AND ex.data = v.data AND ex.descricao_conteudo = v.descricao_conteudo
);

INSERT INTO aula (turma_id, data, pin, horario_expiracao, descricao_conteudo, status, encerrado_em)
SELECT t.id, CURRENT_DATE, v.pin, LOCALTIMESTAMP + INTERVAL '12 hours', v.descricao_conteudo, 'AO_VIVO', NULL::timestamp
FROM (VALUES
    ('1ª Eucaristia - Turma Santa Clara (Sáb 10h30)', 'EUC206', 'Adoração ao Santíssimo e Partilha do Pão'),
    ('Crisma de Jovens - Turma São Carlo Acutis (Sáb 16h)', 'CRM206', 'Testemunho Cristão, Missão e Envio dos Crismandos')
) AS v(nome_turma, pin, descricao_conteudo)
JOIN turma t ON t.nome_turma = v.nome_turma
WHERE NOT EXISTS (
    SELECT 1 FROM aula ex WHERE ex.pin = v.pin
)
  AND NOT EXISTS (
    SELECT 1 FROM aula ex2 WHERE ex2.turma_id = t.id AND ex2.descricao_conteudo = v.descricao_conteudo
);

UPDATE chamada ch
SET registrado_em = a.data::timestamp + INTERVAL '9 hours 15 minutes',
    observacao = COALESCE(ch.observacao, 'Presença confirmada via PIN')
FROM aula a
WHERE ch.aula_id = a.id
  AND ch.status_presenca = 'PRESENTE'
  AND ch.registrado_em IS NULL;

UPDATE chamada ch
SET status_presenca = 'JUSTIFICADA',
    presente = FALSE,
    registrado_em = NULL,
    observacao = 'Atestado médico enviado pela mãe via WhatsApp'
WHERE ch.status_presenca = 'AUSENTE'
  AND ch.observacao IS NULL
  AND MOD(ch.id, 3) = 0;

INSERT INTO chamada (aula_id, catequizando_matricula, presente, status_presenca, registrado_em, observacao)
SELECT
    a.id,
    mt.catequizando_matricula,
    CASE WHEN MOD(a.id + mt.catequizando_matricula, 10) IN (0, 1, 2) THEN FALSE ELSE TRUE END,
    CASE
        WHEN MOD(a.id + mt.catequizando_matricula, 10) = 0 THEN 'JUSTIFICADA'
        WHEN MOD(a.id + mt.catequizando_matricula, 10) IN (1, 2) THEN 'AUSENTE'
        ELSE 'PRESENTE'
    END,
    CASE
        WHEN MOD(a.id + mt.catequizando_matricula, 10) IN (0, 1, 2) THEN NULL::timestamp
        ELSE a.data::timestamp + INTERVAL '10 hours' + (MOD(mt.catequizando_matricula, 25) * INTERVAL '1 minute')
    END,
    CASE
        WHEN MOD(a.id + mt.catequizando_matricula, 10) = 0 THEN
            CASE MOD(a.id, 3)
                WHEN 0 THEN 'Atestado médico enviado pela família no WhatsApp'
                WHEN 1 THEN 'Viagem familiar previamente comunicada ao catequista'
                ELSE 'Participou da celebração com os pais em outra paróquia'
            END
        WHEN MOD(a.id + mt.catequizando_matricula, 10) = 1 THEN 'Falta sem aviso prévio - realizar acompanhamento pastoral'
        WHEN MOD(a.id + mt.catequizando_matricula, 10) = 2 THEN NULL::text
        ELSE 'Check-in registrado via PIN'
    END
FROM aula a
JOIN matricula_turma mt ON mt.turma_id = a.turma_id
WHERE a.status = 'ENCERRADA'
  AND mt.status_matricula IN ('ATIVA', 'CONCLUIDA')
ON CONFLICT (aula_id, catequizando_matricula) DO NOTHING;

INSERT INTO chamada (aula_id, catequizando_matricula, presente, status_presenca, registrado_em, observacao)
SELECT
    a.id,
    mt.catequizando_matricula,
    TRUE,
    'PRESENTE',
    LOCALTIMESTAMP - (MOD(mt.catequizando_matricula, 15) * INTERVAL '1 minute'),
    'Check-in realizado via PIN ao vivo'
FROM aula a
JOIN matricula_turma mt ON mt.turma_id = a.turma_id
WHERE a.status = 'AO_VIVO'
  AND mt.status_matricula = 'ATIVA'
  AND MOD(mt.catequizando_matricula, 2) = 0
ON CONFLICT (aula_id, catequizando_matricula) DO NOTHING;

UPDATE fila_espera f
SET data_nascimento = COALESCE(f.data_nascimento, c.data_nascimento),
    cep = COALESCE(f.cep, c.cep),
    endereco_completo = COALESCE(f.endereco_completo, c.endereco_completo),
    email = COALESCE(f.email, c.email),
    telefone_whatsapp = COALESCE(f.telefone_whatsapp, c.telefone),
    nome_pai = COALESCE(f.nome_pai, c.nome_pai),
    estado_civil_pai = COALESCE(f.estado_civil_pai, c.estado_civil_pai),
    telefone_pai = COALESCE(f.telefone_pai, c.telefone_pai),
    nome_mae = COALESCE(f.nome_mae, c.nome_mae),
    estado_civil_mae = COALESCE(f.estado_civil_mae, c.estado_civil_mae),
    telefone_mae = COALESCE(f.telefone_mae, c.telefone_mae),
    batizado = c.batizado,
    url_certidao_batismo = COALESCE(f.url_certidao_batismo, c.url_certidao_batismo),
    primeira_comunhao = c.primeira_comunhao,
    url_comprovante_comunhao = COALESCE(f.url_comprovante_comunhao, c.url_comprovante_comunhao),
    data_envio_tally = COALESCE(f.data_envio_tally, f.criado_em),
    observacoes_internas = COALESCE(f.observacoes_internas, 'Registro importado do ciclo inicial e conferido pela secretaria paroquial.')
FROM catequizando c
WHERE f.catequizando_matricula = c.matricula
  AND f.data_nascimento IS NULL;

INSERT INTO fila_espera (
    catequizando_matricula, turma_alocada_id, sacramento_desejado, data_solicitacao, status,
    tally_response_id, data_envio_tally, criado_em,
    nome_completo, data_nascimento, cep, endereco_completo, email, telefone_whatsapp,
    nome_pai, estado_civil_pai, telefone_pai,
    nome_mae, estado_civil_mae, telefone_mae,
    batizado, url_certidao_batismo, primeira_comunhao, url_comprovante_comunhao,
    observacoes_internas
)
SELECT
    c.matricula,
    t.id,
    v.sacramento_desejado,
    v.data_envio::date,
    v.status,
    v.tally_response_id,
    v.data_envio,
    v.data_envio,
    v.nome_completo,
    v.data_nascimento,
    v.cep,
    v.endereco_completo,
    v.email,
    v.telefone_whatsapp,
    v.nome_pai,
    v.estado_civil_pai,
    v.telefone_pai,
    v.nome_mae,
    v.estado_civil_mae,
    v.telefone_mae,
    v.batizado,
    v.url_certidao_batismo,
    v.primeira_comunhao,
    v.url_comprovante_comunhao,
    v.observacoes_internas
FROM (VALUES
    (NULL::varchar, NULL::varchar, '1ª Eucaristia', 'PENDENTE', 'tally_seed_2026_001', TIMESTAMP '2026-11-01 09:12:00', 'Gabrielly Vitória Pinheiro', DATE '2016-03-18', '72025-050', 'QSF 05 Conjunto B Casa 09, Taguatinga Sul - DF', 'familia.pinheiro@email.com', '(61) 99301-3001', 'Marcos Vinícius Pinheiro', 'Casado', '(61) 98601-3001', 'Aline Cristina Pinheiro', 'Casada', '(61) 98701-3001', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80', FALSE, NULL::text, 'Família prefere horário de sábado pela manhã.'),
    (NULL::varchar, NULL::varchar, 'Crisma', 'PENDENTE', 'tally_seed_2026_002', TIMESTAMP '2026-11-02 14:35:00', 'Matheus Eduardo Bastos', DATE '2010-08-27', '72025-070', 'QSF 07 Conjunto C Casa 18, Taguatinga Sul - DF', 'matheus.bastos@email.com', '(61) 99301-3002', 'Eduardo Bastos', 'Casado', '(61) 98601-3002', 'Luciana Helena Bastos', 'Casada', '(61) 98701-3002', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=batismo-matheus-bastos', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=comunhao-matheus-bastos', 'Documentação completa em PDF conferida.'),
    (NULL::varchar, NULL::varchar, 'Batismo / 1ª Eucaristia', 'PENDENTE', 'tally_seed_2026_003', TIMESTAMP '2026-11-03 18:40:00', 'Sophia Lorena Medeiros', DATE '2016-11-05', '72025-110', 'QSF 11 Conjunto A Casa 22, Taguatinga Sul - DF', 'lorena.medeiros@email.com', '(61) 99301-3003', 'Thiago Medeiros', 'Solteiro', '(61) 98601-3003', 'Bruna Lorena Medeiros', 'Solteira', '(61) 98701-3003', FALSE, NULL::text, FALSE, NULL::text, 'Ainda não batizada; mãe informou disponibilidade para preparação conjunta.'),
    (NULL::varchar, NULL::varchar, '1ª Eucaristia', 'PENDENTE', 'tally_seed_2026_004', TIMESTAMP '2026-11-04 10:15:00', 'Enzo Miguel Cordeiro', DATE '2016-01-22', '72025-090', 'QSF 09 Conjunto D Casa 05, Taguatinga Sul - DF', 'cordeiro.familia@email.com', '(61) 99301-3004', 'Rodrigo Cordeiro', 'Divorciado', '(61) 98601-3004', 'Carla Patrícia Cordeiro', 'Divorciada', '(61) 98701-3004', TRUE, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80', FALSE, NULL::text, 'Confirmar com a mãe se prefere turma de sábado ou domingo.'),
    (NULL::varchar, NULL::varchar, 'Crisma', 'PENDENTE', 'tally_seed_2026_005', TIMESTAMP '2026-11-05 16:05:00', 'Beatriz Rafaela Guedes', DATE '2011-04-14', '71900-100', 'Avenida das Araucárias Lote 1835 Apto 601, Águas Claras - DF', 'beatriz.guedes@email.com', '(61) 99301-3005', 'Rafael Guedes', 'Casado', '(61) 98601-3005', 'Fernanda Guedes', 'Casada', '(61) 98701-3005', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80', TRUE, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80', 'Fez 1ª Comunhão na Paróquia São Pedro; anexou fotos legíveis.'),
    (NULL::varchar, NULL::varchar, '1ª Eucaristia', 'PENDENTE', 'tally_seed_2026_006', TIMESTAMP '2026-11-06 08:50:00', 'Miguel Henrique Assis', DATE '2016-06-09', '72025-130', 'QSF 13 Conjunto A Casa 11, Taguatinga Sul - DF', 'assis.pais@email.com', '(61) 99301-3006', 'Henrique Assis', 'Casado', '(61) 98601-3006', 'Juliana Assis', 'Casada', '(61) 98701-3006', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=batismo-miguel-assis', FALSE, NULL::text, NULL::text),
    (NULL::varchar, NULL::varchar, 'Crisma', 'PENDENTE', 'tally_seed_2026_007', TIMESTAMP '2026-11-07 11:20:00', 'Larissa Vitória Fontes', DATE '1998-09-30', '72020-020', 'CSB 02 Lote 09 Apto 504, Taguatinga Sul - DF', 'larissa.fontes@email.com', '(61) 99301-3007', 'Carlos Alberto Fontes', 'Viúvo', '(61) 98601-3007', 'Marta Fontes', 'Casada', '(61) 98701-3007', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=comunhao-larissa', 'Interesse em Crisma de Adultos no período noturno.'),
    (NULL::varchar, NULL::varchar, 'Batismo / 1ª Eucaristia', 'PENDENTE', 'tally_seed_2026_008', TIMESTAMP '2026-11-08 15:45:00', 'Arthur Gabriel Naves', DATE '2015-12-02', '72025-030', 'QSF 03 Conjunto C Casa 15, Taguatinga Sul - DF', 'naves.contato@email.com', '(61) 99301-3008', 'Gabriel Naves', 'Casado', '(61) 98601-3008', 'Priscila Naves', 'Casada', '(61) 98701-3008', FALSE, NULL::text, FALSE, NULL::text, 'Aguardando contato por WhatsApp para orientar sobre Batismo.'),
    (NULL::varchar, NULL::varchar, '1ª Eucaristia', 'PENDENTE', 'tally_seed_2026_009', TIMESTAMP '2026-11-09 19:10:00', 'Helena Cecília Prado', DATE '2016-07-13', '72025-060', 'QSF 06 Conjunto B Casa 02, Taguatinga Sul - DF', 'prado.helena@email.com', '(61) 99301-3009', 'Marcelo Prado', 'Casado', '(61) 98601-3009', 'Daniela Prado', 'Casada', '(61) 98701-3009', TRUE, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80', FALSE, NULL::text, 'Irmã estuda na turma São Pedro.'),
    (NULL::varchar, NULL::varchar, 'Crisma', 'PENDENTE', 'tally_seed_2026_010', TIMESTAMP '2026-11-10 13:00:00', 'Pedro Lucas Alencar', DATE '2010-05-03', '72025-080', 'QSF 08 Conjunto C Casa 19, Taguatinga Sul - DF', 'pedro.alencar@email.com', '(61) 99301-3010', 'Sérgio Alencar', 'Separado', '(61) 98601-3010', 'Adriana Alencar', 'Separada', '(61) 98701-3010', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=batismo-pedro-alencar', TRUE, NULL::text, 'Declarou ter feito 1ª Comunhão mas esqueceu de anexar o comprovante; cobrar na secretaria.'),
    (NULL::varchar, NULL::varchar, '1ª Eucaristia', 'PENDENTE', 'tally_seed_2026_011', TIMESTAMP '2026-11-11 09:30:00', 'Manuela Sofia Queiroz', DATE '2016-02-24', '72025-100', 'QSF 10 Conjunto A Casa 13, Taguatinga Sul - DF', 'manuela.queiroz@email.com', '(61) 99301-3011', 'Fábio Queiroz', 'Casado', '(61) 98601-3011', 'Renata Queiroz', 'Casada', '(61) 98701-3011', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80', FALSE, NULL::text, NULL::text),
    (NULL::varchar, NULL::varchar, 'Crisma', 'PENDENTE', 'tally_seed_2026_012', TIMESTAMP '2026-11-12 17:22:00', 'Lucas Vinícius Salgado', DATE '1995-10-11', '72300-520', 'QR 110 Conjunto 08 Casa 07, Samambaia Sul - DF', 'lucas.salgado@email.com', '(61) 99301-3012', 'José Salgado', 'Casado', '(61) 98601-3012', 'Conceição Salgado', 'Casada', '(61) 98701-3012', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=batismo-lucas-salgado', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80', 'Noivo se preparando para casamento em 2027.'),
    (NULL::varchar, NULL::varchar, 'Batismo / 1ª Eucaristia', 'PENDENTE', 'tally_seed_2026_013', TIMESTAMP '2026-11-14 10:08:00', 'Valentina Eloá Corrêa', DATE '2024-06-19', '72025-040', 'QSF 04 Conjunto A Casa 06, Taguatinga Sul - DF', 'correa.familia@email.com', '(61) 99301-3013', 'Bruno Corrêa', 'Casado', '(61) 98601-3013', 'Camila Corrêa', 'Casada', '(61) 98701-3013', FALSE, NULL::text, FALSE, NULL::text, 'Solicitação para curso de preparação de pais e padrinhos para Batismo.'),
    (NULL::varchar, NULL::varchar, '1ª Eucaristia', 'PENDENTE', 'tally_seed_2026_014', TIMESTAMP '2026-11-16 20:15:00', 'Davi Bernardo Paiva', DATE '2016-09-04', '72025-120', 'QSF 12 Conjunto D Casa 11, Taguatinga Sul - DF', 'paiva.davi@email.com', '(61) 99301-3014', 'Bernardo Paiva', 'Casado', '(61) 98601-3014', 'Tatiana Paiva', 'Casada', '(61) 98701-3014', TRUE, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80', FALSE, NULL::text, 'Chegou pelo link do Instagram da paróquia.'),
    ('clara.nogueira@email.com', '1ª Eucaristia - Turma Santa Clara (Sáb 10h30)', '1ª Eucaristia', 'ALOCADO', 'tally_seed_2026_015', TIMESTAMP '2026-10-12 09:05:00', 'Clara Beatriz Nogueira', DATE '2016-05-14', '72025-050', 'QSF 05 Conjunto C Casa 10, Taguatinga Sul - DF', 'clara.nogueira@email.com', '(61) 99201-2001', 'Carlos Nogueira Júnior', 'Casado', '(61) 98401-2001', 'Fernanda Beatriz Nogueira', 'Casada', '(61) 98501-2001', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80', FALSE, NULL::text, 'Aprovada e alocada na turma Santa Clara conforme preferência da família.'),
    ('giovanna.barros@email.com', 'Crisma de Jovens - Turma São Carlo Acutis (Sáb 16h)', 'Crisma', 'ALOCADO', 'tally_seed_2026_016', TIMESTAMP '2026-10-14 14:20:00', 'Giovanna Letícia Barros', DATE '2010-03-19', '72025-060', 'QSF 06 Conjunto C Casa 14, Taguatinga Sul - DF', 'giovanna.barros@email.com', '(61) 99201-2009', 'Fábio Barros', 'Casado', '(61) 98401-2009', 'Letícia Nunes Barros', 'Casada', '(61) 98501-2009', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=comunhao-giovanna', 'Documentação conferida e matrícula efetivada.'),
    ('danilo.macedo@email.com', 'Crisma de Adultos - Turma Santa Teresa d''Ávila (Qui 20h)', 'Crisma', 'ALOCADO', 'tally_seed_2026_017', TIMESTAMP '2026-10-15 19:45:00', 'Danilo Roberto Macedo', DATE '1992-09-14', '72020-050', 'CSB 05 Lote 01 Apto 408, Taguatinga Sul - DF', 'danilo.macedo@email.com', '(61) 99201-2018', 'Roberto Macedo', 'Casado', '(61) 98401-2018', 'Maria das Graças Macedo', 'Casada', '(61) 98501-2018', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=batismo-danilo', FALSE, NULL::text, 'Alocado na turma de adultos às quintas-feiras.'),
    ('rebeca.aguiar@email.com', 'Perseverança - Turma Nossa Senhora do Carmo (Dom 11h)', 'Perseverança', 'ALOCADO', 'tally_seed_2026_018', TIMESTAMP '2026-10-16 11:10:00', 'Rebeca Helena Aguiar', DATE '2013-04-11', '72025-040', 'QSF 04 Conjunto B Casa 13, Taguatinga Sul - DF', 'rebeca.aguiar@email.com', '(61) 99201-2015', 'Márcio Aguiar', 'Casado', '(61) 98401-2015', 'Silvia Helena Aguiar', 'Casada', '(61) 98501-2015', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80', TRUE, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80', 'Ingressou na Perseverança após concluir 1ª Eucaristia em 2025.'),
    ('gael.lacerda@email.com', 'Batismo - Turma Sagrada Família (Sáb 14h)', 'Batismo', 'ALOCADO', 'tally_seed_2026_019', TIMESTAMP '2026-10-18 16:30:00', 'Gael Henrique Lacerda', DATE '2024-04-12', '72025-010', 'QSF 01 Conjunto B Casa 14, Taguatinga Sul - DF', 'gael.lacerda@email.com', '(61) 99201-2025', 'Henrique Lacerda', 'Casado', '(61) 98401-2025', 'Paula Cristina Lacerda', 'Casada', '(61) 98501-2025', FALSE, NULL::text, FALSE, NULL::text, 'Pais e padrinhos confirmados na turma Sagrada Família.'),
    (NULL::varchar, NULL::varchar, '1ª Eucaristia', 'REJEITADO', 'tally_seed_2026_020', TIMESTAMP '2026-10-20 10:00:00', 'Nicolas Gabriel Torres', DATE '2019-05-12', '72025-140', 'QSF 14 Conjunto B Casa 03, Taguatinga Sul - DF', 'torres.nicolas@email.com', '(61) 99301-3020', 'Paulo Torres', 'Casado', '(61) 98601-3020', 'Mônica Torres', 'Casada', '(61) 98701-3020', TRUE, 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80', FALSE, NULL::text, 'Idade abaixo da faixa mínima para 1ª Eucaristia; família orientada a inscrever no próximo ciclo.'),
    (NULL::varchar, NULL::varchar, 'Crisma', 'REJEITADO', 'tally_seed_2026_021', TIMESTAMP '2026-10-22 15:18:00', 'Fernanda Luiza Braga', DATE '2010-09-07', '71936-250', 'Avenida Castanheiras Lote 700 Apto 205, Águas Claras - DF', 'fernanda.braga@email.com', '(61) 99301-3021', 'Luiz Braga', 'Divorciado', '(61) 98601-3021', 'Patrícia Braga', 'Divorciada', '(61) 98701-3021', TRUE, 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf?doc=batismo-fernanda-braga', TRUE, NULL::text, 'Família mudou de cidade e solicitou cancelamento da pré-matrícula.'),
    (NULL::varchar, NULL::varchar, '1ª Eucaristia', 'REJEITADO', 'tally_seed_2026_022', TIMESTAMP '2026-10-25 18:05:00', 'Caio Henrique Sampaio', DATE '2016-04-30', '72025-020', 'QSF 02 Conjunto D Casa 16, Taguatinga Sul - DF', 'sampaio.caio@email.com', '(61) 99301-3022', 'Henrique Sampaio', 'Casado', '(61) 98601-3022', 'Cláudia Sampaio', 'Casada', '(61) 98701-3022', TRUE, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80', FALSE, NULL::text, 'Inscrição duplicada enviada acidentalmente pelo responsável.')
) AS v(
    email_catequizando, nome_turma_alocada, sacramento_desejado, status,
    tally_response_id, data_envio,
    nome_completo, data_nascimento, cep, endereco_completo, email, telefone_whatsapp,
    nome_pai, estado_civil_pai, telefone_pai,
    nome_mae, estado_civil_mae, telefone_mae,
    batizado, url_certidao_batismo, primeira_comunhao, url_comprovante_comunhao,
    observacoes_internas
)
LEFT JOIN catequizando c ON v.email_catequizando IS NOT NULL AND c.email = v.email_catequizando
LEFT JOIN turma t ON v.nome_turma_alocada IS NOT NULL AND t.nome_turma = v.nome_turma_alocada
ON CONFLICT (tally_response_id) DO NOTHING;

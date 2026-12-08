export type OvaConfig = {
  numero: number
  slug: string
  titulo: string
  tituloCurto: string
  subtitulo: string
  disciplina: string
  disciplinasVinculadas: string[]
  descricao: string
  objetivos: string[]
  publico: string
  categoria: string
  autor: {
    nome: string
    cargo: string
    instituicao: string
    campus: string
  }
  ano: number
  licencaConteudo: string
  licencaCodigo: string
  repoUrl: string
}

export const ovaConfig: OvaConfig = {
  numero: 7,
  slug: "ova-07-tradutor-binario-bits",
  titulo: "Tradutor Interativo Binário ↔ Decimal ↔ ASCII",
  tituloCurto: "Tradutor Binário",
  subtitulo: "Acenda bits de 128 a 1 e veja o número e o caractere aparecerem.",
  disciplina: "Manutenção e Arquitetura de Computadores",
  disciplinasVinculadas: ["Arquitetura de Computadores", "Sistemas Digitais"],
  descricao:
    "Painel com oito interruptores que representam os bits 128 a 1 e atualizam em tempo real os valores decimal, hexadecimal e o caractere ASCII correspondente.",
  objetivos: [
    "Converter números entre as bases binária, decimal e hexadecimal.",
    "Compreender o valor posicional dos bits em um byte.",
    "Relacionar códigos numéricos à tabela ASCII.",
    "Representar caracteres como sequências de bits.",
  ],
  publico: 'Estudantes de 14 a 17 anos (Ensino Médio Técnico)',
  categoria: 'Produção Didático-Tecnológica / Objeto Virtual de Aprendizagem (OVA)',
  autor: {
    nome: "Douglas Barbosa Sousa",
    cargo: "Docente EBTT",
    instituicao: "Instituto Federal do Paraná (IFPR)",
    campus: "Campus Assis Chateaubriand",
  },
  ano: 2026,
  licencaConteudo: 'Creative Commons CC BY-NC-SA 4.0',
  licencaCodigo: 'MIT',
  repoUrl: "https://github.com/douglasou-prof/ova-07-tradutor-binario-bits",
}

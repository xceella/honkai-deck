// A nota confirma a elegibilidade. A descrição mecânica é uma síntese editorial
// das fichas indicadas. O material do StarRailRes contém apenas nome e ícone.
export const EX_REVIEW = {
  revision:'4.7',
  notes:'https://www.hoyolab.com/article/47394097?reply=1',
  effects:{
    '1204':{
      sourceType:'external_summary',
      source:'https://www.prydwen.gg/star-rail/characters/jing-yuan',
      text:'O Senhor dos Raios ganha 20 no limite de golpes e age ao atingir o máximo. A janela de quatro turnos concede 240% de Dano a Jing Yuan e 6/12 golpes adicionais por Perícia/Suprema. A frequência das ações fica fora do índice.',
      damage:240
    },
    '1213':{
      sourceType:'external_summary',
      source:'https://www.prydwen.gg/star-rail/characters/imbibitor-lunae',
      text:'O limite de Escama aumenta em 1. A cada 5 Pontos de Perícia consumidos, a janela concede 240% de Dano por três turnos e um Ataque Extra de seis golpes (500% de ATQ no total), tratado como ATQ Básico. A rotação fica fora do índice.',
      damage:240
    },
    '1308':{
      sourceType:'external_summary',
      source:'https://www.prydwen.gg/star-rail/characters/acheron',
      text:'Após ataque de aliado contra alvo com Nó Carmesim, Acheron pode causar 300% de ATQ em área e mais seis golpes aleatórios de 80% de ATQ. Conta como Suprema e recebe O Abismo. Ganha 1 Sonho e 1 Nó. O limite reinicia no turno de Acheron. A frequência e a distribuição dos golpes ficam fora do índice.',
      area:300,bounce:80,hits:6
    }
  }
};

export function exOrigin(review) {
  if(review.sourceType==='in_game_verified') return 'Texto conferido no jogo';
  if(review.sourceType==='external_summary') return 'Resumo externo revisado';
  throw Error('Procedência EX inválida');
}
